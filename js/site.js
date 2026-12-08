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
