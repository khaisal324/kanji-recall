// Service Worker ZuttoKanji — cache aset inti & seluruh materi latihan agar bisa dipakai 100% offline.
const CACHE_NAME = 'zuttokanji-v81';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './style.css?v=81',
  './logo-zutto.webp',
  './icon-192.png',
  './icon-512.png',
  './data.js?v=61',
  './categories.js?v=61',
  './app.js?v=80',
  './stats.js?v=80',
  './cloud.js?v=71',
  './library.js?v=61',
  './garden.js?v=61',
  './home-online.js?v=74',
  './listening.js?v=79',
  './share-card.js?v=80',
  './combo.js?v=80',
  './gamify.js?v=80',
  './whats-new.js?v=81',
  './report.js?v=67',
  './ads.js?v=68',
  './analytics.js?v=64',
  './vocabulary-data.js?v=80',
  './vocabulary.js?v=80',
  './bunpou-data.js?v=80',
  './bunpou.js?v=80',
  './learn.js?v=80',
  './radicals.js?v=60'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(CORE_ASSETS.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('zuttokanji-') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigasi HTML: network-first agar pembaruan terbaru langsung masuk, fallback cache saat offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // Aset statis JS/CSS/gambar: cache-first dengan pembaruan latar belakang (stale-while-revalidate) + fallback ignoreSearch saat offline.
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached || caches.match(req, { ignoreSearch: true }));
      return cached || network;
    })
  );
});
