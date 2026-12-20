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
//
// Welcome email (optional; skipped while RESEND_API_KEY is not set):
//   RESEND_API_KEY  (Secret) API key from resend.com, with burkinabehouston.org verified there
//   MAIL_FROM       (Text)   e.g. ABH <bienvenue@burkinabehouston.org>
//   MAIL_REPLY_TO   (Text, optional) the board's mailbox, where members' replies should go

const COLUMNS = ['date', 'prenom', 'nom', 'courriel', 'telephone', 'formule', 'ville', 'message', 'nouvelles', 'langue', 'statut'];
const TIERS = { student: 'Étudiant', individual: 'Individuel', family: 'Famille / Entreprise' };
const LIMITS = { first: 80, last: 80, email: 120, phone: 40, city: 120, msg: 1000 };

// ---------- Protection layer: rate limits and security headers on every response ----------
// JOIN_LIMITER / READ_LIMITER are Cloudflare rate-limit bindings declared in wrangler.jsonc
// (per visitor IP address). Cloudflare itself absorbs network-level DDoS before the Worker runs.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'cross-origin',
};
function harden(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const limiter = request.method === 'POST' ? env.JOIN_LIMITER : env.READ_LIMITER;
    if (limiter) {
      const { success } = await limiter.limit({ key: ip });
      if (!success) {
        console.log('Rate limited:', request.method);
        const origin = request.headers.get('Origin') || '';
        const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
        return harden(new Response(JSON.stringify({ ok: false, error: 'rate' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60', ...(allowed.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) },
        }));
      }
    }
    return harden(await handle(request, env, ctx));
  },
};

async function handle(request, env, ctx) {
  {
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
    // ?count: the number of members (households) for the homepage counter. Only a number, never names.
    if (request.method === 'GET' && new URL(request.url).searchParams.has('count')) {
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return reply(503, { ok: false });
      try {
        const members = await countMembers(env);
        return new Response(JSON.stringify({ members }), {
          status: 200,
          headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
        });
      } catch (e) {
        console.log('Count failed:', e.message);
        return reply(502, { ok: false });
      }
    }

    // Opening the relay's address in a browser shows a status check (no secrets, only what is missing).
    if (request.method === 'GET') {
      const missing = ['GITHUB_TOKEN', 'GITHUB_REPO', 'ALLOWED_ORIGINS'].filter((k) => !env[k]);
      const welcome_email = env.RESEND_API_KEY && env.MAIL_FROM ? 'on' : 'off (add RESEND_API_KEY and MAIL_FROM to turn it on)';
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
        welcome_email,
        note: missing.length ? 'Add the missing settings under Settings > Variables and secrets, then Deploy.' : 'OK. The website form can send applications here.',
      }, null, 2), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    if (new URL(request.url).pathname !== '/') return reply(404, { ok: false, error: 'path' });
    if (!okOrigin) return reply(403, { ok: false, error: 'origin' });
    // Only JSON from our own form: blocks cross-site "simple" form posts.
    if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return reply(415, { ok: false, error: 'type' });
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
      const isNew = await appendRow(env, row);
      console.log('Saved application from', row.prenom);
      // One welcome email per address: a repeat application is saved but not emailed again.
      if (isNew && env.RESEND_API_KEY && env.MAIL_FROM) {
        const job = sendWelcome(env, row).catch((e) => console.error('Welcome email failed:', e.message));
        ctx?.waitUntil ? ctx.waitUntil(job) : await job;
      }
      return reply(200, { ok: true });
    } catch (err) {
      console.error('GitHub write failed:', err.message);
      return reply(502, { ok: false, error: 'storage' });
    }
  }
}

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

