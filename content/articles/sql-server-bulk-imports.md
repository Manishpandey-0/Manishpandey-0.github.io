---
title: CSV into SQL Server, 60% faster
slug: sql-server-bulk-imports
summary: SqlBulkCopy into a staging table, then one MERGE.
---

# CSV into SQL Server, 60% faster

Customers of a logistics platform send their data as CSV files: drivers, carriers, loads. Our first importer read each line, mapped it to an entity, checked whether it already existed, and saved it through EF Core. It worked, and it got slower with every customer who sent a bigger file.

The rewrite made CSV ingestion about 60% faster. The idea is to stop treating an import as thousands of small saves and treat it as one set-based operation.

## The shape of the new import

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

`SqlBulkCopy` streams rows into SQL Server using the same path as `BULK INSERT`. It is far faster than any number of `INSERT` statements:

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

## How we knew it was faster

Before changing anything we timed the import end to end on the same files, then wrote a k6 script against the import endpoint so we could repeat the test after each change. Measure first, change one thing, measure again.
