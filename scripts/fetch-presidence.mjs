#!/usr/bin/env node
// Copies the photos of the latest news from the Presidency of Burkina Faso's website
// (presidencedufaso.bf) for the homepage slideshow, newest first. Runs daily from
// .github/workflows/daily-news.yml. No dependencies: Node 20+.
//
// Each photo keeps its credit ("© Présidence du Faso") and a link to the original article.
// The Presidency's site is sometimes slow or drops connections, so every request is retried,
// and if it can't be reached the slideshow keeps yesterday's photos.

import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'data/presidence.json');
const DIR = resolve(ROOT, 'images/presidence');
const FEED = process.env.PRESIDENCE_FEED || 'https://www.presidencedufaso.bf/feed/';
const SITE = /^https:\/\/(www\.)?presidencedufaso\.bf\//;
const MAX_PHOTOS = 20;
const UA = 'Mozilla/5.0 (compatible; community-website-bot/1.0)';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—' };
const decode = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, n) => (xml.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')) || [])[1] || '';

async function get(url, as = 'text') {
  let last;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(40000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return as === 'bytes' ? { type: res.headers.get('content-type') || '', body: new Uint8Array(await res.arrayBuffer()) } : await res.text();
    } catch (e) { last = e; await new Promise((r) => setTimeout(r, 2000 * attempt)); }
  }
  throw last;
}

async function main() {
  let previous = { photos: [] };
  try { previous = JSON.parse(await readFile(OUT, 'utf-8')); } catch {}
  const known = new Map((previous.photos || []).map((p) => [p.link, p]));

  const xml = await get(FEED);
  const items = (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).map((it) => ({
    title: decode(tag(it, 'title')).slice(0, 160),
    link: decode(tag(it, 'link')),
    date: new Date(decode(tag(it, 'pubDate'))),
  })).filter((it) => SITE.test(it.link) && !isNaN(it.date));

  await mkdir(DIR, { recursive: true });
  const photos = [];
  for (const it of items) {
    if (photos.length >= MAX_PHOTOS) break;
    const old = known.get(it.link);
    if (old) { photos.push(old); continue; }
    try {
      const html = await get(it.link);
      const img = (html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || [])[1];
      if (!img || !SITE.test(img) || !/\.(jpe?g|png|webp)(\?|$)/i.test(img)) continue;
      const { type, body } = await get(img, 'bytes');
      if (!/^image\//.test(type) || body.length < 8000) continue; // skip logos and icons
      const ext = (img.match(/\.(jpe?g|png|webp)(\?|$)/i)[1] || 'jpg').toLowerCase().replace('jpeg', 'jpg');
      const slug = it.link.replace(SITE, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || String(it.date.getTime());
      const file = `images/presidence/${slug}.${ext}`;
      await writeFile(resolve(ROOT, file), body);
      photos.push({ src: file, date: it.date.toISOString(), link: it.link, caption: it.title, credit: '© Présidence du Faso' });
    } catch (e) { console.log(`Skipped ${it.link}: ${e.message}`); }
  }
  // Keep older photos while the feed only lists a few new ones.
  for (const p of previous.photos || []) if (photos.length < MAX_PHOTOS && !photos.some((q) => q.link === p.link)) photos.push(p);
  photos.sort((a, b) => new Date(b.date) - new Date(a.date));
  photos.length = Math.min(photos.length, MAX_PHOTOS);
  if (!photos.length) { console.log('No photos found; keeping the current slideshow.'); return; }

  const keep = new Set(photos.map((p) => p.src.split('/').pop()));
  for (const f of await readdir(DIR)) if (!f.startsWith('.') && !keep.has(f)) await unlink(resolve(DIR, f));

  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), source: 'https://www.presidencedufaso.bf/', photos }, null, 2) + '\n');
  console.log(`Wrote ${photos.length} photos to data/presidence.json`);
}

main().catch((e) => { console.error(`Presidency photos: ${e.message}`); process.exitCode = 1; });
