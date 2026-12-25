---
title: From 20 seconds to 1.5
slug: sql-server-latency
tone: green
art: loads
summary: Paging a 30,000-row list by ordered IDs and primary keys, from SQL Server to the React grid.
where: Optym, logistics software
role: Senior software engineer, database to UI
stack: SQL Server, T-SQL, C#, .NET, React Query, TypeScript
outcome: 20 s down to 1.5 s for 30,000 loads, in benchmarks
---

## The problem

Optym builds software for logistics: loads, routes, drivers, carriers and the APIs around them. Planners live in the load list, a grid of every load they are working on. With 30,000 loads in it, the list took about 20 seconds to appear.

## In plain terms

Think of a long book. To show you page one, the slow way is to read the whole book, sort it, and then hand over a page. The fast way is to keep a list of page numbers in the right order and turn straight to the ones you ask for. The list of numbers is small. The book is not.

<figure class="plan" aria-label="Illustration: rows read before and after">
<div class="plan__pair">
<div class="plan__side">
<p class="plan__name">Before: read everything, then cut a page</p>
<div class="scan" aria-hidden="true"><span class="scan__table"><span class="scan__read"></span></span><span class="scan__ends"><span>first row</span><span>last row</span></span></div>
<ol class="plan__ops">
<li><code>Clustered Index Scan</code><span>reads every row of the table</span></li>
<li><code>Sort</code><span>orders all of them in memory</span></li>
<li><code>Return</code><span>sends far more than one screen needs</span></li>
</ol>
</div>
<div class="plan__side">
<p class="plan__name">After: fetch one page by key</p>
<div class="scan scan--seek" aria-hidden="true"><span class="scan__table"><span class="scan__read"></span></span><span class="scan__ends"><span>first row</span><span>last row</span></span></div>
<ol class="plan__ops">
<li><code>ID list</code><span>the order is already known</span></li>
<li><code>Clustered Index Seek</code><span>reads only the rows on this page</span></li>
<li><code>Return</code><span>sends one screen of rows</span></li>
</ol>
</div>
</div>
<figcaption>An illustration of the difference between the two ways of paging, drawn for this page. It is not the production plan.</figcaption>
</figure>

## What I did

1. **Separated the order from the rows.** The browser holds the ordered list of load IDs. Sorting and filtering decide that list once, and scrolling only walks along it.
2. **Fetched rows by primary key.** Each page sends its IDs and gets back exactly those rows, the cheapest read SQL Server can do.
3. **Gave the first page its own query.** The first screen is what people wait for, so it is optimised separately to return the top rows quickly.
4. **Rebuilt the grid around it.** A React Query infinite-scroll grid asks for the next page as the planner scrolls.
5. **Benchmarked the result.** The same list at the same size, timed before and after.

## The result

In benchmarks, a 30,000-load list went from 20 seconds to 1.5. Pages after the first arrive in 290 to 470 ms.

## Other fixes on the same platform

- **Plan-cache churn.** EF Core queries were filling Azure SQL's plan cache with plans used once. Parameterizing the hot paths took one lookup from 1,005 ms to 2.4 ms and one memory grant from 2.43 GB to 13 MB, and cut single-use plan memory by 42%, in benchmarks.
- **A regressed procedure.** I traced a slow trip panel with Datadog and SQL Query Store, then rewrote its procedure. It ran 22 to 45 times faster in pre-release benchmarks, and all 303 result comparisons matched before it shipped as a hotfix.
- **Lock contention.** Copying a `ConcurrentDictionary` inside parallel loops was behind 21 to 29% of the optimization engine's production CPU. Removing the copies took lock-wait from 16 seconds a minute to 0.05.
- **Event processing.** Bulk writes and database tuning cut p95 batch latency from 28.5 s to 5.4 s, and SQL time per message from 22.5 ms to 3.6 ms, in benchmarks.

Two notes cover related techniques: [fast bulk reads in EF Core](../writing/ef-core-bulk-reads.html) and [fast CSV imports into SQL Server](../writing/sql-server-bulk-imports.html).

## What is real on this page

> The problems, techniques and timings come from my work at Optym. The code, plans, table names and data belong to Optym and are not shown. The drawing above is an illustration of the pattern.
