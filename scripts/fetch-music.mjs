#!/usr/bin/env node
// Collects the newest music videos of Burkinabè artists from their official YouTube
// channels (public RSS feeds, no API key) and writes data/music.json.
// Runs daily from .github/workflows/daily-news.yml. Artists: data/music-artists.json.
//
//   node scripts/fetch-music.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ARTISTS = resolve(ROOT, 'data/music-artists.json');
const OUT = resolve(ROOT, 'data/music.json');

const MAX_AGE_DAYS = 365;  // "new" music: released within the last year
const PER_ARTIST = 4;      // newest songs kept per artist
const MAX_ITEMS = 40;

// A title looks like a song if it has music words, or the usual "Artist - Title" shape.
const MUSIC = /clip|officiel|official|audio|visuali[sz]er|lyric|paroles|feat\.?|ft\.|remix|\blive\b|acoustique|acoustic|[-–—]\s*\S/i;
// Posts that are about a song rather than the song itself.
const NOT_MUSIC = /teaser|extrait|bient[oô]t|rendez-vous|making[- ]of|behind the scenes|interview|annonce|coming soon|#shorts/i;

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; community-music-bot/1.0)' };
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const tag = (xml, name) => (xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || [])[1]?.trim() || '';

async function isShort(id) {
  // youtube.com/shorts/<id> answers 200 for a Short and redirects (303) for a normal video.
  try {
    const r = await fetch(`https://www.youtube.com/shorts/${id}`, { method: 'HEAD', redirect: 'manual', headers: UA, signal: AbortSignal.timeout(15000) });
    return r.status === 200;
  } catch { return false; }
}

async function embeddable(id) {
  // oEmbed refuses (401/403) videos whose owner blocked playback on other websites.
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { headers: UA, signal: AbortSignal.timeout(15000) });
    return r.ok;
  } catch { return true; }
}

async function artistVideos({ name, channel }) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel}`, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
  const picked = [];
  const seenTitles = new Set();
  for (const entry of xml.match(/<entry>[\s\S]*?<\/entry>/g) || []) {
    if (picked.length >= PER_ARTIST) break;
    const id = tag(entry, 'yt:videoId');
    const title = decode(tag(entry, 'title'));
    const date = tag(entry, 'published');
    if (!/^[\w-]{11}$/.test(id) || new Date(date) < cutoff) continue;
    if (!MUSIC.test(title) || NOT_MUSIC.test(title)) continue;
    const key = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seenTitles.has(key)) continue; // e.g. part 1 / part 2 uploads with the same title
    if (await isShort(id) || !(await embeddable(id))) continue;
    seenTitles.add(key);
    picked.push({ id, title, artist: name, channel, date });
  }
  return picked;
}

async function main() {
  const { artists } = JSON.parse(await readFile(ARTISTS, 'utf-8'));
  let previous = [];
  try { previous = JSON.parse(await readFile(OUT, 'utf-8')).items || []; } catch {}

  const items = [], report = [];
  for (const a of artists) {
    try {
      const v = await artistVideos(a);
      items.push(...v);
      report.push(`${a.name}: ${v.length}`);
    } catch (err) {
      // Keep yesterday's songs for an artist whose feed failed today.
      const old = previous.filter((p) => p.channel === a.channel);
      items.push(...old);
      report.push(`${a.name}: FAILED (${err.message}), kept ${old.length}`);
    }
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  const out = items.slice(0, MAX_ITEMS);
  if (!out.length && previous.length) { console.log(report.join('\n')); console.log('Nothing fetched; keeping previous file.'); return; }
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), items: out }, null, 2) + '\n');
  console.log(report.join('\n'));
  console.log(`Wrote ${out.length} songs to data/music.json`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
