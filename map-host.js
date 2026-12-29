

var VHOST = function () {
  'use strict';
  var fr = false; try { fr = window.parent !== window && /[?&]host=1(&|$)/.test(location.search); } catch (e) {   }
  var me = { own: /^(0-gold-seven\.vercel\.app|localhost(:\d+)?)$/.test(location.host), on: fr, id: '', name: '', can: {}, onhost: null, ongo: null, seq: 0 }, wait = {};
  var post = me.post = function (t, o) { if (!fr) return; try { window.parent.postMessage(Object.assign({ vmap: 1, t: t }, o || {}), location.origin); } catch (e) {   } };

  me.send = function (o) { return new Promise(function (ok) { var i = ++me.seq; wait[i] = ok; setTimeout(function () { if (wait[i]) { delete wait[i]; ok(false); } }, 20000); post('msg', Object.assign({ i: i }, o)); }); };
  if (fr) { window.addEventListener('message', function (e) { var d = e.data; if (e.source !== window.parent || e.origin !== location.origin || !d || d.vmap !== 1) return;
    if (d.t === 'host') { me.id = String(d.id || '').slice(0, 80); me.name = String(d.name || '').slice(0, 60); me.can = {}; ['send', 'pic', 'late', 'ins', 'live', 'perm', 'lim'].forEach(function (k) { me.can[k] = !!(d.can && d.can[k] === true); }); document.body.classList.toggle('lim', !!me.can.lim); if (me.onhost) me.onhost(); }
    else if (d.t === 'go' && typeof d.r === 'string') { if (me.ongo) me.ongo(d.r.slice(0, 4000)); }

    else if (d.t === 'people' && Array.isArray(d.l)) { me.ppl = d.l.slice(0, 60).filter(function (p) { return p && Math.abs(p.y) <= 85 && Math.abs(p.x) <= 180 && typeof p.y === 'number' && typeof p.x === 'number'; }).map(function (p) { return { id: +p.id || 0, n: String(p.n || '').slice(0, 30), lat: p.y, lon: p.x, acc: Math.min(5000, +p.a || 0), m: Math.max(0, +p.m || 0), no: p.no === true, c: /^#[0-9a-f]{6}$/i.test(p.c) ? p.c : '', rt: (Array.isArray(p.rt) ? p.rt : []).slice(0, 2).filter(function (r) { return r && /^[?-~]{4,9000}$/.test(r.trk || ''); }).map(function (r) { return { k: r.k === 'plan' ? 'plan' : 'now', trk: r.trk, t: String(r.t || '').slice(0, 60) }; }) }; }); if (me.onpeople) me.onpeople(me.ppl); }
    else if (d.t === 'look') { if (me.onlook) me.onlook(+d.id || 0); }
    else if (d.t === 'back') post('backed', { r: window.vmapBack && window.vmapBack() ? 1 : 0 });
    else if (d.t === 'took' && wait[d.i]) { var f = wait[d.i]; delete wait[d.i]; f(!!d.ok); } });
    document.addEventListener('pointerup', function () { post('tap'); }); }
  return me;
};
