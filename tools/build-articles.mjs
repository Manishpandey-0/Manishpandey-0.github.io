#!/usr/bin/env node
// Turns every content/articles/*.md into writing/<slug>.html in the site's look.
// Usage (from the site folder):  node tools/build-articles.mjs
// No packages needed. Supports: front matter (title, slug, summary), # / ## / ### headings,
// paragraphs, - and 1. lists, ``` fenced code, `inline code`, **bold**, [links](url).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'content', 'articles');
const out = join(root, 'writing');
mkdirSync(out, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="link" href="$2">$1</a>');

function md(body) {
  const lines = body.split(/\r?\n/);
  const html = [];
  let para = [], list = null, code = null;
  const flushPara = () => { if (para.length) { html.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => { if (list) { html.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (const line of lines) {
    if (code) {
      if (line.startsWith('```')) { html.push(`<pre class="code" data-lang="${code.lang}"><code>${esc(code.lines.join('\n'))}</code></pre>`); code = null; }
      else code.lines.push(line);
      continue;
    }
    if (line.startsWith('```')) { flushPara(); flushList(); code = { lang: line.slice(3).trim() || 'text', lines: [] }; continue; }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) { flushPara(); flushList(); if (h[1].length > 1) html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    const li = line.match(/^\s*(?:-|\d+\.)\s+(.*)$/);
    if (li) { flushPara(); const tag = /^\s*\d/.test(line) ? 'ol' : 'ul'; if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; } list.items.push(li[1]); continue; }
    if (!line.trim()) { flushPara(); flushList(); continue; }
    flushList(); para.push(line.trim());
  }
  flushPara(); flushList();
  return html.join('\n');
}

const page = (meta, content) => `<!doctype html>
<html lang="en" data-type="software" data-radius="sharp" data-buttons="pill" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}: Manish Pandey</title>
<meta name="description" content="${esc(meta.summary || '')}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.summary || '')}">
<meta property="og:image" content="../share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#0f1f10">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/system.css">
<link rel="stylesheet" href="../assets/motion/motion.css">
<style>
:root {
  --p-bg: #0f1f10; --p-surface: #162a17; --p-ink: #ffffff; --p-muted: #9aa39a;
  --p-accent: #c6f19d; --p-accent-ink: #0f1f10; --p-action: #c6f19d; --p-action-ink: #0f1f10;
  --p-inv-bg: #ffffff; --p-inv-surface: #ecedec; --p-inv-ink: #0f1f10; --p-inv-muted: #606c60;
  --p-inv-accent: #0f1f10; --p-inv-accent-ink: #ffffff; --p-inv-action: #0f1f10; --p-inv-action-ink: #ffffff;
  --font-display: "Instrument Sans", system-ui, sans-serif;
  --font-text: "Instrument Sans", system-ui, sans-serif;
  --font-mono: "DM Mono", ui-monospace, Consolas, monospace;
  --display-weight: 500; --display-tracking: -0.028em; --display-tracking-xl: -0.036em; --display-stretch: 96%;
}
.post { padding: calc(var(--nav) + var(--s-9)) 0 var(--s-9); }
.post__head { max-width: 760px; }
.post__head h1 { font-size: clamp(38px, 3vw + 20px, 60px); line-height: 1.05; }
.post__head .t-lead { margin-top: var(--s-5); color: var(--muted); }
.post__meta { margin-top: var(--s-5); font-size: 14px; color: var(--muted); }
.post__body { max-width: 720px; margin-top: var(--s-8); }
.post__body > * + * { margin-top: var(--s-5); }
.post__body h2 { font-size: clamp(26px, 1vw + 20px, 34px); margin-top: var(--s-8); }
.post__body h3 { font-size: 22px; margin-top: var(--s-7); }
.post__body p, .post__body li { font-size: 18px; line-height: 1.7; }
.post__body ul, .post__body ol { padding-left: 1.2em; list-style: disc; display: grid; gap: var(--s-2); }
.post__body :not(pre) > code { font: 0.9em var(--font-mono); padding: 0.1em 0.35em; border-radius: 4px; background: var(--p-surface); }
.post__body pre.code { overflow-x: auto; padding: var(--s-5); background: var(--p-surface); border: 1px solid color-mix(in oklab, var(--ink) 12%, transparent); border-radius: var(--r-md); font: 14px/1.65 var(--font-mono); }
.post__end { max-width: 720px; margin-top: var(--s-9); padding-top: var(--s-6); border-top: 1px solid var(--line); display: flex; flex-wrap: wrap; gap: var(--s-5); align-items: center; justify-content: space-between; }
</style>
</head>
<body>
<header class="nav">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="../index.html">Manish Pandey</a>
    <nav class="nav__links" aria-label="Main">
      <div class="nav__item"><a class="nav__link" href="../index.html#work">Work</a></div>
      <div class="nav__item"><a class="nav__link" href="../index.html#services">Services</a></div>
      <div class="nav__item"><a class="nav__link" href="../index.html#writing" aria-current="page">Writing</a></div>
      <div class="nav__item"><a class="nav__link" href="../index.html#about">About</a></div>
    </nav>
    <div class="nav__actions"><a class="btn btn--primary" href="mailto:manishpandey0000012@gmail.com?subject=Call%20request">Book a call</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>
<main id="top">
  <article class="post"><div class="wrap">
    <div class="post__head">
      <h1>${esc(meta.title)}</h1>
      <p class="t-lead">${esc(meta.summary || '')}</p>
      <p class="post__meta">Manish Pandey, backend engineer</p>
    </div>
    <div class="post__body">
${content}
    </div>
    <div class="post__end">
      <a class="link" href="../index.html#writing">Read the other notes</a>
      <a class="btn btn--primary" href="mailto:manishpandey0000012@gmail.com?subject=Call%20request">Book a call</a>
    </div>
  </div></article>
</main>
<script type="module" src="../assets/system.js"></script>
<script type="module" src="../assets/motion/motion.js"></script>
</body>
</html>
`;

let n = 0;
for (const f of readdirSync(src).filter((f) => f.endsWith('.md'))) {
  const raw = readFileSync(join(src, f), 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const meta = {}; let body = raw;
  if (m) { for (const l of m[1].split(/\r?\n/)) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } body = m[2]; }
  meta.slug ||= f.replace(/\.md$/, '');
  meta.title ||= (body.match(/^#\s+(.*)$/m) || [])[1] || meta.slug;
  writeFileSync(join(out, `${meta.slug}.html`), page(meta, md(body)));
  console.log(`writing/${meta.slug}.html`);
  n++;
}
console.log(`${n} article page(s) built`);
