---
title: Fast CSV imports into SQL Server
slug: sql-server-bulk-imports
tone: mustard
art: import
summary: Stream and validate in C#, SqlBulkCopy into staging, then one set-based MERGE.
---

# Fast CSV imports into SQL Server

A CSV importer usually starts life as a loop: read a line, map it to an entity, check whether it already exists, save it through EF Core. It works, and it gets slower with every customer who sends a bigger file.

At work I built the bulk persistence layer behind CSV imports on a logistics platform. Re-importing 20,000 loads went from 6 to 10 minutes per batch to under one minute for the whole file, in pre-production benchmarks. The details of that system stay with my employer. This note is the set-based pattern I reach for on imports like it: stop treating an import as thousands of small saves and treat it as one operation.

> The code here is written for this note, with made-up table names. It is a general pattern, not a description of my employer's importer.

## The shape of a set-based import

1. Stream the file and validate each row in C#.
2. Bulk copy the valid rows into a staging table.
3. Run one `MERGE` from staging into the real table.
4. Return the row-level errors to the user.

## 1. Stream and validate

Read the file as a stream so a large upload does not sit in memory, and collect errors with their line numbers instead of failing on the first one:

```csharp
var errors = new List<ImportError>();
var table = CreateStagingDataTable();

await foreach (var (line, record) in csv.ReadAsync<DriverCsv>(stream, ct))
{
    if (!Validate(record, out var reason))
    {
        errors.Add(new ImportError(line, reason));
        continue;
    }
    table.Rows.Add(batchId, record.ExternalId, record.Name, record.Phone, record.CarrierCode);
}
```

## 2. SqlBulkCopy into staging

`SqlBulkCopy` streams rows into SQL Server using the same path as `BULK INSERT`, which is far faster than any number of `INSERT` statements:

```csharp
await using var conn = new SqlConnection(connectionString);
await conn.OpenAsync(ct);

using var bulk = new SqlBulkCopy(conn)
{
    DestinationTableName = "staging.Drivers",
    BatchSize = 5000,
    BulkCopyTimeout = 0
};
bulk.ColumnMappings.Add("BatchId", "BatchId");
bulk.ColumnMappings.Add("ExternalId", "ExternalId");
// ... the other columns

await bulk.WriteToServerAsync(table, ct);
```

The staging table has no foreign keys and no triggers, only the columns from the file plus a `BatchId`, so the copy is not slowed by checks you will do in step 3 anyway.

## 3. One MERGE into the real table

Now SQL Server does the matching in one set-based statement:

```sql
MERGE dbo.Drivers AS target
USING (
    SELECT s.ExternalId, s.Name, s.Phone, c.Id AS CarrierId
    FROM staging.Drivers s
    JOIN dbo.Carriers c ON c.Code = s.CarrierCode
    WHERE s.BatchId = @BatchId
) AS src
ON target.ExternalId = src.ExternalId
WHEN MATCHED THEN
    UPDATE SET Name = src.Name, Phone = src.Phone, CarrierId = src.CarrierId
WHEN NOT MATCHED THEN
    INSERT (ExternalId, Name, Phone, CarrierId)
    VALUES (src.ExternalId, src.Name, src.Phone, src.CarrierId);

DELETE FROM staging.Drivers WHERE BatchId = @BatchId;
```

An index on `dbo.Drivers(ExternalId)` keeps the match fast. Rows whose carrier code does not exist are left out by the join; a second query on staging can list them as errors before the delete.

Run the `MERGE` and the cleanup in one transaction, from a stored procedure or with `ExecuteSqlInterpolatedAsync` in EF Core.

## Where EF Core still fits

EF Core stays in charge of everything else: the import job's status, the error report, the API that starts the import. It just does not move the rows one by one. If you want to stay inside EF, libraries such as EFCore.BulkExtensions wrap the same `SqlBulkCopy` path.

## Measure before and after

Time the import end to end on the same files before changing anything, then keep a k6 script against the import endpoint so the test is repeatable after each change. Measure first, change one thing, measure again.