// Members = distinct email addresses in members.csv. Kept in memory for 5 minutes to spare GitHub.
let countCache = { at: 0, n: 0 };
async function countMembers(env) {
  if (Date.now() - countCache.at < 300000) return countCache.n;
  const path = env.CSV_PATH || 'members.csv';
  const ref = env.GITHUB_BRANCH ? `?ref=${encodeURIComponent(env.GITHUB_BRANCH)}` : '';
  const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${encodeURIComponent(path)}${ref}`, {
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'abh-membership-worker' },
  });
  let n = 0;
  if (r.ok) {
    const rows = parseCsv(b64decode((await r.json()).content).replace(/^\uFEFF/, ''));
    const col = rows.length ? rows[0].map((h) => h.trim().toLowerCase()).indexOf('courriel') : -1;
    const seen = new Set();
    for (const row of rows.slice(1)) {
      const key = (col >= 0 ? row[col] : row.join(',')).trim().toLowerCase();
      if (key) seen.add(key);
    }
    n = seen.size;
  } else if (r.status !== 404) throw new Error(`read ${r.status}`);
  countCache = { at: Date.now(), n };
  return n;
}

// Small CSV reader (quoted cells, commas and line breaks inside quotes).
function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur); if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}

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
    let isNew = true;
    if (cur.ok) {
      const j = await cur.json();
      sha = j.sha;
      content = b64decode(j.content);
      if (content && !content.endsWith('\n')) content += '\n';
      isNew = !content.toLowerCase().includes(cell(row.courriel).toLowerCase());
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
    if (put.ok) { countCache.at = 0; return isNew; }
    if (put.status === 409 || put.status === 422) { await new Promise((r) => setTimeout(r, 300 * attempt)); continue; }
    throw new Error(`write ${put.status}`);
  }
  throw new Error('conflict');
}

// ---------- Welcome email (sent through resend.com) ----------
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TIERS_EN = { 'Étudiant': 'Student', 'Individuel': 'Individual', 'Famille': 'Family', 'Famille / Entreprise': 'Family / Business' };
const TIER_KEY = { 'Étudiant': 'student', 'Individuel': 'individual', 'Famille': 'family', 'Famille / Entreprise': 'family' };

function welcomeMessage(row) {
  const en = row.langue === 'en';
  const name = row.prenom;
  const tier = en ? TIERS_EN[row.formule] || row.formule : row.formule;
  const payUrl = `https://burkinabehouston.org/payer.html?tier=${TIER_KEY[row.formule] || ''}`;
  const subject = en ? `Welcome to the ABH, ${name}!` : `Bienvenue à l'ABH, ${name} !`;
  const paras = en ? [
    `Hello ${name},`,
    `Thank you for applying to join the Association des Burkinabè de Houston! We have received your membership application (${tier} membership).`,
    `You can pay your dues online now, by debit/credit card, Cash App or Zelle: PAYLINK`,
    `A member of the board will contact you soon to confirm your membership.`,
    `In the meantime, find our events, vlogs and daily news from Burkina Faso at burkinabehouston.org.`,
    `Barka, and welcome to the family!`,
    `The ABH board`,
  ] : [
    `Bonjour ${name},`,
    `Merci d'avoir demandé à rejoindre l'Association des Burkinabè de Houston ! Nous avons bien reçu votre demande d'adhésion (formule ${tier}).`,
    `Vous pouvez dès maintenant régler votre cotisation en ligne, par carte bancaire, Cash App ou Zelle : PAYLINK`,
    `Un membre du bureau vous contactera très bientôt pour confirmer votre adhésion.`,
    `En attendant, retrouvez nos événements, nos vlogs et l'actualité quotidienne du Burkina Faso sur burkinabehouston.org.`,
    `Barka, et bienvenue dans la famille !`,
    `Le bureau de l'ABH`,
  ];
  const foot = en
    ? 'You received this email because this address was used on the membership form at burkinabehouston.org. Not you? Simply reply to let us know.'
    : "Vous recevez ce courriel car cette adresse a été saisie dans le formulaire d'adhésion de burkinabehouston.org. Ce n'était pas vous ? Répondez simplement pour nous le signaler.";
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e9;font-family:Arial,Helvetica,sans-serif;color:#1f1a14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="height:6px;background:#d32f2f"></td></tr><tr><td style="height:6px;background:#009a44"></td></tr>
<tr><td style="padding:28px 28px 8px;font-size:22px;font-weight:bold;color:#009a44">★ ${esc(subject)}</td></tr>
<tr><td style="padding:0 28px 24px;font-size:16px;line-height:1.55">
${paras.map((p, i) => `<p style="margin:0 0 14px${i === paras.length - 1 ? ';font-weight:bold' : ''}">${esc(p).replace('PAYLINK', `<br><a href="${payUrl}" style="display:inline-block;margin-top:10px;background:#009a44;color:#fff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:999px">${en ? 'Pay my dues' : 'Régler ma cotisation'} →</a>`).replace(/burkinabehouston\.org(?![\/"])/, '<a href="https://burkinabehouston.org" style="color:#d32f2f">burkinabehouston.org</a>')}</p>`).join('\n')}
</td></tr>
<tr><td style="padding:14px 28px;background:#fcd116;font-size:14px;font-weight:bold;text-align:center">« La Patrie ou la Mort, nous vaincrons »</td></tr>
<tr><td style="padding:16px 28px;font-size:12px;color:#6b6257">${esc(foot)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = paras.join('\n\n').replace('PAYLINK', payUrl) + '\n\nhttps://burkinabehouston.org\n\n--\n' + foot;
  return { subject, html, text };
}

async function sendWelcome(env, row) {
  const { subject, html, text } = welcomeMessage(row);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM, to: [row.courriel], subject, html, text,
      ...(env.MAIL_REPLY_TO ? { reply_to: env.MAIL_REPLY_TO } : {}),
    }),
  });
  if (!res.ok) throw new Error(`resend ${res.status} ${(await res.text()).slice(0, 200)}`);
  console.log('Welcome email sent to', row.prenom);
}
