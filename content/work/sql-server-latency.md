---
title: From about 5 seconds to 1.5
slug: sql-server-latency
summary: Execution plans, indexes and rewritten queries on a logistics platform's SQL Server database.
where: Optym, logistics software
role: Software development engineer, backend
stack: SQL Server, stored procedures, T-SQL, execution plans, C#, .NET, EF Core
outcome: About 5 s down to 1.5 s for the same operation
---

## The problem

Optym builds software for logistics: loads, routes, drivers, carriers and the APIs around them. One critical operation on the platform took about 5 seconds to complete, and it ran on SQL Server stored procedures and queries that other parts of the system relied on.

A performance fix on code like that has one hard rule: it must return exactly what the old code returned. Faster and wrong is a regression.

## What I did

1. **Read the execution plans before touching anything.** The plan shows where SQL Server spends its time: which tables it reads in full, where it looks rows up one at a time, where estimates and actual row counts disagree.
2. **Matched the indexes to the queries.** An index that fits a query's filter, join and sort lets SQL Server seek straight to the rows instead of reading the table.
3. **Refactored the queries and stored procedures** so the optimiser could use those indexes, and so each step read only what the next step needed.
4. **Measured the same operation again**, the same way, before calling it done.

## The result

The operation went from about 5 seconds to about 1.5 seconds.

<figure class="plan" aria-label="Illustration of a query plan before and after an index change">
<div class="plan__pair">
<div class="plan__side">
<p class="plan__name">Before: read everything, then look up</p>
<ol class="plan__ops">
<li><code>Clustered Index Scan</code><span>reads every row of the table</span></li>
<li><code>Key Lookup</code><span>one extra read for each row kept</span></li>
<li><code>Sort</code><span>orders the rows in memory</span></li>
</ol>
</div>
<div class="plan__side">
<p class="plan__name">After: go straight to the rows</p>
<ol class="plan__ops">
<li><code>Index Seek</code><span>reads only the rows that match</span></li>
<li><code>Covering index</code><span>the columns are already in the index</span></li>
<li><code>Ordered read</code><span>the index is already in the right order</span></li>
</ol>
</div>
</div>
<figcaption>An illustration of the kind of plan change indexing makes, drawn for this page. It is not the production plan.</figcaption>
</figure>

## The same habits in EF Core

Much of the platform talks to SQL Server through EF Core, and slow reads there usually come from asking for too much. On the same platform I worked on query projection, tracking, eager loading and batching so that each request made fewer and smaller trips to the database. Data retrieval and deletion workflows reworked this way ran 60 to 70% faster.

Two notes go into the detail: [fast bulk reads in EF Core](../writing/ef-core-bulk-reads.html) and [bulk updates without loading entities](../writing/ef-core-bulk-updates.html).

## What is real on this page

> The operation, the techniques and the before and after times come from my work at Optym. The procedures, plans, table names and data belong to Optym and are not shown. The plan above is an illustration of the pattern.
