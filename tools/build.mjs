#!/usr/bin/env node
// Builds the whole site:  npm install  once, then  npm run build
//   src/app.js             ->  js/app.js and index.html   (the six main pages)
//   content/articles/*.md  ->  writing/<slug>.html
//   content/work/*.md      ->  work/<slug>.html           (case studies)
//   content/pages/*.md     ->  <slug>.html                (privacy, 404)
// plus sitemap.xml.
//
// Markdown supported: front matter (key: value), ## and ### headings, paragraphs,
// - and 1. lists, ``` fenced code, `inline code`, **bold**, [links](url),
// > note lines, and raw HTML blocks (a block whose first line starts with "<").
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { P, AREAS, ABOUT, XPF, EDU, AWARD, SKILL, SERVICES, OPENTO, NOTE, CASE, FINE } from '../src/data.js';

const SITE = 'https://manishpandey-0.github.io';
const MAIL = 'manishpandey0000012@gmail.com';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const id = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const typo = (s) => s.replace(/(\w)'(\w)/g, '$1’$2');
const inline = (s) => typo(esc(s))
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' rel="noopener"' : ''}>${t}</a>`);

function md(body) {
  const lines = body.split(/\r?\n/);
  const html = [];
  let para = [], list = null, code = null, raw = null, note = null;
  const flushPara = () => { if (para.length) { html.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => { if (list) { html.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
  const flushNote = () => { if (note) { html.push(`<aside class="note"><p>${inline(note.join(' '))}</p></aside>`); note = null; } };
  const flushAll = () => { flushPara(); flushList(); flushNote(); };
  for (const line of lines) {
    if (code) {
      if (line.startsWith('```')) { html.push(`<pre class="code" tabindex="0"><code>${esc(code.lines.join('\n'))}</code></pre>`); code = null; }
      else code.lines.push(line);
      continue;
    }
    if (raw) { if (!line.trim()) { html.push(raw.join('\n')); raw = null; } else raw.push(line); continue; }
    if (line.startsWith('```')) { flushAll(); code = { lines: [] }; continue; }
    if (/^<[a-z]/i.test(line)) { flushAll(); raw = [line]; continue; }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) { flushAll(); if (h[1].length > 1) html.push(`<h${h[1].length} id="${id(h[2])}">${inline(h[2])}</h${h[1].length}>`); continue; }
    const q = line.match(/^>\s?(.*)$/);
    if (q) { flushPara(); flushList(); (note ||= []).push(q[1]); continue; }
    const li = line.match(/^\s*(?:-|\d+\.)\s+(.*)$/);
    if (li) { flushPara(); flushNote(); const tag = /^\s*\d/.test(line) ? 'ol' : 'ul'; if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; } list.items.push(li[1]); continue; }
    if (!line.trim()) { flushAll(); continue; }
    flushList(); flushNote(); para.push(line.trim());
  }
  if (raw) html.push(raw.join('\n'));
  flushAll();
  return html.join('\n');
}

function read(file) {
  const src = readFileSync(file, 'utf8');
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const meta = {}; let body = src;
  if (m) { for (const l of m[1].split(/\r?\n/)) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } body = m[2]; }
  body = body.replace(/^#\s+.*\r?\n/m, '');
  const words = body.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  meta.minutes = Math.max(1, Math.ceil(words / 200));
  return { meta, body };
}

