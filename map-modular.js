

var VersoMapModular = function (o) {
  'use strict';

  var me = this, ppl = null, seek = null, f = document.createElement('iframe'), rdy = false, link = '', bk = null, bt = 0, on = o.on || {}; me.up = false; me.nav = false;
  f.title = 'VERSO MAP'; f.allow = 'geolocation; screen-wake-lock; clipboard-write; web-share'; f.className = 'vmap-frame';
  f.style.cssText = 'position:' + (o.inside ? 'absolute' : 'fixed') + ';inset:0;width:100%;height:100%;border:0;background:#000;z-index:' + (o.z || 900);
  f.src = (o.src || 'map.html') + '?host=1' + (o.lang ? '&l=' + (o.lang === 'sk' || o.lang === 'cs' ? 'sk' : 'en') : '');
  var post = function (t, d) { if (f.contentWindow) f.contentWindow.postMessage(Object.assign({ vmap: 1, t: t }, d || {}), location.origin); }, call = function (k, x) { return on[k] ? on[k](x) : undefined; };
  me.host = function () { var h = o.host ? o.host() : {}; post('host', { id: h.id || '', name: h.name || '', can: h.can || {} }); };
  var got = function (e) { var d = e.data; if (e.source !== f.contentWindow || e.origin !== location.origin || !d || d.vmap !== 1) return;
    if (d.t === 'hello') { rdy = true; me.host(); if (ppl) post('people', { l: ppl }); if (seek !== null) { post('look', { id: seek }); seek = null; } if (link) { post('go', { r: link }); link = ''; } }
    else if (d.t === 'msg') { Promise.resolve().then(function () { return call('msg', d); }).then(function (r) { post('took', { i: d.i, ok: r !== false && r !== undefined }); }, function () { post('took', { i: d.i, ok: false }); }); }
    else if (d.t === 'backed') { if (bk) { clearTimeout(bt); var b = bk; bk = null; b(!!d.r); } }
    else if (d.t === 'fold') { if (on.fold) on.fold(); else me.fold(); }
    else if (d.t === 'nav') { me.nav = !!d.on; call('nav', me.nav); }
    else if (d.t === 'tap' || d.t === 'perm' || d.t === 'eta' || d.t === 'done') call(d.t, d); };
  window.addEventListener('message', got); (o.box || document.body).appendChild(f);
  var show = function (v) { me.up = v; f.style.visibility = v ? 'visible' : 'hidden'; f.style.pointerEvents = v ? '' : 'none'; f.setAttribute('aria-hidden', String(!v)); f.tabIndex = v ? 0 : -1; };
  me.go = function (r) { show(true); if (rdy) { me.host(); if (r) post('go', { r: r }); } else if (r) link = r; };
  me.fold = function () { show(false); };
  me.people = function (l) { ppl = l || []; if (rdy) post('people', { l: ppl }); };
  me.look = function (id) { if (rdy) post('look', { id: id || 0 }); else seek = id || 0; };
  me.back = function (cb) { if (!rdy) return cb(false); bk = cb; clearTimeout(bt); bt = setTimeout(function () { if (bk) { var b = bk; bk = null; b(false); } }, 700); post('back'); };
  me.close = function () { window.removeEventListener('message', got); f.remove(); me.up = me.nav = false; };
};
