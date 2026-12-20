// Service worker: lets the installed app open quickly and keep working offline.
// - Pages (HTML): fetched fresh when online, cached copy when offline, so changes show at once.
// - Styles, scripts and icons: served from the cache, refreshed in the background.
// - data/*.json (news, posts, team): fetched fresh when online, cached copy when offline.
// Bump VERSION whenever you want every phone to drop its old cache.
const VERSION = 'abh-v43';
const SHELL = [
  './', 'index.html', 'blog.html', 'organigramme.html', 'payer.html', 'confidentialite.html',
  'css/style.css', 'js/site.js', 'js/news.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.svg', 'images/logo-abh-128.png',
  'data/news.json', 'data/posts.json', 'data/team.json', 'data/music.json', 'data/payments.json', 'data/facebook.json', 'data/presidence.json', 'data/rtb.json', 'data/shorts.json', 'data/entreprises.json', 'data/vlogs.json', 'data/archives.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // YouTube, fonts, news images: straight to network

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (isPage || url.pathname.includes('/data/')) {
    // Network first so pages and news are always current; fall back to the last saved copy offline.
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((c) => c || (isPage ? caches.match('index.html') : undefined)))
    );
    return;
  }

  // Stale-while-revalidate for the site itself.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
      return cached || network;
    })
  );
});
