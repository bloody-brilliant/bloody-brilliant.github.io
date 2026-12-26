// Newest files when online, saved copy when offline.
const CACHE = 'bloody-brilliant-1';
const FILES = ['./', './index.html', './styles.css', './cycle.js', './art.js', './app.js', './manifest.webmanifest',
  './assets/bricolage.woff2', './assets/icon.svg', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bloody-brilliant-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) cache.put(e.request, fresh.clone());
      return fresh;
    } catch (err) {
      const saved = await cache.match(e.request) || (e.request.mode === 'navigate' && await cache.match('./index.html'));
      return saved || Response.error();
    }
  })());
});
