// Loads data/news.json (refreshed daily by .github/workflows/daily-news.yml)
// and renders headline cards. Used by blog.html and the homepage teaser.
// Feed text comes from outside sources, so it is always inserted as text, never as HTML.

const NEWS_URL = 'data/news.json';

function currentLang(){ return document.documentElement.lang === 'en' ? 'en' : 'fr'; }

function fmtDate(iso, opts = {day:'numeric', month:'long', year:'numeric'}){
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString(currentLang() === 'en' ? 'en-US' : 'fr-FR', opts);
}

function relTime(iso){
  const diff = (Date.now() - new Date(iso)) / 1000;
  const rtf = new Intl.RelativeTimeFormat(currentLang() === 'en' ? 'en' : 'fr', {numeric:'auto'});
  if (diff < 3600) return rtf.format(-Math.max(1, Math.round(diff / 60)), 'minute');
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  if (diff < 7 * 86400) return rtf.format(-Math.round(diff / 86400), 'day');
  return fmtDate(iso);
}

function el(tag, props = {}, ...kids){
  const n = Object.assign(document.createElement(tag), props);
  kids.flat().forEach(k => k != null && n.append(k));
  return n;
}

function newsCard(item){
  const safe = /^https?:\/\//i.test(item.link) ? item.link : '#';
  const a = el('a', {className: 'news' + (item.image ? '' : ' noimg'), href: safe, target: '_blank', rel: 'noopener noreferrer'});
  const text = el('div', {},
    el('span', {className: 'src', textContent: item.source}),
    el('h3', {textContent: item.title}),
    item.excerpt ? el('p', {textContent: item.excerpt}) : null,
    el('time', {dateTime: item.date, textContent: relTime(item.date)}));
  a.append(text);
  if (item.image && /^https:\/\//i.test(item.image)){
    const img = el('img', {src: item.image, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer'});
    img.onerror = () => { img.remove(); a.classList.add('noimg'); };
    a.append(img);
  }
  return a;
}

let newsCache = null;
async function loadNews(){
  if (newsCache) return newsCache;
  const res = await fetch(NEWS_URL, {cache: 'no-cache'});
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return (newsCache = await res.json());
}
