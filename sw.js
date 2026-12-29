

const VERSO_SW_CACHE = 'verso-shell-v4';
const VERSO_SW_STATIC = /\.(png|jpe?g|webmanifest)$/i;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSO_SW_CACHE).then((c) => c.addAll(['./'])).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('verso-shell-') && k !== VERSO_SW_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  if (req.method === 'POST' && new URL(req.url).pathname === '/share-in') { e.respondWith(versoSwShareIn(req)); return; }
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/.well-known/') || /\.apk$/i.test(url.pathname)) return;
  if (url.pathname.startsWith('/map')) return;
  if (url.pathname === '/open.html') return;
  if (req.mode === 'navigate') {

    const t0 = Date.now();
    let way = 'normal';
    const main = versoSwNavigate(req).then((r) => { versoSwSetPref('navlog', JSON.stringify({ at: t0, ms: Date.now() - t0, way, type: req.cache || '' })); return r; });
    const guard = new Promise((ok) => setTimeout(async () => {
      try { const c = (await caches.match('./', { cacheName: VERSO_GOOD_CACHE })) || (await caches.match('./', { cacheName: VERSO_SW_CACHE })); if (c) { way = 'watchdog-cache'; ok(c); return; } } catch (er) {}
      way = 'watchdog-net'; ok(fetch(req));
    }, 6000));
    e.respondWith(Promise.race([main, guard]).then((r) => { if (way.indexOf('watchdog') === 0) versoSwSetPref('navlog', JSON.stringify({ at: t0, ms: Date.now() - t0, way, type: req.cache || '' })); return r; }));
    return;
  }

  if (VERSO_SW_STATIC.test(url.pathname) || url.pathname.startsWith('/packs/')) {
    e.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSO_SW_CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    })());
  }
});

const VERSO_GOOD_CACHE = 'verso-good';
const versoSwBuildOf = (html) => { const m = /const VERSO_BUILD = '([^']+)'/.exec(html || ''); return m ? m[1] : ''; };
async function versoSwPref(k) { try { const r = await (await caches.open('verso-prefs')).match(k); return r ? await r.text() : ''; } catch (e) { return ''; } }
async function versoSwSetPref(k, v) { try { await (await caches.open('verso-prefs')).put(k, new Response(String(v))); } catch (e) {} }
async function versoSwGood() {
  try { const r = await (await caches.open(VERSO_GOOD_CACHE)).match('./'); if (!r) return null; const html = await r.clone().text(); return { res: r, build: versoSwBuildOf(html) }; } catch (e) { return null; }
}
async function versoSwWeb() {
  try { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 3000);
    const r = await fetch('./verso-web.json?sw=' + Date.now(), { cache: 'no-store', signal: ac.signal }); clearTimeout(t); return r.ok ? await r.json() : null; } catch (e) { return null; }
}

async function versoSwTarget(web, netBuild) {
  if (!web || !netBuild) return '';
  const bad = new Set([].concat(web.bad || [], JSON.parse((await versoSwPref('bad')) || '[]')));
  if (bad.has(netBuild)) return 'not:' + netBuild;
  if ((await versoSwPref('ring')) === 'beta') return '';
  if (web.stable && web.build === netBuild && web.stable !== netBuild && !(web.stableAfter && Date.now() >= Date.parse(web.stableAfter))) return web.stable;
  return '';
}

