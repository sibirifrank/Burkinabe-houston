// Security: refuse to be shown inside another site's frame (clickjacking / look-alike pages).
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location.replace(window.location.href); } catch (e) { /* blocked: page stays hidden */ }
}

// Shared site behavior: language switch, mobile menu, scroll reveal, counters.
// Each page defines window.I18N_EN (English strings) before loading this file.
const EN = window.I18N_EN || {};
let lang = 'fr';
// Re-scans the page each time so content added later (news, posts) is translated too.
function translate(root = document){
  root.querySelectorAll('[data-i18n]').forEach(n => {
    if(n.dataset.fr === undefined) n.dataset.fr = n.textContent;
    n.textContent = lang === 'en' ? (EN[n.dataset.i18n] ?? n.dataset.fr) : n.dataset.fr;
  });
  root.querySelectorAll('[data-i18n-ph]').forEach(n => {
    if(n.dataset.phFr === undefined) n.dataset.phFr = n.placeholder;
    n.placeholder = lang === 'en' ? (EN[n.dataset.i18nPh] ?? n.dataset.phFr) : n.dataset.phFr;
  });
}
function setLang(l){
  lang = l;
  document.documentElement.lang = l;
  translate();
  document.querySelectorAll('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === l));
  try{ localStorage.setItem('abh-lang', l); }catch(e){}
  document.dispatchEvent(new CustomEvent('langchange', {detail: l}));
}
document.querySelectorAll('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.lang));
try{ const saved = localStorage.getItem('abh-lang'); if(saved) lang = saved; }catch(e){}
setLang(lang);

const yrEl = document.getElementById('yr');
if(yrEl) yrEl.textContent = new Date().getFullYear();

// Reveal on scroll + counters
const io = new IntersectionObserver(es => es.forEach(e => {
  if(!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
}), {threshold:0, rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const co = new IntersectionObserver(es => es.forEach(e => {
  if(!e.isIntersecting) return;
  const el = e.target, end = +el.dataset.count; let t0;
  const step = ts => { t0 ??= ts; const p = Math.min((ts - t0)/1200, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 && !('exact' in el.dataset) ? '+' : '');
    if(p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); co.unobserve(el);
}), {threshold:.5});
document.querySelectorAll('[data-count]').forEach(el => co.observe(el));


// ---------- Header navigation ----------
(() => {
  const header = document.querySelector('.site-header');
  const panel = document.getElementById('navlist');
  const burger = document.querySelector('.menu-btn');
  if (!header || !panel) return;
  const mobile = matchMedia('(max-width: 1100px)');

  function setMenu(open) {
    panel.classList.toggle('open', open);
    burger?.setAttribute('aria-expanded', open);
    document.documentElement.classList.toggle('menu-open', open && mobile.matches);
  }
  function closeDropdowns() {
    document.querySelectorAll('.dropdown.open').forEach(d => {
      d.classList.remove('open'); d.querySelector('.dd-toggle')?.setAttribute('aria-expanded', 'false');
    });
  }
  burger?.addEventListener('click', e => { e.stopPropagation(); setMenu(!panel.classList.contains('open')); });
  panel.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { setMenu(false); closeDropdowns(); }));

  // Contact drop-down: hover on desktop; the arrow button opens it on touch screens and keyboards.
  document.querySelectorAll('.dd-toggle').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const dd = btn.closest('.dropdown');
    const open = !dd.classList.contains('open');
    closeDropdowns();
    dd.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
  }));

  document.addEventListener('click', e => {
    if (!e.target.closest('.dropdown')) closeDropdowns();
    if (panel.classList.contains('open') && !header.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.dropdown.open')) { closeDropdowns(); return; }
    if (panel.classList.contains('open')) { setMenu(false); burger?.focus(); }
  });
  mobile.addEventListener?.('change', () => { setMenu(false); closeDropdowns(); });

  // Soft shadow once the page is scrolled.
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  // Homepage: highlight the tab of the section currently on screen.
  const spyLinks = [...document.querySelectorAll('.tabs-nav a[data-spy]')].filter(a => a.getAttribute('href').startsWith('#'));
  const sections = spyLinks.map(a => document.getElementById(a.dataset.spy)).filter(Boolean);
  if (sections.length) {
    const visible = new Set();
    const mark = () => {
      const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const current = atBottom ? sections[sections.length - 1] : sections.filter(s => visible.has(s)).pop();
      spyLinks.forEach(a => {
        const on = current && a.dataset.spy === current.id;
        a.classList.toggle('current', !!on);
        on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
      });
    };
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => en.isIntersecting ? visible.add(en.target) : visible.delete(en.target));
      mark();
    }, {rootMargin: '-40% 0px -55% 0px'});
    sections.forEach(s => spy.observe(s));
    addEventListener('scroll', mark, {passive: true});
  }
})();

