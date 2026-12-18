#!/usr/bin/env node
// Copies the newest photos from the association's Facebook page into the website,
// for the slideshow on the homepage. Runs daily from .github/workflows/daily-news.yml.
//
// Needs two GitHub Actions secrets (Settings → Secrets and variables → Actions):
//   FB_PAGE_ID     the page's numeric ID
//   FB_PAGE_TOKEN  a Page access token with pages_read_engagement (see README, "Photos Facebook")
// Without them it does nothing, and the slideshow keeps the photos it already has.
//
// Facebook's image addresses expire after a few days, so the photos are downloaded
// into images/facebook/ and listed in data/facebook.json, newest first.

import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'data/facebook.json');
const DIR = resolve(ROOT, 'images/facebook');
const MAX_PHOTOS = 30;
const API = 'https://graph.facebook.com/v21.0';

// Clean values pasted with quotes, spaces, line breaks or a leading "access_token": label.
const clean = (v) => (v || '').replace(/^\s*"?(access_token|id)"?\s*:\s*/i, '').replace(/["',\s]/g, '');
let PAGE = clean(process.env.FB_PAGE_ID), TOKEN = clean(process.env.FB_PAGE_TOKEN);
// The two secrets swapped (number in FB_PAGE_TOKEN, long token in FB_PAGE_ID): put them back.
if (/^\d+$/.test(TOKEN) && PAGE.length > 50) [PAGE, TOKEN] = [TOKEN, PAGE];
// Shape only (never the value), to explain a refusal: length and first 3 characters.
const SHAPE = `id: ${/^\d+$/.test(PAGE) ? 'number' : PAGE ? `text of ${PAGE.length} characters` : 'empty'}; token: ${TOKEN.length} characters${/^EAA/.test(TOKEN) ? ', starts like a Facebook token' : ', does not start like a Facebook token (EAA…)'}`;

async function graph(path, params) {
  const url = new URL(`${API}/${path}`);
  Object.entries({ ...params, access_token: TOKEN }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Graph API ${res.status}: ${body.error?.message || 'error'}`);
  return body;
}

// All photos of a post: albums of several pictures come as subattachments.
function photosOf(post) {
  const out = [];
  for (const att of post.attachments?.data || []) {
    const subs = att.subattachments?.data?.length ? att.subattachments.data : [att];
    for (const s of subs) if (s.type !== 'video_inline' && s.media?.image?.src) out.push(s.media.image.src);
  }
  if (!out.length && post.full_picture) out.push(post.full_picture);
  return out;
}

// The result of each run is saved in data/facebook.json ("status", "checked") so it can be read
// without the job logs. It never contains the token.
let previous = { photos: [] };
async function saveStatus(status, extra = {}) {
  const data = { updated: previous.updated || null, photos: previous.photos || [], ...extra, status, checked: new Date().toISOString() };
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`Facebook: ${status}`);
}

async function main() {
  try { previous = JSON.parse(await readFile(OUT, 'utf-8')); } catch {}
  if (!PAGE || !TOKEN) return saveStatus('not configured (FB_PAGE_ID / FB_PAGE_TOKEN secrets missing)');
  // FB_PAGE_ID should be the page's number; if it is a name or a link instead, ask Facebook which page
  // the token belongs to (a Page token answers "me" with the page itself).
  let pageId = PAGE.trim(), pageName = '';
  if (!/^\d+$/.test(pageId)) {
    const me = await graph('me', { fields: 'id,name' });
    pageId = me.id; pageName = me.name || '';
  }
  const known = new Map((previous.photos || []).map((p) => [p.id, p]));

  const posts = (await graph(`${pageId}/posts`, {
    fields: 'id,created_time,message,permalink_url,full_picture,attachments{type,media,subattachments.limit(20){type,media}}',
    limit: '40',
  })).data || [];

  const photos = [];
  for (const post of posts) {
    const caption = (post.message || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    photosOf(post).forEach((src, i) => photos.push({ id: `${post.id}_${i}`, src, date: post.created_time, link: post.permalink_url, caption }));
  }
  photos.sort((a, b) => new Date(b.date) - new Date(a.date));

  await mkdir(DIR, { recursive: true });
  const kept = [];
  for (const p of photos) {
    if (kept.length >= MAX_PHOTOS) break;
    const file = `images/facebook/${p.id.replace(/[^\w-]/g, '_')}.jpg`;
    const old = known.get(p.id);
    if (!old) {
      try {
        const res = await fetch(p.src, { signal: AbortSignal.timeout(30000) });
        if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) continue;
        await writeFile(resolve(ROOT, file), new Uint8Array(await res.arrayBuffer()));
      } catch { continue; }
    }
    kept.push({ id: p.id, src: file, date: p.date, link: /^https:\/\/(www\.)?facebook\.com\//.test(p.link || '') ? p.link : '', caption: p.caption });
  }
  const from = pageName ? ` (page: ${pageName})` : '';
  if (!kept.length) return saveStatus(`ok${from}, but no photos found in the ${posts.length} latest posts`);

  // Remove downloaded photos that dropped out of the newest MAX_PHOTOS.
  const keep = new Set(kept.map((p) => p.src.split('/').pop()));
  for (const f of await readdir(DIR)) if (!f.startsWith('.') && !keep.has(f)) await unlink(resolve(DIR, f));

  await saveStatus(`ok${from}, ${kept.length} photos`, { updated: new Date().toISOString(), photos: kept });
}

main().catch(async (e) => {
  const msg = String(e.message || e).replaceAll(TOKEN || '\u0000', '***').slice(0, 200);
  await saveStatus(`error: ${msg} [${SHAPE}]`).catch(() => {});
  process.exitCode = 1;
});
