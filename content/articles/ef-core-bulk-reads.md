---
title: Fast bulk reads in EF Core
slug: ef-core-bulk-reads
tone: sky
art: filter
summary: Projection, no tracking, split queries and paging by key.
---

# Fast bulk reads in EF Core

Many slow EF Core reads are not slow because of SQL Server. They are slow because the query asks for far more than the screen needs: every column, every child collection, tracked by a `DbContext` that will never save anything.

These are the changes I reach for first on list screens and export endpoints, in the order I try them.

> The code here is written for this note, with made-up table names. It is not my employer's code.

## 1. Project to what the caller needs

```csharp
// before: whole entities, every column, plus children
var loads = await db.Loads
    .Include(l => l.Stops)
    .Include(l => l.Carrier)
    .Where(l => l.Status == LoadStatus.Planned)
    .ToListAsync(ct);

// after: only the columns the list shows
var rows = await db.Loads
    .Where(l => l.Status == LoadStatus.Planned)
    .Select(l => new LoadRow(
        l.Id,
        l.Reference,
        l.Carrier.Name,
        l.Stops.Count,
        l.PickupAt))
    .ToListAsync(ct);
```

`Select` changes the SQL itself. SQL Server reads fewer columns, can often answer from an index alone, and EF builds small records instead of full entities. A projection is never tracked, so you get the next point for free.

## 2. Turn off tracking for read-only work

When you do need entities, but will not save them:

```csharp
var loads = await db.Loads
    .AsNoTracking()
    .Where(l => l.CustomerId == customerId)
    .ToListAsync(ct);
```

For a context used only for queries, make it the default:

```csharp
options.UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking);
```

## 3. Split queries when you include collections

Two `Include` calls on collections produce one SQL query with a join that multiplies rows: a load with 10 stops and 5 documents comes back as 50 rows. `AsSplitQuery` sends one query per collection instead:

```csharp
var loads = await db.Loads
    .Include(l => l.Stops)
    .Include(l => l.Documents)
    .AsSplitQuery()
    .Where(l => l.Id == id)
    .ToListAsync(ct);
```

Measure both ways. Split queries cost extra round trips, so for a single small collection one join is often faster.

## 4. Page by key, not by offset

`Skip(50000).Take(100)` makes SQL Server walk past 50,000 rows first. For exports and infinite lists, page from the last key you saw:

```csharp
var page = await db.Loads
    .Where(l => l.Id > lastId)
    .OrderBy(l => l.Id)
    .Take(500)
    .Select(l => new LoadRow(l.Id, l.Reference, l.Carrier.Name, l.Stops.Count, l.PickupAt))
    .ToListAsync(ct);
```

## 5. Stream instead of buffering

For a large export, `AsAsyncEnumerable` hands rows over as they arrive, so memory stays flat:

```csharp
await foreach (var row in query.AsAsyncEnumerable().WithCancellation(ct))
{
    await writer.WriteRowAsync(row);
}
```

## 6. Read the SQL

None of this is guesswork. I keep this on in development:

```csharp
options.LogTo(Console.WriteLine, LogLevel.Information)
       .EnableSensitiveDataLogging();
```

and use `ToQueryString()` to paste a query into SQL Server Management Studio and look at its execution plan. If the plan shows a scan on a large table, the fix is usually an index or a filter, not more C#.

## A checklist before shipping a read

- Does it select only the columns it returns?
- Is it untracked?
- Does it multiply rows through collection includes?
- Does it page by key?
- Have I looked at the plan?