// ---------- App mode (Android & iOS) ----------
// Offline support: register the service worker (needs https, which GitHub Pages provides).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// "Install the app" banner. Android/Chrome: real install button. iPhone/iPad Safari: how-to tip.
(() => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return;
  const KEY = 'abh-install-dismissed';
  try { if (Date.now() - (+localStorage.getItem(KEY) || 0) < 30 * 864e5) return; } catch (e) {}

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOSSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV/.test(ua);
  let deferred = null, banner = null;

  const shareIcon = '<svg class="ios-share" width="16" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 13V1M4 5l4-4 4 4M3 8H1.5v10.5h13V8H13"/></svg>';
  const text = () => lang === 'en'
    ? { t: 'Install the ABH app', a: 'Quick access to news and events, even offline.', i: `Tap ${shareIcon} Share, then “Add to Home Screen”.`, go: 'Install', no: 'Close' }
    : { t: "Installez l'app ABH", a: 'Actualités et événements à portée de main, même hors ligne.', i: `Touchez ${shareIcon} Partager, puis « Sur l'écran d'accueil ».`, go: 'Installer', no: 'Fermer' };

  function close(remember) {
    banner?.remove(); banner = null;
    if (remember) try { localStorage.setItem(KEY, Date.now()); } catch (e) {}
  }
  function show(mode) {
    if (banner) banner.remove();
    const tx = text();
    banner = document.createElement('div');
    banner.className = 'install'; banner.setAttribute('role', 'dialog'); banner.setAttribute('aria-label', tx.t);
    banner.innerHTML = `<img src="icons/icon-192.png" alt=""><p><b>${tx.t}</b>${mode === 'ios' ? tx.i : tx.a}</p>` +
      (mode === 'android' ? `<button class="go" type="button">${tx.go}</button>` : '') +
      `<button class="no" type="button" aria-label="${tx.no}">×</button>`;
    banner.querySelector('.no').onclick = () => close(true);
    const go = banner.querySelector('.go');
    if (go) go.onclick = async () => {
      if (!deferred) return close(false);
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null; close(outcome !== 'accepted');
    };
    document.body.append(banner);
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferred = e;
    setTimeout(() => show('android'), 4000);
  });
  window.addEventListener('appinstalled', () => close(true));
  if (isIOSSafari) setTimeout(() => show('ios'), 6000);
  document.addEventListener('langchange', () => { if (banner) show(deferred ? 'android' : 'ios'); });
})();

/* ---------- Falling snow, only between SNOW_FROM and SNOW_TO (Houston time) ----------
   To show it again another day, change the two dates. A ❄ button lets visitors turn it off. */
