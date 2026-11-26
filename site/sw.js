// Network-first service worker (keeps the store fresh; offline fallback for the shell only)
const V = 'subs-1.1.0';
const SHELL = ['./', 'index.html', 'assets/styles.css?v=1.1.0', 'assets/app.js?v=1.1.0', 'assets/icons.js?v=1.1.0', 'assets/config.js?v=1.1.0', 'assets/chat.js?v=1.1.0', 'data/sample.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
