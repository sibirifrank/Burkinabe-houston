#!/usr/bin/env node
// Daily videos by topic for the blog (Blog & Vlog → Vlogs). Topics and channels: data/vlog-topics.json.
// Uses only YouTube's public interfaces (channel RSS feeds and oEmbed). Videos are played on the site with
// YouTube's official player and credited to their channel; only videos whose owner allows embedding are kept,
// and Shorts are skipped. Every video found is remembered in data/vlogs.json ("pool"), and each day a new
// selection is made from it, so the page changes daily even when a channel posts nothing new.
// Runs daily from .github/workflows/daily-news.yml.   node scripts/fetch-vlogs.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONF = resolve(ROOT, 'data/vlog-topics.json');
const OUT = resolve(ROOT, 'data/vlogs.json');
const POOL_MAX = 80;           // videos remembered per topic
const NEW_DAYS = 10;           // a video this recent is always shown first
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; community-vlog-bot/1.0)' };
const SKIP = /#shorts|\blive\b|en direct|teaser|bande[- ]annonce|trailer|\bpodcast\b.*\bint[ée]gral/i;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ID = /^[\w-]{11}$/;

async function get(url, tries = 6) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r;
      if (r.status === 401 || r.status === 403 || r.status === 404) return r;
    } catch {}
    await sleep(1500 * i); // YouTube's feeds often answer 503 at first
  }
  return null;
}

async function feed(channelId) {
  const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
  if (!r?.ok) return [];
  const xml = await r.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
    title: decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').trim(),
    channel: decode((e.match(/<author>\s*<name>([\s\S]*?)<\/name>/) || [])[1] || '').trim(),
    published: (e.match(/<published>([^<]+)<\/published>/) || [])[1] || '',
    short: /youtube\.com\/shorts\//.test((e.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || ''),
  })).filter((v) => v.id && !v.short);
}

// oEmbed answers 401/403 when the owner blocked playback on other sites; it also gives title and channel.
async function oembed(id) {
  const r = await get(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, 3);
  if (!r) return { ok: null };
  if (!r.ok) return { ok: false };
  const d = await r.json();
  return { ok: d.height <= d.width, title: d.title, channel: d.author_name }; // vertical = Short
}

const dayNumber = Math.floor(Date.now() / 864e5);

async function main() {
  const conf = JSON.parse(await readFile(CONF, 'utf-8'));
  let prev = {};
  try { prev = JSON.parse(await readFile(OUT, 'utf-8')); } catch {}
  const per = conf.per_topic || 3;
  const out = { updated: new Date().toISOString(), topics: [], pool: {} };

  for (const t of conf.topics) {
    const inc = t.include ? new RegExp(t.include, 'i') : null;
    const exc = t.exclude ? new RegExp(t.exclude, 'i') : null;
    const known = new Map((prev.pool?.[t.key] || []).map((v) => [v.id, v]));
    const found = [];
    for (const ch of t.channels || []) {
      const vids = await feed(ch.id);
      console.log(`${t.key}: ${ch.name}: ${vids.length} videos in feed`);
      for (const v of vids) {
        if (SKIP.test(v.title) || (inc && !inc.test(v.title)) || (exc && exc.test(v.title))) continue;
        found.push({ ...v, channel: v.channel || ch.name });
      }
    }
    for (const id of (t.seeds || []).filter((s) => ID.test(s))) if (!found.some((v) => v.id === id)) found.push({ id, seed: true });

    for (const v of found) {
      if (known.has(v.id)) { if (v.published) known.get(v.id).published = v.published; continue; }
      const o = await oembed(v.id);
      if (o.ok === false) continue;            // embedding refused, or a Short
      if (o.ok === null && v.seed) continue;   // couldn't check a seed: try again tomorrow
      known.set(v.id, { id: v.id, title: v.title || o.title || '', channel: v.channel || o.channel || '', published: v.published || '' });
    }
    const all = [...known.values()];
    const pool = all.filter((v) => v.title).sort((a, b) => (b.published || '').localeCompare(a.published || '')).slice(0, POOL_MAX);
    out.pool[t.key] = pool;

    // Today's selection: the newest video if it is recent, then a daily rotation through the pool.
    const picks = [];
    const fresh = pool.find((v) => v.published && (Date.now() - new Date(v.published)) / 864e5 <= NEW_DAYS);
    if (fresh) picks.push({ ...fresh, isNew: true });
    if (pool.length) {
      const start = (dayNumber * per) % pool.length;
      for (let k = 0; k < pool.length && picks.length < Math.min(per, pool.length); k++) {
        const v = pool[(start + k) % pool.length];
        if (!picks.some((p) => p.id === v.id)) picks.push(v);
      }
    }
    out.topics.push({ key: t.key, fr: t.fr, en: t.en, icon: t.icon || '', picks });
    console.log(`${t.key}: ${pool.length} in pool, today: ${picks.map((p) => p.id).join(', ')}`);
  }

  if (!out.topics.some((t) => t.picks.length)) { console.log('No videos found; keeping the previous file.'); return; }
  await writeFile(OUT, JSON.stringify(out, null, 2) + '\n');
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