(function(){
  const SNOW_FROM = new Date('2026-12-18T00:00:00-06:00');
  const SNOW_TO   = new Date('2026-12-19T00:00:00-06:00');
  const now = Date.now();
  if (now < SNOW_FROM || now >= SNOW_TO) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let off = false;
  try { off = sessionStorage.getItem('abh-snow') === 'off'; } catch (e) {}

  const cv = document.createElement('canvas');
  cv.className = 'snow'; cv.setAttribute('aria-hidden', 'true');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'snow-btn'; btn.textContent = '❄';
  const label = () => {
    const en = document.documentElement.lang === 'en';
    const t = off ? (en ? 'Show the snow' : 'Afficher la neige') : (en ? 'Stop the snow' : 'Arrêter la neige');
    btn.setAttribute('aria-label', t); btn.title = t; btn.setAttribute('aria-pressed', String(!off));
  };
  document.body.append(cv, btn);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, flakes = [], raf = 0, last = 0;

  function size(){
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(140, Math.max(40, W * H / 12000)));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }
  function make(anywhere){
    const r = 1.2 + Math.random() * 3.2;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r,
             vy: 22 + r * 14 + Math.random() * 18, sway: 12 + Math.random() * 22,
             ph: Math.random() * 6.28, f: .4 + Math.random() * .8 };
  }
  function frame(t){
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    for (const s of flakes){
      s.y += s.vy * dt; s.ph += s.f * dt;
      const x = s.x + Math.sin(s.ph) * s.sway;
      if (s.y > H + 10) Object.assign(s, make(false));
      ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
      ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(120,140,170,.38)'; ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }
  function start(){ if (off || raf || document.hidden) return; cv.hidden = false; last = 0; raf = requestAnimationFrame(frame); }
  function stop(){ cancelAnimationFrame(raf); raf = 0; }

  btn.addEventListener('click', () => {
    off = !off;
    try { sessionStorage.setItem('abh-snow', off ? 'off' : 'on'); } catch (e) {}
    if (off){ stop(); cv.hidden = true; } else start();
    label();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  document.addEventListener('langchange', label);
  addEventListener('resize', size);
  // Turn off by itself at the end of the day even if the page stays open.
  setTimeout(() => { stop(); cv.remove(); btn.remove(); }, Math.min(SNOW_TO - now, 2147483647));
  size(); label();
  if (off) cv.hidden = true; else start();
})();

/* ---------- New Year: national anthem at midnight (Houston time) ----------
   From 10 seconds before midnight on Dec 31, a countdown appears; at midnight a "Bonne année" window
   opens and plays the national anthem (Ditanyè) with YouTube's official player. Visitors who come on
   Jan 1 see the same window once. Browsers may block sound until the visitor taps ▶.
   Preview at any time: add ?nouvelan to the address. */
(function(){
  const MIDNIGHT = new Date('2027-01-01T00:00:00-06:00');
  const UNTIL    = new Date('2027-01-02T00:00:00-06:00');
  const ANTHEM = { id: 'fKS5kg8dHnI', channel: 'DiscAfri' }; // « Hymne National du Burkina Faso - Ditanyè | Version Officielle »
  const preview = /[?&]nouvelan\b/.test(location.search);
  const year = MIDNIGHT.getFullYear();
  const en = () => document.documentElement.lang === 'en';
  const KEY = 'abh-ny-' + year;

  function open(countdown){
    if (document.querySelector('.ny')) return;
    const box = document.createElement('div');
    box.className = 'ny'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = `
      <div class="ny-box">
        <button type="button" class="ny-close">×</button>
        <div class="ny-flag" aria-hidden="true"><span></span><span></span><b>★</b></div>
        <p class="ny-count" aria-live="assertive"></p>
        <h2 class="ny-title"></h2>
        <p class="ny-sub"></p>
        <div class="ny-video"></div>
        <a class="ny-credit" target="_blank" rel="noopener"></a>
      </div>`;
    document.body.append(box); document.body.classList.add('ny-open');
    const $ = (s) => box.querySelector(s);
    const texts = () => {
      $('.ny-close').setAttribute('aria-label', en() ? 'Close' : 'Fermer');
      $('.ny-title').textContent = en() ? `Happy New Year ${year}!` : `Bonne année ${year} !`;
      $('.ny-sub').textContent = en() ? 'The Association des Burkinabè de Houston wishes you peace, health and success. Our national anthem, the Ditanyè:'
                                      : "L'Association des Burkinabè de Houston vous souhaite paix, santé et réussite. Notre hymne national, le Ditanyè :";
      $('.ny-credit').textContent = (en() ? '© ' + ANTHEM.channel + ' · Watch on YouTube ↗' : '© ' + ANTHEM.channel + ' · Voir sur YouTube ↗');
      box.setAttribute('aria-label', $('.ny-title').textContent);
    };
    $('.ny-credit').href = 'https://www.youtube.com/watch?v=' + ANTHEM.id;
    texts(); document.addEventListener('langchange', texts);
    const close = () => { box.remove(); document.body.classList.remove('ny-open'); document.removeEventListener('langchange', texts); };
    $('.ny-close').onclick = close;
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', function esc(e){ if (e.key === 'Escape'){ close(); document.removeEventListener('keydown', esc); } });

    const play = () => {
      box.classList.add('ny-now'); $('.ny-count').textContent = '';
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${ANTHEM.id}?autoplay=1&rel=0&playsinline=1`;
      f.title = 'Ditanyè'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      $('.ny-video').replaceChildren(f);
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      $('.ny-close').focus();
    };
    if (!countdown) return play();
    const tick = () => {
      const s = Math.ceil((MIDNIGHT - Date.now()) / 1000);
      if (s <= 0) return play();
      $('.ny-count').textContent = s; setTimeout(tick, 250);
    };
    tick(); $('.ny-close').focus();
  }

  const now = Date.now();
  if (preview) return open(false);
  if (now >= MIDNIGHT && now < UNTIL){
    let seen = false; try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    if (!seen) setTimeout(() => open(false), 800);
    return;
  }
  // Page open before midnight: start the countdown 10 seconds before (only if that is within a day).
  const wait = MIDNIGHT - 10000 - now;
  if (wait > -10000 && wait < 864e5) setTimeout(() => open(true), Math.max(0, wait));
})();

/* ---------- Homepage: number of members, counted from the membership sign-ups ----------
   The relay (worker/abh-join-worker.js, ?count) returns only the number of distinct members. */
(function(){
  const el = document.getElementById('memberCount');
  const form = document.getElementById('joinForm');
  if (!el || !form?.dataset.endpoint) return;
  fetch(form.dataset.endpoint.replace(/\/$/, '') + '/?count', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(d => {
      const n = Number(d.members);
      if (!Number.isInteger(n) || n < 0) throw 0;
      el.dataset.count = n; el.dataset.exact = '';
      el.textContent = '0'; co.observe(el);
    })
    .catch(() => { el.textContent = '—'; });
})();
