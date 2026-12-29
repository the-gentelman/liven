// Сначала сеть, чтобы обновления приходили сразу; нет интернета, берём сохранённую копию.
const CACHE = 'liven-3', FILES = ["./", "style.css", "drops.js", "glass.js", "finger.js", "finger.mp3", "sound.js", "app.js", "icon.svg", "manifest.webmanifest", "fonts/golos-text-cyrillic-wght-normal.woff2", "fonts/golos-text-latin-wght-normal.woff2", "fonts/oranienbaum-cyrillic-400-normal.woff2", "fonts/oranienbaum-latin-400-normal.woff2"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('liven-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || Response.error()));
});
