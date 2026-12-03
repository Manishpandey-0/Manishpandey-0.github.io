---
title: From about 5 seconds to 1.5
slug: sql-server-latency
summary: Execution plans, aligned indexes and refactored queries on a logistics platform's SQL Server database.
where: Optym, logistics software
role: Software development engineer, backend
stack: SQL Server, stored procedures, T-SQL, execution plans, C#, .NET, EF Core
outcome: About 5 s down to 1.5 s for the same operation
---

## The problem

Optym builds software for logistics: loads, routes, drivers, carriers and the APIs around them. One critical operation on the platform took about 5 seconds to complete. It ran on SQL Server stored procedures and queries that other parts of the system relied on.

A performance fix on code like that has one hard rule: it must return exactly what the old code returned. Faster and wrong is a regression.

## In plain terms

A database table is like a long book with no index. To answer a question, SQL Server can read every page, or, if there is an index that fits the question, jump straight to the right pages. Most slow queries are reading far more of the book than they need to. The work is finding where that happens and changing it, without changing the answer.

<figure class="plan" aria-label="Illustration: rows read before and after">
<div class="plan__pair">
<div class="plan__side">
<p class="plan__name">Before: read the whole table</p>
<div class="scan" aria-hidden="true"><span class="scan__table"><span class="scan__read"></span></span><span class="scan__ends"><span>first row</span><span>last row</span></span></div>
<ol class="plan__ops">
<li><code>Clustered Index Scan</code><span>reads every row of the table</span></li>
<li><code>Key Lookup</code><span>one extra read for each row kept</span></li>
<li><code>Sort</code><span>orders the rows in memory</span></li>
</ol>
</div>
<div class="plan__side">
<p class="plan__name">After: go straight to the rows</p>
<div class="scan scan--seek" aria-hidden="true"><span class="scan__table"><span class="scan__read"></span></span><span class="scan__ends"><span>first row</span><span>last row</span></span></div>
<ol class="plan__ops">
<li><code>Index Seek</code><span>reads only the rows that match</span></li>
<li><code>Covering index</code><span>the columns are already in the index</span></li>
<li><code>Ordered read</code><span>the index is already in the right order</span></li>
</ol>
</div>
</div>
<figcaption>An illustration of the kind of change indexing makes, drawn for this page. It is not the production plan.</figcaption>
</figure>

## What I did

1. **Inspected the execution plans.** A plan is SQL Server's own account of how it ran a query: which tables it read in full, where it looked rows up one at a time, where its row estimates were far from reality. I read them before changing anything.
2. **Aligned indexes with the query patterns.** An index that matches how a query filters, joins and sorts lets SQL Server seek straight to the rows instead of reading the table.
3. **Refactored the expensive operations.** The queries and stored procedures were rewritten so the optimiser could use those indexes, and so each step read only what the next step needed.
4. **Benchmarked the result.** The same operation, timed the same way, before and after.

## The result

The operation went from about 5 seconds to about 1.5 seconds.

## The same habits in EF Core

Much of the platform talks to SQL Server through EF Core, and slow reads there usually come from asking for too much. On the same platform I worked on query projection, tracking, eager loading and batching so that each request made fewer and smaller trips to the database. Data retrieval and deletion workflows reworked this way ran 60 to 70% faster.

Two notes go into the detail: [fast bulk reads in EF Core](../writing/ef-core-bulk-reads.html) and [bulk updates without loading entities](../writing/ef-core-bulk-updates.html).

## What is real on this page

> The operation, the techniques and the before and after times come from my work at Optym. The procedures, plans, table names and data belong to Optym and are not shown. The drawing above is an illustration of the pattern.
