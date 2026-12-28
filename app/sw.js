// Offline-Cache: App-Hülle zuerst aus dem Netz, bei Ausfall aus dem Cache.
const BUILD = '6413387'; // NX_BUILD: tools_src/deploy.py setzt die Build-ID → jeder Deploy ändert sw.js → Browser installiert den neuen SW
const C = 'nexus-v5'; // bleibt gleich: network-first braucht keinen neuen Cache-Namen, und ein Wechsel würde den Offline-Bestand löschen
const FILES = ['./', './index.html', './app.css', './app.js', './bank.js', './i18n.js', './i18n-en.js', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest', '../assets/nexus.css'];
// Beim Installieren alle Shell-Dateien am HTTP-Cache vorbei neu laden: app.js, i18n-en.js, bank.js kommen zusammenpassend aus einem Stand.
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // Nur gute Antworten cachen; bei 404/5xx (z. B. Störung beim Hoster) lieber die letzte gute Kopie als eine Fehlerseite.
  e.respondWith(fetch(e.request).then(r => { if (!r.ok) return cached().then(m => m || r); const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(cached));
});
