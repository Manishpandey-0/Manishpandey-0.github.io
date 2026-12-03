---
title: Bulk updates in EF Core without loading entities
slug: ef-core-bulk-updates
summary: ExecuteUpdate, ExecuteDelete and when SaveChanges still wins.
---

# Bulk updates in EF Core without loading entities

Many slow endpoints are not doing anything clever. They move records from one owner to another, archive old rows, or delete rows that have expired, and they all follow the same pattern: load the rows, change them in a loop, call `SaveChanges`.

That pattern is fine for ten rows. For tens of thousands it means pulling every row over the network, building an entity for each one, tracking every change, and then sending one `UPDATE` per row back to SQL Server. On a logistics platform at work, reworking data retrieval and deletion workflows along these lines made them 60 to 70% faster.

This note shows the pattern, and the cases where the old one is still right.

> The code here is written for this note, with made-up table names. It is not my employer's code.

## The slow version

```csharp
var loads = await db.Loads
    .Where(l => l.DriverId == fromDriverId && l.Status == LoadStatus.Planned)
    .ToListAsync(ct);

foreach (var load in loads)
{
    load.DriverId = toDriverId;
    load.UpdatedAt = DateTime.UtcNow;
}

await db.SaveChangesAsync(ct);
```

Three costs hide in here:

- **Materialisation.** Every column of every matching row is read and turned into an object.
- **Change tracking.** The `DbContext` keeps a snapshot of each entity to work out what changed.
- **Round trips.** `SaveChanges` batches statements, but it still sends one `UPDATE` per row.

## ExecuteUpdate: one statement, nothing loaded

Since EF Core 7, `ExecuteUpdateAsync` turns a LINQ query straight into a single `UPDATE ... WHERE`:

```csharp
var moved = await db.Loads
    .Where(l => l.DriverId == fromDriverId && l.Status == LoadStatus.Planned)
    .ExecuteUpdateAsync(s => s
        .SetProperty(l => l.DriverId, toDriverId)
        .SetProperty(l => l.UpdatedAt, DateTime.UtcNow), ct);
```

SQL Server receives one statement. No rows travel to the app, nothing is tracked, and `moved` holds the number of rows changed. You can also compute the new value from the old one:

```csharp
.SetProperty(l => l.RetryCount, l => l.RetryCount + 1)
```

## ExecuteDelete for purges

The same idea works for deletes. An archive job that loads parents with their children, calls `RemoveRange` and saves can become two statements, children first:

```csharp
var cutoff = DateTime.UtcNow.AddDays(-keepDays);

await db.Stops
    .Where(s => s.Load.IsArchived && s.Load.CreatedAt < cutoff)
    .ExecuteDeleteAsync(ct);

await db.Loads
    .Where(l => l.IsArchived && l.CreatedAt < cutoff)
    .ExecuteDeleteAsync(ct);
```

Add an index that matches the filter, or SQL Server will scan the table to find the rows:

```csharp
b.HasIndex(l => new { l.IsArchived, l.CreatedAt });
```

For very large purges, delete in batches so you do not hold long locks or grow the log in one go:

```csharp
int deleted;
do
{
    deleted = await db.Loads
        .Where(l => l.IsArchived && l.CreatedAt < cutoff)
        .OrderBy(l => l.Id)
        .Take(5000)
        .ExecuteDeleteAsync(ct);
} while (deleted > 0);
```

## What you give up

`ExecuteUpdate` and `ExecuteDelete` skip the change tracker, so:

- **Entities already loaded in the same `DbContext` go stale.** Reload them or use a fresh context.
- **`SaveChanges` interceptors and overrides do not run.** If you stamp `UpdatedAt` or write audit rows there, set those columns yourself in the statement.
- **Cascades configured only in EF are not applied.** Delete children first, or rely on cascade rules in the database.
- **Concurrency tokens are not checked** unless you put them in the `Where`.

Wrap related statements in a transaction when they must succeed together:

```csharp
await using var tx = await db.Database.BeginTransactionAsync(ct);
// ExecuteDeleteAsync on children, then parents
await tx.CommitAsync(ct);
```

## When SaveChanges still wins

Keep the load-change-save pattern when:

- each row needs different values worked out in C#;
- domain rules on the entity must run (a method that validates a state change);
- the batch is small and the code is clearer as plain object updates.

For everything else, the question I ask now is simple: does the app need to see these rows? If not, let SQL Server do the work in one statement.
