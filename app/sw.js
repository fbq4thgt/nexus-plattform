// Offline-Cache: App-Hülle zuerst aus dem Netz, bei Ausfall aus dem Cache.
const C = 'nexus-v5';
const FILES = ['./', './index.html', './app.css', './app.js', './bank.js', './i18n.js', './i18n-en.js', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest', '../assets/nexus.css'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
