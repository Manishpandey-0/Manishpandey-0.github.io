#!/usr/bin/env node
// Builds the long-form pages from Markdown. No packages needed.
//   content/articles/*.md  ->  writing/<slug>.html   (notes)
//   content/work/*.md      ->  work/<slug>.html      (case studies)
//   content/pages/*.md     ->  <slug>.html           (privacy, 404)
// plus sitemap.xml. Run from anywhere:  node tools/build.mjs
//
// Markdown supported: front matter (key: value), ## and ### headings, paragraphs,
// - and 1. lists, ``` fenced code, `inline code`, **bold**, [links](url),
// > note lines, and raw HTML blocks (a block whose first line starts with "<").
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://manishpandey-0.github.io';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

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
    if (h) { flushAll(); if (h[1].length > 1) html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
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

const head = ({ title, description, path, up, type = 'article', noindex = false }) => `<!doctype html>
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
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f1e7">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Geist:wght@400;500&family=Geist+Mono:wght@400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${up}css/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
  <div class="container mast__bar">
    <ul class="mast__links" aria-label="Sections">
      <li><a href="${up}index.html#work"${type === 'case' ? ' aria-current="page"' : ''}>Work</a></li>
      <li><a href="${up}index.html#services">Services</a></li>
      <li><a href="${up}index.html#writing"${type === 'article' ? ' aria-current="page"' : ''}>Writing</a></li>
      <li><a href="${up}index.html#about">About</a></li>
    </ul>
    <a class="mast__mark" href="${up}index.html" aria-label="Manish Pandey, home">Manish Pandey</a>
    <a class="mast__mail" href="${up}index.html#contact">Get in touch</a>
  </div>
</header>
`;

const foot = (up) => `<footer class="colophon">
  <div class="container">
    <p>© 2026 Manish Pandey. Set in Bodoni Moda and Geist, built by hand as static pages, with no cookies or analytics. <a href="${up}privacy.html">Privacy</a>.</p>
  </div>
</footer>
</body>
</html>
`;

const end = (up, back) => `<div class="prose__end">
      <a class="link" href="${back.href}">${back.text}</a>
      <a class="btn" href="${up}index.html#contact">Discuss your performance problem</a>
    </div>`;

function article(meta, body) {
  const up = '../';
  return head({ title: `${meta.title}, Manish Pandey`, description: meta.summary, path: `writing/${meta.slug}.html`, up, type: 'article' }) + `<main id="main">
  <article>
    <header class="page-head"><div class="container">
      <a class="crumb link" href="${up}index.html#writing">Notes from the database</a>
      <h1>${inline(meta.title)}</h1>
      <p class="lead">${inline(meta.summary)}</p>
      <p class="meta">Manish Pandey, ${meta.minutes} min read</p>
    </div></header>
    <div class="container prose">
      <div class="prose__body">
${md(body)}
      </div>
      ${end(up, { href: `${up}index.html#writing`, text: 'More notes' })}
    </div>
  </article>
</main>
` + foot(up);
}

function work(meta, body) {
  const up = '../';
  const fact = (label, value, cls = '') => value ? `<div${cls ? ` class="${cls}"` : ''}><dt>${label}</dt><dd>${inline(value)}</dd></div>` : '';
  return head({ title: `${meta.title}, Manish Pandey`, description: meta.summary, path: `work/${meta.slug}.html`, up, type: 'case' }) + `<main id="main">
  <article>
    <header class="page-head"><div class="container">
      <a class="crumb link" href="${up}index.html#work">Work</a>
      <h1>${inline(meta.title)}</h1>
      <p class="lead">${inline(meta.summary)}</p>
      <dl class="facts">
        ${fact('Outcome', meta.outcome, 'facts__outcome')}
        ${fact('Where', meta.where)}
        ${fact('Role', meta.role)}
        ${fact('Stack', meta.stack)}
      </dl>
    </div></header>
    <div class="container prose">
      <div class="prose__body">
${md(body)}
      </div>
      ${end(up, { href: `${up}index.html#work`, text: 'All work' })}
    </div>
  </article>
</main>
` + foot(up);
}

function page(meta, body) {
  const up = meta.slug === '404' ? '/' : '';
  return head({ title: `${meta.title}, Manish Pandey`, description: meta.summary, path: `${meta.slug}.html`, up, type: 'website', noindex: meta.slug === '404' }) + `<main id="main">
  <header class="page-head"><div class="container">
    <h1>${inline(meta.title)}</h1>
    ${meta.summary ? `<p class="lead">${inline(meta.summary)}</p>` : ''}
  </div></header>
  <div class="container prose">
    <div class="prose__body">
${md(body)}
    </div>
  </div>
</main>
` + foot(up);
}

const built = [];
const run = (dir, outDir, render) => {
  const src = join(root, 'content', dir);
  if (!existsSync(src)) return;
  if (outDir) mkdirSync(join(root, outDir), { recursive: true });
  for (const f of readdirSync(src).filter((x) => x.endsWith('.md')).sort()) {
    const { meta, body } = read(join(src, f));
    meta.slug ||= f.replace(/\.md$/, '');
    const rel = outDir ? `${outDir}/${meta.slug}.html` : `${meta.slug}.html`;
    writeFileSync(join(root, rel), render(meta, body));
    built.push(rel);
    console.log(rel);
  }
};
run('articles', 'writing', article);
run('work', 'work', work);
run('pages', '', page);

const urls = ['', ...built.filter((p) => p !== '404.html')];
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`sitemap.xml\n${built.length} page(s) built`);
