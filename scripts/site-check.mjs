// Daily health check of https://burkinabehouston.org (run by .github/workflows/site-check.yml).
// Writes a report (Markdown) to the file given as first argument and exits with 1 if a problem was found.
// Checks: pages and files online, HTTPS and its certificate, redirects, daily content freshness,
// membership relay, the automatic jobs, and every page in a real browser (script errors, blocked
// content, broken images, broken links).
import { writeFile } from 'node:fs/promises';
import tls from 'node:tls';
import { chromium } from 'playwright';

const SITE = 'https://burkinabehouston.org';
const RELAY = 'https://abh-adhesions.fsanou43.workers.dev';
const REPO = process.env.GITHUB_REPOSITORY || 'sibirifrank/Burkinabe-houston';
const PAGES = ['/', '/blog.html', '/organigramme.html', '/payer.html', '/confidentialite.html'];
const FILES = ['/css/style.css', '/js/site.js', '/js/news.js', '/sw.js', '/manifest.webmanifest', '/favicon.ico',
  '/icons/favicon-96.png', '/icons/icon-512.png', '/images/og-abh.png', '/robots.txt', '/sitemap.xml', '/.well-known/assetlinks.json', '/data/shorts.json'];

const results = []; // {group, name, status: ok|warn|fail, detail}
const add = (group, name, status, detail = '') => results.push({ group, name, status, detail });
const hours = (iso) => (Date.now() - new Date(iso).getTime()) / 36e5;
const ago = (h) => (h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`);

async function get(url, opts = {}) {
  for (let i = 0; i < 3; i++) {
    try {
      return await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'ABH-site-check/1.0' }, signal: AbortSignal.timeout(20000), ...opts });
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

// 1. Pages and files
for (const p of [...PAGES, ...FILES]) {
  try {
    const r = await get(SITE + p);
    add('Pages and files', p, r.status === 200 ? 'ok' : 'fail', r.status === 200 ? '' : `HTTP ${r.status}`);
  } catch (e) { add('Pages and files', p, 'fail', e.message); }
}

// 2. Redirects (http → https, www → main address)
for (const [from, to] of [['http://burkinabehouston.org/', SITE + '/'], ['https://www.burkinabehouston.org/', SITE + '/']]) {
  try {
    const r = await get(from);
    const loc = r.headers.get('location') || '';
    const ok = [301, 302, 308].includes(r.status) && loc.replace(/\/$/, '') === to.replace(/\/$/, '');
    add('Domain and HTTPS', `${from} redirects`, ok ? 'ok' : 'fail', ok ? '' : `HTTP ${r.status} → ${loc || 'nothing'}`);
  } catch (e) { add('Domain and HTTPS', `${from} redirects`, 'fail', e.message); }
}

// 3. HTTPS certificate
await new Promise((resolve) => {
  const s = tls.connect({ host: 'burkinabehouston.org', port: 443, servername: 'burkinabehouston.org', timeout: 15000 }, () => {
    const c = s.getPeerCertificate();
    const days = Math.floor((new Date(c.valid_to) - Date.now()) / 864e5);
    add('Domain and HTTPS', 'HTTPS certificate', days > 10 ? 'ok' : days > 0 ? 'warn' : 'fail', `expires in ${days} days (renewed automatically by GitHub)`);
    s.end(); resolve();
  });
  s.on('error', (e) => { add('Domain and HTTPS', 'HTTPS certificate', 'fail', e.message); resolve(); });
  s.on('timeout', () => { add('Domain and HTTPS', 'HTTPS certificate', 'fail', 'timeout'); s.destroy(); resolve(); });
});

// 4. Daily content freshness
const FRESH = [
  ['/data/news.json', 'Burkina news headlines', 36, 72, (d) => d.items?.length],
  ['/data/rtb.json', 'RTB TV news', 48, 96, (d) => d.items?.length],
  ['/data/presidence.json', 'Homepage slideshow photos', 72, 240, (d) => d.photos?.length],
  ['/data/music.json', 'Music player', 24 * 10, 24 * 30, (d) => d.items?.length], // only rewritten when a new song appears
];
for (const [path, label, warnH, failH, count] of FRESH) {
  try {
    const d = await (await get(SITE + path + '?check=' + Date.now(), { redirect: 'follow' })).json();
    const n = count(d) || 0, h = hours(d.updated);
    const status = !n ? 'fail' : h > failH ? 'fail' : h > warnH ? 'warn' : 'ok';
    add('Daily content', label, status, `${n} items, updated ${ago(h)}`);
  } catch (e) { add('Daily content', label, 'fail', e.message); }
}

// 5. Membership relay
try {
  const d = await (await get(RELAY, { redirect: 'follow' })).json();
  add('Membership', 'Relay ready', d.ready ? 'ok' : 'fail', d.ready ? '' : `missing: ${(d.missing || []).join(', ')}`);
  add('Membership', 'Welcome email', d.welcome_email === 'on' ? 'ok' : 'warn', `welcome_email: ${d.welcome_email}`);
} catch (e) { add('Membership', 'Relay ready', 'fail', e.message); }

// 5b. Culture Shorts (each must still exist and allow embedding)
try {
  const { topics } = await (await get(SITE + '/data/shorts.json', { redirect: 'follow' })).json();
  for (const [topic, list] of Object.entries(topics)) {
    const bad = [];
    for (const v of list) {
      try {
        const r = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/shorts/' + v.id)}`, { redirect: 'follow' });
        if (r.status !== 200) bad.push(`${v.id} (HTTP ${r.status})`);
      } catch (e) { bad.push(`${v.id} (${e.message})`); }
    }
    add('Culture Shorts', topic, bad.length ? 'warn' : 'ok', bad.length ? `not playable: ${bad.join(', ')} — replace in data/shorts.json` : `${list.length} Shorts`);
  }
} catch (e) { add('Culture Shorts', 'data/shorts.json', 'fail', e.message); }

