
const SHELL = 'verso-mapshell-18', FILES = ['/map.html', '/map-core.js', '/map-view.js', '/map-road.js', '/map-host.js', '/map-bot.js', '/map-1.html', '/map-1-core.js', '/map-1-view.js', '/map-1-live.js', '/map.webmanifest', '/icons/verso-192.png', '/icons/verso-map-192.png'].map((f) => new URL('.' + f, self.location.href).pathname);
self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('verso-mapshell-') && n !== SHELL).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !FILES.includes(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(SHELL), had = await c.match(u.pathname);
    const net = fetch(e.request.mode === 'navigate' ? u.pathname : e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) e.waitUntil(c.put(u.pathname, r.clone())); return r.ok || !had ? r : had; });
    if (!had) return net; net.catch(() => {});
    return Promise.race([net.catch(() => had), new Promise((ok) => setTimeout(() => ok(had), 4000))]);
  })());
});
