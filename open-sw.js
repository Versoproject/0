
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const pages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => l.filter((c) => new URL(c.url).pathname === '/open.html'));

const UK = { ' writes to you privately': ' пише тобі приватно', ' named you in the chat': ' звертається до тебе в чаті', ': new message': ': нове повідомлення' };
const say = async (t) => { try { const r = await caches.match('/open-lang'); if (r && await r.text() === 'uk') for (const k in UK) if (String(t).endsWith(k)) return t.slice(0, -k.length) + UK[k]; } catch (x) {} return t; };
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { return; }
  e.waitUntil(pages().then(async (l) => {
    l.forEach((c) => c.postMessage({ oc: d.chat, id: d.id }));
    if (l.some((c) => c.visibilityState === 'visible')) return;
    const tag = 'oc-' + d.chat, was = (await self.registration.getNotifications({ tag })).some((n) => n.data && n.data.id >= d.id), quiet = d.prio === 0 || was;
    return self.registration.showNotification(d.title || 'Open chat', { body: await say(d.body), tag, renotify: !quiet, silent: quiet, vibrate: quiet ? undefined : d.prio === 2 ? [400, 150, 400, 150, 400] : [200], requireInteraction: d.prio === 2, icon: 'icons/verso-192.png', badge: 'icons/verso-192.png', data: { chat: d.chat, id: d.id } });
  }));
});
self.addEventListener('notificationclick', (e) => {
  const c = e.notification.data && e.notification.data.chat; e.notification.close();
  e.waitUntil(pages().then((l) => { if (!l.length) return self.clients.openWindow('/open.html' + (c ? '#c=' + c : '')); if (c) l[0].postMessage({ go: c }); return l[0].focus(); }));
});