// 6. Automatic jobs (last run of each workflow)
for (const [file, label, maxH] of [['daily-news.yml', 'Daily news, music & photos', 30], ['rtb-journal.yml', 'RTB TV news (hourly)', 12], ['build-guide.yml', 'Build guide', Infinity]]) {
  try {
    const headers = { accept: 'application/vnd.github+json', ...(process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {}) };
    const d = await (await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${file}/runs?per_page=1&status=completed`, { headers })).json();
    const r = d.workflow_runs?.[0];
    if (!r) { add('Automatic jobs', label, 'warn', 'no run yet'); continue; }
    const h = hours(r.updated_at);
    const late = h > maxH ? ` (late: GitHub delays scheduled jobs when busy)` : '';
    add('Automatic jobs', label, r.conclusion !== 'success' ? 'fail' : late ? 'warn' : 'ok', `last run ${ago(h)}: ${r.conclusion}${late}`);
  } catch (e) { add('Automatic jobs', label, 'warn', e.message); }
}

// 7. Every page in a real browser (phone size), in French and English
const browser = await chromium.launch();
const links = new Set();
for (const p of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('script error: ' + e.message));
  page.on('console', (m) => {
    const t = m.text();
    if (/Content Security Policy/i.test(t)) errors.push('blocked by security policy: ' + t.slice(0, 160));
    else if (m.type() === 'error' && !/youtube|ytimg|googlevideo|doubleclick|ERR_BLOCKED_BY_CLIENT/i.test(t)) errors.push('console: ' + t.slice(0, 160));
  });
  page.on('response', (r) => { if (r.url().startsWith(SITE) && r.status() >= 400) errors.push(`HTTP ${r.status()} for ${r.url().replace(SITE, '')}`); });
  try {
    await page.goto(SITE + p, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => ({
      broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc && !i.closest('[hidden]')).map((i) => i.currentSrc),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith(location.origin)),
    }));
    info.links.forEach((l) => links.add(l.split('#')[0].split('?')[0]));
    info.broken.forEach((s) => errors.push('broken image: ' + s.replace(SITE, '')));
    if (info.overflow) errors.push('page wider than a phone screen');
    await page.evaluate(() => window.setLang && window.setLang('en'));
    await page.waitForTimeout(500);
    await page.evaluate(() => window.setLang && window.setLang('fr'));
  } catch (e) { errors.push(e.message.split('\n')[0]); }
  add('Pages in a browser', p, errors.length ? 'fail' : 'ok', errors.slice(0, 5).join('; '));
  await ctx.close();
}
await browser.close();

// 8. Internal links found on the pages
const bad = [];
for (const l of links) {
  if (PAGES.some((p) => SITE + p === l) || /\/$/.test(l) && l === SITE + '/') continue;
  try { const r = await get(l, { method: 'HEAD', redirect: 'follow' }); if (r.status >= 400) bad.push(`${l.replace(SITE, '')} (HTTP ${r.status})`); }
  catch (e) { bad.push(`${l.replace(SITE, '')} (${e.message})`); }
}
add('Links', `${links.size} internal links`, bad.length ? 'fail' : 'ok', bad.join('; '));

// Report
const icon = { ok: '✅', warn: '⚠️', fail: '❌' };
const fails = results.filter((r) => r.status === 'fail'), warns = results.filter((r) => r.status === 'warn');
const when = new Date().toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'full', timeStyle: 'short' });
let md = `## ${fails.length ? '❌ Problems found' : warns.length ? '⚠️ Working, with warnings' : '✅ Everything works'} on burkinabehouston.org\n\n`;
md += `Checked ${when} (Houston time): ${results.length} checks, ${fails.length} problem(s), ${warns.length} warning(s).\n`;
let group = '';
for (const r of results) {
  if (r.group !== group) { group = r.group; md += `\n### ${group}\n\n| | Check | Details |\n|---|---|---|\n`; }
  md += `| ${icon[r.status]} | ${r.name} | ${r.detail.replace(/\|/g, '\\|')} |\n`;
}
await writeFile(process.argv[2] || 'site-check.md', md);
console.log(md);
process.exit(fails.length ? 1 : 0);