async function versoSwTakePrefetch() {
  try {
    const c = await caches.open('verso-prefetch');
    const r = await c.match('./');
    if (!r) return null;
    await c.delete('./');
    const at = Number(r.headers.get('X-Verso-Prefetch-At') || 0);
    if (!at || Date.now() - at > 180000) return null;
    return new Response(await r.text(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  } catch (e) { return null; }
}

const VERSO_SW_SLOW_MS = 1500;
async function versoSwNavigate(req) {
  let res = await versoSwTakePrefetch();
  const webP0 = versoSwWeb();

  const webP = Promise.race([webP0, new Promise((ok) => setTimeout(() => ok(null), 1200))]);

  if (!res) {
    try {
      const cachedFast = (await caches.match('./', { cacheName: VERSO_GOOD_CACHE })) || (await caches.match('./', { cacheName: VERSO_SW_CACHE }));
      if (cachedFast) {
        const web = await webP;
        if (web && web.build) {
          const cb = versoSwBuildOf(await cachedFast.clone().text());
          const bad = new Set([].concat(web.bad || [], JSON.parse((await versoSwPref('bad')) || '[]')));
          const beta = (await versoSwPref('ring')) === 'beta';
          const stableNow = web.stable && web.stable !== web.build && !(web.stableAfter && Date.now() >= Date.parse(web.stableAfter));
          const want = beta || !stableNow ? web.build : web.stable;
          if (cb && cb === want && !bad.has(cb)) return cachedFast;
        }
      }
    } catch (e) {   }
  }
  if (!res) {
    const netP = fetch(req, { cache: 'no-store' });
    const cachedNow = (await caches.match('./', { cacheName: VERSO_GOOD_CACHE })) || (await caches.match('./', { cacheName: VERSO_SW_CACHE }));
    if (cachedNow) {
      const first = await Promise.race([netP.then((r) => ({ r }), () => ({ r: null })), new Promise((ok) => setTimeout(() => ok({ slow: 1 }), VERSO_SW_SLOW_MS))]);
      if (first.slow || !first.r) {
        netP.then(async (r) => { if (r && r.ok && (r.headers.get('content-type') || '').includes('text/html')) { const h = await r.text(); (await caches.open(VERSO_SW_CACHE)).put('./', new Response(h, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); } }).catch(() => {});
        return cachedNow;
      }
      res = first.r;
    } else {
      try { res = await netP; }
      catch (err) { throw err; }
    }
  }
  try {
    if (!(res && res.ok && (res.headers.get('content-type') || '').includes('text/html'))) return res;

    try {
      const web = await webP;
      if (web && web.build && res.body && typeof res.body.tee === 'function') {
        const bad = new Set([].concat(web.bad || [], JSON.parse((await versoSwPref('bad')) || '[]')));
        const beta = (await versoSwPref('ring')) === 'beta';
        const stableNow = web.stable && web.stable !== web.build && !(web.stableAfter && Date.now() >= Date.parse(web.stableAfter));
        const want = beta || !stableNow ? web.build : web.stable;
        if (want === web.build && !bad.has(want)) {
          const [toPage, toCache] = res.body.tee();
          new Response(toCache).text().then(async (h) => { if (versoSwBuildOf(h) === want) (await caches.open(VERSO_SW_CACHE)).put('./', new Response(h, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); }).catch(() => {});
          return new Response(toPage, { status: res.status, headers: res.headers });
        }
      }
    } catch (e) {   }
    const html = await res.clone().text();
    const netBuild = versoSwBuildOf(html);
    const target = await versoSwTarget(await webP, netBuild);
    if (target) {
      const good = await versoSwGood();
      if (good && good.build && good.build === target) return good.res;

      if (!target.startsWith('not:')) {
        try {
          const sr = await fetch('./index-stable.html', { cache: 'no-store' });
          if (sr.ok) {
            const sh = await sr.text();
            if (versoSwBuildOf(sh) === target) {
              caches.open(VERSO_SW_CACHE).then((c) => c.put('./', new Response(sh, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))).catch(() => {});
              return new Response(sh, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
            }
          }
        } catch (e) {   }
      }

      if (good && good.build && good.build !== netBuild && (target.startsWith('not:') || good.build < netBuild)) return good.res;
    }
    caches.open(VERSO_SW_CACHE).then((c) => c.put('./', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))).catch(() => {});
    return new Response(html, { status: res.status, headers: res.headers });
  } catch (e) { return res; }
}

async function versoSwPersonal() {
  try { const r = await (await caches.open('verso-prefs')).match('personal'); return r ? (await r.text()) !== '0' : true; } catch (e) { return true; }
}

const VERSO_SUMMARY_TAG = 'verso-summary';

async function versoSwDisplay() {
  try { const r = await (await caches.open('verso-prefs')).match('display'); return r ? JSON.parse(await r.text()) : {}; } catch (e) { return {}; }
}
async function versoSwShow(d) {
  d = d || {};

  if (d.pos) { await self.registration.showNotification('👁 VERSO MAP', { body: String(d.body || '').slice(0, 160), tag: 'verso-pos', silent: true, icon: './icons/verso-192.png', badge: './icons/verso-192.png', data: { url: './#mapperm', pos: 1 } }); return 'pos'; }

  try {
    if (d.entry && d.project && typeof d.body === 'string') {
      const pj = String(d.project), tag = '#' + d.entry + ' ' + pj;
      if (d.body.indexOf(pj + ' \u2013 ') === 0) d.body = tag + d.body.slice(pj.length);
      else if (d.body.endsWith(' \u00b7 ' + pj)) d.body = d.body.slice(0, d.body.length - pj.length) + tag;
    }
  } catch (e) {}

  try {

    const k = d.nid ? 'n' + d.nid : String(d.entry || '') + '|' + String(d.body || '').replace(/^\u{1F512}\s*/u, '').trim(), now = Date.now();
    self.versoSwRecent = self.versoSwRecent || {};
    Object.keys(self.versoSwRecent).forEach(x => { if (now - self.versoSwRecent[x] > 90000) delete self.versoSwRecent[x]; });
    if (k.length > 1 && self.versoSwRecent[k]) return 'dup-90s';
    self.versoSwRecent[k] = now;
  } catch (e) {}
  const tier = d.prio === 'urgent' ? 'u' : (d.prio === 'attention' ? 'a' : 'o');
  const disp = await versoSwDisplay();
  const lvl = disp.native ? 'full' : (disp[tier] || 'full');
  if (lvl === 'off') return 'display-off';
  let prev = null;
  try { const ns = await self.registration.getNotifications({ tag: VERSO_SUMMARY_TAG }); prev = ns.length ? ns[ns.length - 1].data : null; } catch (e) {}
  const c = { u: 0, a: 0, o: 0, last: {}, w: {}, s: {} };
  if (prev && prev.c) { c.u = prev.c.u || 0; c.a = prev.c.a || 0; c.o = prev.c.o || 0; c.last = prev.c.last || {}; c.w = prev.c.w || {}; c.s = prev.c.s || {}; }

  if (d.sb === true) c.s[tier] = 1; const sb = (t) => c.s[t] ? ' \u{1F319}' : '';

  if (d.watch && d.watch !== 'mute' && d.entry) {
    if (c.w[d.entry]) return 'discuss-once';
    c.w[d.entry] = 1;
  }
  c[tier] += 1;

  const who = String(d.title || '').replace(/^Verso:\s*/, '').trim();
  let b0 = String(d.body || '');
  if (lvl === 'who' && who) {
    const word = tier === 'u' ? 'Urgent message' : (tier === 'a' ? 'Important message' : 'New message');
    const where = d.project || (d.entry ? '#' + d.entry : '');
    b0 = `${word} from ${who}${where ? ' \u00b7 ' + where : ''}`;
  }

  if (d.priv === true) b0 = '\u{1F512} ' + b0;
  const body = who && b0.indexOf(who) < 0 ? `${who}: ${b0}` : b0;
  c.last[tier] = { body, entry: d.entry || '', title: d.title || '', who };
  const top = c.u ? 'u' : (c.a ? 'a' : 'o');
  const head = top === 'u' ? `⚠ URGENT ${c.u}` : (top === 'a' ? `ATTENTION ${c.a}` : `${c.o} new`);
  const nm = (t) => (c.last[t] && c.last[t].who ? ` (${String(c.last[t].who).replace(/[()]/g, '')})` : '');
  const rest = [top !== 'u' && c.u ? `${c.u} urgent${nm('u')}${sb('u')}` : '', top !== 'a' && c.a ? `${c.a} attention${nm('a')}${sb('a')}` : '', top !== 'o' && c.o ? `${c.o} new${nm('o')}${sb('o')}` : ''].filter(Boolean).join(' · ');
  const lastTop = c.last[top] || {};

  const noClk = (t) => String(t).replace(/\u{1F515}(?=[\s\u200B-\u200F\uFE0F]*@)/gu, '\u{1F515}\u00B7');
  const loud = tier === 'u' || tier === 'a';
  const urgent = tier === 'u';
  const opts = {
    body: noClk((lastTop.body || '') + sb(top) + (rest ? `\n+ ${rest}` : '')) + (d.thru === true && who ? ' \u{1F515}@' + who.replace(/[\r\n]/g, ' ') : ''),
    tag: VERSO_SUMMARY_TAG,
    renotify: loud,
    requireInteraction: top === 'u',
    icon: 'icons/verso-192.png',
    badge: 'icons/verso-badge-96.png',

    vibrate: urgent ? [400, 150, 400, 150, 400] : undefined,
    silent: d.silent === true || !loud,

    actions: lastTop.entry ? [{ action: 'read', title: 'Read aloud' }] : [],
    data: { entry: lastTop.entry || '', url: './', c }
  };
  return self.registration.showNotification(`Verso · ${head}`, opts);
}

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = wins.some((w) => w.visibilityState === 'visible');
    wins.forEach((w) => w.postMessage({ type: 'verso-push', data: d }));

    const note = { at: Date.now(), e: String(d.entry || ''), p: String(d.prio || ''), vis: visible ? 1 : 0, wins: wins.length, w: d.watch ? 1 : 0 };
    if (visible) note.r = 'page-open';
    else { try { note.r = (await versoSwShow(d)) || 'shown'; } catch (er) { note.r = 'error ' + String(er && er.message || er).slice(0, 60); } }
    try { const old = JSON.parse((await versoSwPref('pushlog')) || '[]'); old.push(note); await versoSwSetPref('pushlog', JSON.stringify(old.slice(-20))); } catch (er) {}
    if (visible) return;
  })());
});

