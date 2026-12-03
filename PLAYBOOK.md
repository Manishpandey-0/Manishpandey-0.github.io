# Manish's freelance playbook

Everything for the site, the writing and getting paid work, in one place.

---

## 1. Before you put the site live (15 minutes)

1. **Contact address.** Every contact link opens an email to your Gmail. To change it, replace the address in `index.html` and the `EMAIL` line in `tools/build.mjs`, then run `node tools/build.mjs`.
   Better later: a Cal.com or Calendly "Intro call" link in place of `mailto:`.
2. **Send a better photo.** `img/manish.png` is 260x323 px, cut from your resume. A 1200 px wide photo (plain wall, daylight,
   shoulders up) will look much sharper in the About section. Keep the file name `img/manish.png`.
3. **Check the facts.** The site uses only facts from your resume: about 5 s to 1.5 s, CSV ingestion about 60% faster,
   retrieval and deletion 60 to 70% faster, HackAIthon 2025 win, SkyLark Labs 2024, C3i Hub 2023 and the AINA 2024 paper,
   M.Tech at IIT Jammu from 2022. Code, query plans and diagrams are illustrations written for the site and are labelled
   that way. Keep it so: never publish employer code, plans, table names or customer names.
4. **Check your employment contract.** Many contracts restrict side work or require approval. Read yours before taking
   your first client.

## 2. Put it online for free

The site is plain HTML, so any static host works.

**Option A: GitHub Pages (simplest, you already have GitHub)**
1. Create a repo named `Manishpandey-0.github.io`.
2. Push the folder (git ignores the working folders `.hallmark`, `.taste-skill` and `shots`).
3. Settings > Pages > Deploy from branch `main`. The site goes live at `https://manishpandey-0.github.io`.

**Option B: Netlify or Cloudflare Pages**: drag the folder onto app.netlify.com/drop. Done in a minute.

**Your own domain** (about ₹800 to ₹1,200 a year): buy `manishpandey.dev` or similar on Cloudflare or Namecheap and point it
at the host. Then uncomment the `<link rel="canonical">` line in `index.html` with the real URL.

## 3. Writing workflow: one problem, three places

You said you want to write about how you fixed real problems (bulk updates, bulk reads, imports, EF Core configuration).
That is the best possible content for a freelance backend engineer, because clients search for exactly those problems.

**For every fix you are proud of:**

1. **Write it once** as Markdown in `content/articles/<slug>.md` (copy one of the three notes as a template; a `> ` line becomes a note box).
   Shape that works:
   - the problem in one paragraph, in plain words (what was slow, how slow);
   - the "before" code;
   - the "after" code;
   - what changed in numbers;
   - the trade-offs (when *not* to do this). This part builds trust.
2. **Publish on your site**: `node tools/build.mjs`, add it to the Writing section in `index.html`, push.
3. **Cross-post to Medium**: Import a story > paste your site URL. Medium keeps a canonical link to your site, so Google
   credits your site. Add it to the publications *Level Up Coding*, *ITNEXT* or *.NET Programming* for more readers.
4. **LinkedIn post (not the full article)**: 120 to 200 words + one image of the before/after code
   (use carbon.now.sh or ray.so to make the screenshot). Template:

   > A purge job was loading 50k rows into memory just to delete them.
   >
   > The fix in EF Core 7+: `ExecuteDeleteAsync`. One SQL statement, nothing loaded, nothing tracked.
   >
   > What you give up: interceptors don't run, loaded entities go stale, EF-only cascades don't apply.
   >
   > Full write-up with batching and the index that made it fast: [link]
   >
   > #dotnet #efcore #sqlserver

   Post Tuesday to Thursday, 8 to 10 am US Eastern if you want US clients. Reply to every comment in the first hour.

**Ideas queue (from your own work)**
- Configuring EF Core: `DbContext` pooling, compiled queries, `NoTracking` by default, retry on transient faults.
- Reading an execution plan for a .NET developer: the 5 things to look for.
- k6 load testing a .NET API in 30 minutes.
- CQRS with MediatR without over-engineering it.
- Building a RAG assistant over PDFs with Azure OpenAI (your HackAIthon project, described without company data).
- Website case studies, once you build your first client sites.

