#!/usr/bin/env node
// Collects RTB's daily TV news bulletins (JT de 13H, 19H, 20H) from the official YouTube
// channel of the Radiodiffusion Télévision du Burkina, and writes data/rtb.json.
// Only YouTube's public interfaces are used (channel RSS feed + oEmbed), and the videos
// are played on the site with YouTube's official embedded player, so RTB keeps its
// views and rights. Runs every hour from .github/workflows/rtb-journal.yml, because the
// channel posts many videos a day and its feed only lists the latest 15.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'data/rtb.json');
const CHANNEL = 'UCZl9utbYlPMssMhgrGUqXZA'; // youtube.com/@rtburkina
const KEEP = 90;                              // editions kept (about a month), searchable on the site
const JT = /\bJT\s*(?:de\s*)?(13|19|20)\s*h/i;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; community-news-bot/1.0)' };
const MONTHS = { janvier: 0, fevrier: 1, mars: 2, avril: 3, mai: 4, juin: 5, juillet: 6, aout: 7, septembre: 8, octobre: 9, novembre: 10, decembre: 11 };
// Broadcast time from the title, e.g. "JT de 20H du 08 décembre 2026" → 2026-12-08T20:00Z
// (Ouagadougou is on UTC). Falls back to the upload time.
function aired(title, edition, uploaded) {
  const t = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const m = t.match(/(\d{1,2})(?:er)?\s+([a-z]+)\s+(\d{4})/);
  if (m && m[2] in MONTHS) return new Date(Date.UTC(+m[3], MONTHS[m[2]], +m[1], parseInt(edition, 10))).toISOString();
  return uploaded;
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const tag = (xml, n) => (xml.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`)) || [])[1]?.trim() || '';

async function embeddable(id) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { headers: UA, signal: AbortSignal.timeout(15000) });
    return r.ok;
  } catch { return false; }
}

async function main() {
  let previous = { items: [] };
  try { previous = JSON.parse(await readFile(OUT, 'utf-8')); } catch {}

  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`feed HTTP ${res.status}`);
  const xml = await res.text();

  const fresh = [];
  for (const e of xml.match(/<entry>[\s\S]*?<\/entry>/g) || []) {
    const title = decode(tag(e, 'title'));
    const m = title.match(JT);
    const id = tag(e, 'yt:videoId');
    const link = (e.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || '';
    if (!m || !/^[\w-]{11}$/.test(id) || link.includes('/shorts/')) continue;
    if (previous.items?.some((p) => p.id === id)) continue;
    if (!(await embeddable(id))) continue;
    const uploaded = new Date(tag(e, 'published')).toISOString();
    fresh.push({ id, title: title.replace(/\s+/g, ' ').trim(), edition: `${m[1]}H`, aired: aired(title, m[1], uploaded), date: uploaded });
  }

  // Same bulletin uploaded twice (RTB sometimes re-posts a corrected copy): keep the latest upload.
  const key = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/^rtb\s*/, '').trim();
  const byTitle = new Map();
  for (const it of [...fresh, ...(previous.items || [])]) {
    const k = key(it.title), old = byTitle.get(k);
    if (!old || new Date(it.date) > new Date(old.date)) byTitle.set(k, it);
  }
  const items = [...byTitle.values()].sort((a, b) => new Date(b.aired || b.date) - new Date(a.aired || a.date)).slice(0, KEEP);

  if (JSON.stringify(items) === JSON.stringify(previous.items || [])) { console.log('No new RTB bulletin.'); return; }
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), channel: `https://www.youtube.com/channel/${CHANNEL}`, items }, null, 2) + '\n');
  console.log(`New bulletins: ${fresh.map((f) => f.title).join(' | ') || 'none'}; ${items.length} listed.`);
}

main().catch((e) => { console.error(`RTB: ${e.message}`); process.exitCode = 1; });
