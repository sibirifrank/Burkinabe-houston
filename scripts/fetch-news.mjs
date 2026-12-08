#!/usr/bin/env node
// Fetches Burkina Faso headlines from public RSS feeds and writes data/news.json.
// Runs daily from .github/workflows/daily-news.yml. No dependencies: Node 20+.
//
// Only headlines, a short excerpt and a link back to the original article are kept,
// so readers go to the publisher's site to read the full story.
//
//   node scripts/fetch-news.mjs
//
// To use other feeds, edit FEEDS below (or set NEWS_FEEDS to a JSON array for testing).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'data/news.json');

// filter: true keeps only items that mention Burkina (for general Africa feeds).
const FEEDS = process.env.NEWS_FEEDS ? JSON.parse(process.env.NEWS_FEEDS) : [
  { name: 'Lefaso.net',  url: 'https://lefaso.net/spip.php?page=backend' },
  { name: 'Burkina24',   url: 'https://burkina24.com/feed/' },
  { name: 'Sidwaya',     url: 'https://www.sidwaya.info/feed/' },
  { name: 'RFI Afrique', url: 'https://www.rfi.fr/fr/afrique/rss', filter: true },
  { name: 'Google Actualités', url: 'https://news.google.com/rss/search?q=%22Burkina+Faso%22+when:2d&hl=fr&gl=BF&ceid=BF:fr', google: true },
];

const KEEP_DAYS = 7;        // drop items older than this
const MAX_ITEMS = 60;       // total items kept in news.json
const MAX_PER_SOURCE = 15;  // so one outlet doesn't crowd out the others
// Google News names some outlets differently from their own feeds; merge them.
const SOURCE_ALIASES = [
  [/^lefaso\.net\b/i, 'Lefaso.net'],
  [/^burkina24(\.com)?$/i, 'Burkina24'],
  [/^sidwaya\b/i, 'Sidwaya'],
  [/^rfi\b/i, 'RFI Afrique'],
];
const canonicalSource = (name) => (SOURCE_ALIASES.find(([re]) => re.test(name)) || [, name])[1];

const KEYWORDS = /burkina|ouagadougou|bobo-dioulasso|faso\b|burkinab/i;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', eacute: 'é',
  egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', icirc: 'î', ucirc: 'û', acirc: 'â' };

function decode(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

const stripTags = (html) => decode(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1].trim() : '';
}
function attr(xml, name, attribute) {
  const m = xml.match(new RegExp(`<${name}\\s[^>]*${attribute}=["']([^"']+)["']`, 'i'));
  return m ? decode(m[1]) : '';
}

function truncate(text, n = 220) {
  if (text.length <= n) return text;
  return text.slice(0, text.lastIndexOf(' ', n) > 0 ? text.lastIndexOf(' ', n) : n).replace(/[\s,;:.]+$/, '') + '…';
}

function imageOf(item) {
  const img = attr(item, 'media:content', 'url') || attr(item, 'media:thumbnail', 'url') ||
    (/<enclosure[^>]*type=["']image/i.test(item) ? attr(item, 'enclosure', 'url') : '');
  if (img) return img;
  const inHtml = decode(tag(item, 'content:encoded') || tag(item, 'description')).match(/<img[^>]+src=["']([^"']+)["']/i);
  return inHtml ? inHtml[1] : '';
}

function parseFeed(xml, feed) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map((item) => {
    let title = stripTags(tag(item, 'title'));
    let link = stripTags(tag(item, 'link')) || attr(item, 'link', 'href');
    let source = feed.name;
    if (feed.google) {
      // Google News titles look like "Headline - Publisher"; the publisher is also in <source>.
      const src = stripTags(tag(item, 'source'));
      if (src) { source = src; title = title.replace(new RegExp(`\\s+-\\s+${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), ''); }
    }
    const rawDate = stripTags(tag(item, 'pubDate') || tag(item, 'dc:date') || tag(item, 'published') || tag(item, 'updated'));
    const date = new Date(rawDate);
    let excerpt = feed.google ? '' : truncate(stripTags(tag(item, 'description') || tag(item, 'summary')));
    if (excerpt.toLowerCase().startsWith(title.toLowerCase())) excerpt = '';
    return {
      title, link, source, excerpt,
      image: feed.google ? '' : imageOf(item),
      date: isNaN(date) ? null : date.toISOString(),
    };
  }).filter((it) => it.title && /^https?:\/\//.test(it.link))
    .filter((it) => !feed.filter || KEYWORDS.test(`${it.title} ${it.excerpt}`));
}

async function fetchFeed(feed) {
  const res = await fetch(feed.url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; community-news-bot/1.0)', Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  // Respect the feed's declared encoding (some French sites still use ISO-8859-1).
  const head = new TextDecoder('ascii').decode(buf.slice(0, 200));
  const enc = (head.match(/encoding=["']([\w-]+)["']/i) || [])[1] || 'utf-8';
  let text;
  try { text = new TextDecoder(enc).decode(buf); } catch { text = new TextDecoder('utf-8').decode(buf); }
  return parseFeed(text, feed);
}

const normTitle = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

async function main() {
  let previous = [];
  try { previous = JSON.parse(await readFile(OUT, 'utf-8')).items || []; } catch {}

  const fresh = [];
  const report = [];
  for (const feed of FEEDS) {
    try {
      const items = await fetchFeed(feed);
      fresh.push(...items);
      report.push(`${feed.name}: ${items.length}`);
    } catch (err) {
      report.push(`${feed.name}: FAILED (${err.message})`);
    }
  }

  // Merge with yesterday's file so one failing source doesn't empty the page.
  const cutoff = Date.now() - KEEP_DAYS * 864e5;
  const seen = new Set();
  const perSource = {};
  const items = [...fresh, ...previous]
    .map((it) => ({ ...it, source: canonicalSource(it.source) }))
    .filter((it) => it.date && new Date(it.date).getTime() >= cutoff && new Date(it.date).getTime() <= Date.now() + 864e5)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter((it) => {
      const key = normTitle(it.title);
      if (seen.has(key) || seen.has(it.link)) return false;
      seen.add(key); seen.add(it.link);
      perSource[it.source] = (perSource[it.source] || 0) + 1;
      return perSource[it.source] <= MAX_PER_SOURCE;
    })
    .slice(0, MAX_ITEMS);

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), items }, null, 2) + '\n');
  console.log(report.join('\n'));
  console.log(`Wrote ${items.length} items to data/news.json`);
  if (!fresh.length && !previous.length) process.exitCode = 1;
}

main();
