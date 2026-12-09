// ABH membership relay — Cloudflare Worker (free plan is plenty).
//
// The website's membership form POSTs here. The Worker checks the application,
// filters obvious spam, and appends one row to members.csv in a PRIVATE GitHub
// repository, using a GitHub token stored as a Cloudflare secret (never in the website).
//
// Settings (Cloudflare dashboard → Worker → Settings → Variables and secrets):
//   GITHUB_TOKEN    (Secret) fine-grained token: only the private repo, "Contents: Read and write"
//   GITHUB_REPO     (Text)   e.g. sibirifrank/abh-membres
//   ALLOWED_ORIGINS (Text)   e.g. https://burkinabehouston.org,https://www.burkinabehouston.org
//   CSV_PATH        (Text, optional) default: members.csv
//   GITHUB_BRANCH   (Text, optional) default: the repository's default branch

const COLUMNS = ['date', 'prenom', 'nom', 'courriel', 'telephone', 'formule', 'ville', 'message', 'nouvelles', 'langue', 'statut'];
const TIERS = { student: 'Étudiant', individual: 'Individuel', family: 'Famille' };
const LIMITS = { first: 80, last: 80, email: 120, phone: 40, city: 120, msg: 1000 };

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': okOrigin ? origin : allowed[0] || '',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    // Opening the relay's address in a browser shows a status check (no secrets, only what is missing).
    if (request.method === 'GET') {
      const missing = ['GITHUB_TOKEN', 'GITHUB_REPO', 'ALLOWED_ORIGINS'].filter((k) => !env[k]);
      // ?check=1 also reads members.csv, to confirm where applications are being saved.
      let file;
      if (!missing.length && new URL(request.url).searchParams.has('check')) {
        try {
          const path = env.CSV_PATH || 'members.csv';
          const ref = env.GITHUB_BRANCH ? `?ref=${encodeURIComponent(env.GITHUB_BRANCH)}` : '';
          const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${encodeURIComponent(path)}${ref}`, {
            headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'abh-membership-worker' },
          });
          if (r.ok) {
            const j = await r.json();
            const rows = b64decode(j.content).split('\n').filter((l) => l.trim()).length - 1;
            file = { found: true, open_it_here: j.html_url, applications: rows };
          } else file = { found: false, github_status: r.status };
        } catch (e) { file = { found: false, error: e.message }; }
      }
      return new Response(JSON.stringify({
        service: 'ABH adhesions relay',
        ...(file ? { members_csv: file } : {}),
        ready: missing.length === 0,
        missing,
        repo: env.GITHUB_REPO || null,
        note: missing.length ? 'Add the missing settings under Settings > Variables and secrets, then Deploy.' : 'OK. The website form can send applications here.',
      }, null, 2), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    if (!okOrigin) return reply(403, { ok: false, error: 'origin' });
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return reply(500, { ok: false, error: 'config' });

    let data;
    try {
      const raw = await request.text();
      if (raw.length > 8000) return reply(413, { ok: false, error: 'size' });
      data = JSON.parse(raw);
    } catch { return reply(400, { ok: false, error: 'json' }); }

    // Spam traps: a hidden field humans never fill, and forms sent too fast to be typed.
    if (data.website) { console.log('Ignored as spam: hidden field filled'); return reply(200, { ok: true }); }
    if (typeof data.t === 'number' && data.t < 3000) { console.log('Ignored as spam: sent in', data.t, 'ms'); return reply(200, { ok: true }); }

    const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
    const row = {
      date: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
      prenom: clean(data.first, LIMITS.first),
      nom: clean(data.last, LIMITS.last),
      courriel: clean(data.email, LIMITS.email).toLowerCase(),
      telephone: clean(data.phone, LIMITS.phone),
      formule: TIERS[data.tier] || '',
      ville: clean(data.city, LIMITS.city),
      message: clean(data.msg, LIMITS.msg),
      nouvelles: data.news ? 'oui' : 'non',
      langue: data.lang === 'en' ? 'en' : 'fr',
      statut: 'nouveau',
    };
    if (!row.prenom || !row.nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.courriel) || !row.formule) {
      console.log('Refused: missing or invalid fields');
      return reply(422, { ok: false, error: 'fields' });
    }

    try {
      await appendRow(env, row);
      console.log('Saved application from', row.prenom);
      return reply(200, { ok: true });
    } catch (err) {
      console.error('GitHub write failed:', err.message);
      return reply(502, { ok: false, error: 'storage' });
    }
  },
};

// CSV cell: quote it, and neutralise spreadsheet formulas (=, +, -, @) so opening
// the file in Excel can never run something a visitor typed.
function cell(v) {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

const b64encode = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));

async function appendRow(env, row) {
  const path = env.CSV_PATH || 'members.csv';
  const api = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${encodeURIComponent(path)}`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'abh-membership-worker',
  };
  const line = COLUMNS.map((c) => cell(row[c])).join(',') + '\n';

  // Two people may join at the same moment: on a conflict, re-read the file and retry.
  for (let attempt = 1; attempt <= 4; attempt++) {
    const ref = env.GITHUB_BRANCH ? `?ref=${encodeURIComponent(env.GITHUB_BRANCH)}` : '';
    const cur = await fetch(api + ref, { headers });
    let content = '\uFEFF' + COLUMNS.join(',') + '\n'; // BOM so Excel shows accents correctly
    let sha;
    if (cur.ok) {
      const j = await cur.json();
      sha = j.sha;
      content = b64decode(j.content);
      if (content && !content.endsWith('\n')) content += '\n';
    } else if (cur.status !== 404) {
      throw new Error(`read ${cur.status}`);
    }
    const put = await fetch(api, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Nouvelle adhésion : ${row.prenom} ${row.nom.charAt(0)}.`,
        content: b64encode(content + line),
        ...(sha ? { sha } : {}),
        ...(env.GITHUB_BRANCH ? { branch: env.GITHUB_BRANCH } : {}),
      }),
    });
    if (put.ok) return;
    if (put.status === 409 || put.status === 422) { await new Promise((r) => setTimeout(r, 300 * attempt)); continue; }
    throw new Error(`write ${put.status}`);
  }
  throw new Error('conflict');
}
