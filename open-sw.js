
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((c) => new URL(c.url).pathname === '/open.html'); return w ? w.focus() : self.clients.openWindow('/open.html'); }));
});
