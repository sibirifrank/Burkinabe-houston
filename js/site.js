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

document.querySelectorAll('#navlist a').forEach(a => a.addEventListener('click', () => document.getElementById('navlist').classList.remove('open')));
const yrEl = document.getElementById('yr');
if(yrEl) yrEl.textContent = new Date().getFullYear();

// Reveal on scroll + counters
const io = new IntersectionObserver(es => es.forEach(e => {
  if(!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const co = new IntersectionObserver(es => es.forEach(e => {
  if(!e.isIntersecting) return;
  const el = e.target, end = +el.dataset.count; let t0;
  const step = ts => { t0 ??= ts; const p = Math.min((ts - t0)/1200, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? '+' : '');
    if(p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); co.unobserve(el);
}), {threshold:.5});
document.querySelectorAll('[data-count]').forEach(el => co.observe(el));


// Contact drop-down: the ▾ button opens it on touch screens and keyboards.
document.querySelectorAll('.dd-toggle').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  const dd = btn.closest('.dropdown');
  btn.setAttribute('aria-expanded', dd.classList.toggle('open'));
}));
document.addEventListener('click', () => document.querySelectorAll('.dropdown.open').forEach(d => {
  d.classList.remove('open'); d.querySelector('.dd-toggle').setAttribute('aria-expanded', 'false');
}));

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
