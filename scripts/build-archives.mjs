#!/usr/bin/env node
// Lists the documents and photos the association publishes, for Blog & Vlog → Archives.
// Scans communiques/ and archives/ (documents/, photos/) and updates data/archives.json:
// new files are added (date and title taken from the file name), removed files are dropped,
// and titles already corrected by hand are kept. Runs from .github/workflows/archives.yml.
//   node scripts/build-archives.mjs

import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { dirname, resolve, extname, basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'data/archives.json');
const DIRS = ['communiques', 'archives/documents', 'archives/photos'];
const PHOTO = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const DOC = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.odt']);

async function files(dir) {
  const out = [];
  let entries = [];
  try { entries = await readdir(resolve(ROOT, dir), { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const rel = join(dir, e.name).split('\\').join('/');
    if (e.name.startsWith('.') || e.name === 'README.md') continue;
    if (e.isDirectory()) out.push(...await files(rel));
    else out.push(rel);
  }
  return out;
}

function guess(rel) {
  const name = basename(rel, extname(rel));
  const m = name.match(/(\d{4})-(\d{2})-(\d{2})/);
  const date = m ? `${m[1]}-${m[2]}-${m[3]}` : '';
  let t = name.replace(/(\d{4})-(\d{2})-(\d{2})/, ' ').replace(/^ABH[-_ ]*/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  t = t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Document';
  return { date, title: t };
}

async function main() {
  let prev = { items: [] };
  try { prev = JSON.parse(await readFile(OUT, 'utf-8')); } catch {}
  const known = new Map((prev.items || []).map((i) => [i.file, i]));
  const items = [];
  for (const dir of DIRS) {
    for (const rel of await files(dir)) {
      const ext = extname(rel).toLowerCase();
      const type = PHOTO.has(ext) ? 'photo' : DOC.has(ext) ? 'document' : null;
      if (!type) continue;
      const size = (await stat(resolve(ROOT, rel))).size;
      const old = known.get(rel);
      if (old) { items.push({ ...old, type, size }); continue; }
      const g = guess(rel);
      items.push({ file: rel, type, title: g.title, date: g.date || new Date().toISOString().slice(0, 10), size });
    }
  }
  items.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.file.localeCompare(b.file));
  const data = { _help: prev._help || 'Built by scripts/build-archives.mjs from communiques/ and archives/. You may correct title, title_en and date; other fields are filled automatically.', items };
  const text = JSON.stringify(data, null, 2) + '\n';
  let before = ''; try { before = await readFile(OUT, 'utf-8'); } catch {}
  if (text !== before) { await writeFile(OUT, text); console.log(`data/archives.json: ${items.length} items`); }
  else console.log('No change.');
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