One article every two weeks is plenty. Consistency beats volume.

## 4. How to show these skills (proof clients trust)

1. **Public GitHub repos that mirror your articles.** Your GitHub today shows 2021 web-course clones and ML projects.
   Clients for .NET work will look there. Add 2 or 3 small, clean repos:
   - `efcore-bulk-operations`: a console app with a SQL Server Docker container that benchmarks
     `SaveChanges` vs `ExecuteUpdate` vs `SqlBulkCopy` with **BenchmarkDotNet**, numbers in the README.
   - `clean-architecture-api`: a minimal ASP.NET Core API with CQRS, MediatR, EF Core, tests and a k6 script.
   - `rag-pdf-assistant`: a small Azure OpenAI or OpenAI demo that answers questions over a sample PDF.
   Pin them on your GitHub profile, add a profile README, and archive or unpin the old clones.
2. **Benchmarks beat claims.** "60% faster" with a BenchmarkDotNet table is far more convincing than the sentence alone.
3. **Case studies on the site.** After each client project, ask permission and write: problem, approach, result, a quote.
   Add them to the Work section. Never invent quotes or clients.
4. **LinkedIn profile**: headline like *Backend engineer · .NET, EF Core, SQL Server · I make slow APIs fast*; Featured section
   with your site and best article; turn on "Open to: freelance/contract" (visible to recruiters only if you prefer).

## 5. Getting the first clients

Order of what usually works fastest for an engineer with a full-time job and real experience:

1. **Your network first.** Message 20 people you have worked or studied with (IIT Jammu, Optym alumni, interns) saying exactly
   what you do: "I'm taking small freelance projects fixing slow .NET/SQL Server backends and building websites for small
   businesses. If you hear of anyone, I'd appreciate an intro." Most first gigs come from here.
2. **Upwork / Contra / Toptal.**
   - Upwork: niche profile ("EF Core and SQL Server performance"), not "full-stack developer". Apply to 3 to 5 well-matched jobs a day
     with a short proposal that names their exact problem and links one of your articles.
   - Toptal and Arc.dev pay more but have a screening; worth applying once you have 2 or 3 repos and articles.
3. **Website service locally.** Small businesses near you (clinics, coaching centres, cafes, shops) often have no site or a
   bad one. Offer a fixed package. Show them a mock of *their* site before they pay.
4. **Content compounding.** Articles bring inbound leads after 3 to 6 months. Keep writing.

## 6. Pricing (starting points, adjust to demand)

| Work | International clients | Indian clients |
|---|---|---|
| .NET / SQL Server performance audit (fixed scope, report + fixes) | USD 600 to 1,500 | ₹30k to 75k |
| Backend development, hourly | USD 35 to 60/h to start, raise after 3 good reviews | ₹1,500 to 3,000/h |
| AI assistant / RAG prototype | USD 1,500 to 4,000 | ₹75k to 2L |
| Small-business website (5 pages, form, domain setup) | USD 400 to 900 | ₹15k to 40k |
| Website care plan (hosting help, edits, monthly) | USD 30 to 60/mo | ₹1,000 to 3,000/mo |

Rules that keep the rate high:
- Quote **fixed prices for defined jobs** ("make these 3 endpoints under 500 ms") rather than hours.
- Take **50% upfront** for new clients.
- Always send a short written scope: what is included, what is not, delivery date, number of revisions.
- For international payments use Wise, Payoneer or Razorpay international; keep invoices for GST/income tax (talk to a CA once
  income becomes regular).

## 7. Updating the site

- Text on the home page: edit `index.html` directly.
- Notes, case studies and the privacy page are Markdown in `content/articles`, `content/work` and `content/pages`.
  Run `node tools/build.mjs` after any change; it also rewrites `sitemap.xml`.
- New case study: copy `content/work/sql-server-latency.md`, fill in the front matter (outcome, where, role, stack), build,
  then add a row to the work table in `index.html`. End every case with a "What is real on this page" note.
- Styles live in `css/` (`tokens.css` holds every colour and font), behaviour in `js/site.js`. No packages, no build step
  beyond the Markdown script.