async function versoSwShareIn(req) {
  let n = 0;
  try {
    const fd = await req.formData();
    const files = fd.getAll('files').filter((f) => f && typeof f === 'object' && typeof f.size === 'number');
    const c = await caches.open('verso-share-in'); const batch = Date.now().toString(36);
    for (const f of files.slice(0, 60)) {
      await c.put('/share-in/' + batch + '/' + n, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(String(f.name || 'file').slice(0, 180)) } })); n++;
    }
  } catch (er) {}

  try { const open = (await self.clients.matchAll({ type: 'window' })).filter((w) => new URL(w.url).origin === self.location.origin);
    if (n && open.length) { open.forEach((w) => { try { w.postMessage({ type: 'verso-share-in', n }); } catch (er) {} }); return new Response(null, { status: 204 }); } } catch (er) {}
  let q = 'share-in=' + n;
  try { const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { const u = new URL(w.url); const a = u.searchParams.get('app'), v = u.searchParams.get('v'); if (a) { q = 'app=' + encodeURIComponent(a) + (v ? '&v=' + encodeURIComponent(v) : '') + '&' + q; break; } } } catch (er) {}
  return Response.redirect(new URL('./?' + q, self.registration.scope).href, 303);
}

self.addEventListener('message', (e) => {
  const m = e.data || {};

  if (m.type === 'verso-ring') e.waitUntil(versoSwSetPref('ring', m.beta ? 'beta' : 'stable'));
  if (m.type === 'verso-good' && m.build) e.waitUntil((async () => {
    try {
      const cur = await caches.match('./', { cacheName: VERSO_SW_CACHE });
      if (!cur) return;
      const html = await cur.clone().text();
      if (versoSwBuildOf(html) !== m.build) return;
      await (await caches.open(VERSO_GOOD_CACHE)).put('./', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    } catch (er) {}
  })());
  if (m.type === 'verso-bad' && m.build) e.waitUntil((async () => {
    let b = m.build;
    if (b === '*current*') { try { const cur = await caches.match('./', { cacheName: VERSO_SW_CACHE }); b = cur ? versoSwBuildOf(await cur.clone().text()) : ''; } catch (er) { b = ''; } }
    if (!b) return;
    const list = JSON.parse((await versoSwPref('bad')) || '[]');
    if (list.indexOf(b) < 0) list.push(b);
    await versoSwSetPref('bad', JSON.stringify(list.slice(-20)));
  })());
  if (m.type === 'verso-good-build' && e.ports && e.ports[0]) e.waitUntil((async () => { const g = await versoSwGood(); e.ports[0].postMessage({ build: g ? g.build : '' }); })());
  if (m.type === 'verso-show') e.waitUntil(versoSwShow(m.data));
  if (m.type === 'verso-clear') e.waitUntil(self.registration.getNotifications().then(ns => ns.forEach(n => n.close())).catch(() => {}));
  if (m.type === 'verso-regime') e.waitUntil(caches.open('verso-prefs').then(async (c) => {
    await c.put('personal', new Response(m.personal ? '1' : '0'));
    if (m.display) {
      let old = {}; try { const r = await c.match('display'); old = r ? JSON.parse(await r.text()) : {}; } catch (e) {}
      await c.put('display', new Response(JSON.stringify(Object.assign({}, m.display, { native: !!(m.native || old.native) }))));
    }
  }).catch(() => {}));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const entry = (e.notification.data && e.notification.data.entry) || '';
  const read = e.action === 'read';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if ('focus' in w) {
        await w.focus();
        if (e.notification.data && e.notification.data.pos) { w.postMessage({ type: 'verso-pos-open' }); return; }
        w.postMessage({ type: 'verso-open', entry, read });
        return;
      }
    }
    if (e.notification.data && e.notification.data.pos) { await self.clients.openWindow('./#mapperm'); return; }
    await self.clients.openWindow('./' + (entry ? ('?open=' + encodeURIComponent(entry) + (read ? '&read=1' : '')) : ''));
  })());
});