const head = ({ title, description, path, up, type = 'article', noindex = false, extra = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}/${path}">`}
<meta property="og:type" content="${type}">
<meta property="og:url" content="${SITE}/${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#173f3a">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@400..700&display=swap" rel="stylesheet">
${extra}</head>
`;

const PAGES = [['', 'Home'], ['#work', 'Work'], ['#experience', 'Experience'], ['#skills', 'Skills'], ['#services', 'Services'], ['#contact', 'Contact']];
const open = (up, tone, on) => `<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav t-${tone}">
  <a class="nav__n" href="${up || './'}">Manish Pandey</a>
  <nav aria-label="Pages">${PAGES.map(([h, t]) => `<a href="${up || './'}${h}"${h === on ? ' aria-current="true"' : ''}>${t}</a>`).join('')}</nav>
</header>
`;
const canvas = (art) => `<canvas class="art" data-art="${art}" aria-hidden="true"></canvas>`;
const close = (up) => `<section class="end">
  <h2>Tell me what you need</h2>
  <a class="btn" href="${up || './'}#contact">Email me</a>
  <p>© 2026 Manish Pandey. No cookies, no analytics. <a href="${up || './'}privacy.html">Privacy</a></p>
</section>
<script src="${up}js/page.js" defer></script>
</body>
</html>
`;

const list = (dir) => readdirSync(join(root, 'content', dir)).filter((f) => f.endsWith('.md')).sort().map((f) => {
  const d = read(join(root, 'content', dir, f));
  d.meta.slug ||= f.replace(/\.md$/, '');
  return d;
});
const all = [...list('articles').map((d) => ({ ...d, dir: 'writing' })), ...list('work').map((d) => ({ ...d, dir: 'work' }))];

// one template for articles and case studies; the front matter picks the colour (tone) and the drawing (art)
function piece({ meta, body, dir }) {
  const up = '../', study = dir === 'work', html = md(body);
  const toc = [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)];
  const fact = (label, value, cls = '') => value ? `<div${cls ? ` class="${cls}"` : ''}><dt>${label}</dt><dd>${inline(value)}</dd></div>` : '';
  return head({ title: `${meta.title}, Manish Pandey`, description: meta.summary, path: `${dir}/${meta.slug}.html`, up, extra: `<link rel="stylesheet" href="${up}css/page.css">\n` }) + open(up, meta.tone, '#work') + `<main id="main">
<article>
<header class="top t-${meta.tone}">
  <div>
    <a class="crumb" href="${up}${study ? '#work' : '#writing'}">${study ? 'All work' : 'All articles'}</a>
    <h1>${inline(meta.title)}</h1>
    <p class="lead">${inline(meta.summary)}</p>
    <p class="meta">${meta.minutes} min read</p>
  </div>
  ${canvas(meta.art)}
</header>
${study ? `<dl class="facts">${fact('Outcome', meta.outcome, 'facts__outcome')}${fact('Where', meta.where)}${fact('Role', meta.role)}${fact('Stack', meta.stack)}</dl>\n` : ''}<div class="wrap">
<nav class="toc" aria-label="On this page"><h2>On this page</h2><ol>${toc.map((t) => `<li><a href="#${t[1]}">${t[2]}</a></li>`).join('')}</ol></nav>
<div class="body">
${html}
</div>
</div>
</article>
<section class="more"><h2>Read next</h2><ul>${all.filter((d) => d.meta.slug !== meta.slug).map((d) => `<li class="t-${d.meta.tone}">${canvas(d.meta.art)}<a href="${up}${d.dir}/${d.meta.slug}.html">${inline(d.meta.title)}</a></li>`).join('')}</ul></section>
</main>
` + close(up);
}

function page({ meta, body }) {
  const up = meta.slug === '404' ? '/' : '';
  return head({ title: `${meta.title}, Manish Pandey`, description: meta.summary, path: `${meta.slug}.html`, up, type: 'website', noindex: meta.slug === '404', extra: `<link rel="stylesheet" href="${up}css/page.css">\n` }) + open(up, 'plain') + `<main id="main">
<header class="top t-plain"><div><h1>${inline(meta.title)}</h1><p class="lead">${inline(meta.summary)}</p></div></header>
<div class="wrap"><div class="body" style="grid-column:1/-1">
${md(body)}
</div></div>
</main>
` + close(up);
}

// The main pages are drawn by js/app.js. The same words also sit in the HTML as plain text,
// for search engines and for visitors without scripts.
const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const plain = `<main class="plain">
<h1>Slow systems, made fast and kept simple</h1>
${ABOUT.map((a) => `<p>${a}</p>`).join('\n')}
<h2>Work</h2>
${AREAS.map((a) => `<h3>${a}</h3>${li(P.filter((p) => p.a === a).map((p) => `<strong>${p.t}</strong>. ${p.s} ${p.res}`))}`).join('\n')}
<h2>Articles and case studies</h2>
${li([...NOTE, ...CASE].map((n) => `<a href="${n[2]}">${n[0]}</a>. ${n[1]}`))}
<h2>Experience</h2>
${XPF.map((x) => `<h3>${x.w}, ${x.r}</h3><p>${x.y}. ${x.s}</p>${li(x.g.flatMap((g) => g[1]).map((b) => `<strong>${b[0]}</strong>. ${b[1]}`))}`).join('\n')}
<h2>Education and recognition</h2>
${li([...EDU, ...AWARD].map((e) => e.join(', ')))}
<h2>Skills</h2>
${li(SKILL.map((s) => `<strong>${s[0]}</strong>: ${s[1].join(', ')}`))}
<h2>Services</h2>
${SERVICES.map((g) => `<h3>${g[0]}</h3>${li(g[1].map((s) => `<strong>${s[0]}</strong>. ${s[1]}`))}`).join('\n')}
<h3>${OPENTO[0]}</h3><p>${OPENTO[1]}</p>
<h2>Contact</h2>
<p><a href="mailto:${MAIL}">${MAIL}</a>, <a href="https://github.com/Manishpandey-0">GitHub</a>, <a href="https://www.linkedin.com/in/manish-iitj/">LinkedIn</a></p>
<p>${FINE} <a href="privacy.html">Privacy</a></p>
</main>`;
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Manish Pandey', jobTitle: 'Senior Software Engineer', url: `${SITE}/`, sameAs: ['https://github.com/Manishpandey-0', 'https://www.linkedin.com/in/manish-iitj/'], knowsAbout: ['C#', '.NET', 'EF Core', 'SQL Server', 'Query performance', 'Azure Service Bus', 'React', 'TypeScript', 'Azure OpenAI', 'Retrieval-augmented generation'], alumniOf: ['Indian Institute of Technology Jammu', 'Institute of Engineering and Management, Kolkata'] };
const home = head({
  title: 'Manish Pandey, senior software engineer: .NET, SQL Server, React and AI', path: '', up: '', type: 'website',
  description: 'Senior software engineer who makes slow .NET and SQL Server systems fast, and builds AI features. 26 projects, services, and open to software engineer roles.',
  extra: `<script>document.documentElement.classList.add('js')</script>
<style>@view-transition{navigation:auto}:where(.js) body{background:#173f3a}.js .plain{display:none}</style>
<noscript><link rel="stylesheet" href="css/page.css"></noscript>
<link rel="preload" href="js/app.js" as="script">
<script type="application/ld+json">${JSON.stringify(person)}</script>
`,
}) + `<body>
${plain}
<script src="js/app.js"></script>
</body>
</html>
`;

for (const n of ['app', 'page']) await build({ entryPoints: [join(root, 'src', `${n}.js`)], bundle: true, minify: true, format: 'iife', outfile: join(root, 'js', `${n}.js`), logLevel: 'error' });
const built = [];
const put = (rel, html) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), html); built.push(rel); console.log(rel); };
put('index.html', home);
all.forEach((d) => put(`${d.dir}/${d.meta.slug}.html`, piece(d)));
list('pages').forEach((d) => put(`${d.meta.slug}.html`, page(d)));

writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${built.filter((p) => p !== '404.html').map((u) => `  <url><loc>${SITE}/${u === 'index.html' ? '' : u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`sitemap.xml\n${built.length} pages built`);
