

var VHOST = function () {
  'use strict';
  var fr = false; try { fr = window.parent !== window && /[?&]host=1(&|$)/.test(location.search); } catch (e) {   }
  var me = { own: /^(0-gold-seven\.vercel\.app|localhost(:\d+)?)$/.test(location.host), on: fr, id: '', name: '', can: {}, onhost: null, ongo: null, seq: 0 }, wait = {};
  var post = me.post = function (t, o) { if (!fr) return; try { window.parent.postMessage(Object.assign({ vmap: 1, t: t }, o || {}), location.origin); } catch (e) {   } };

  me.send = function (o) { return new Promise(function (ok) { var i = ++me.seq; wait[i] = ok; setTimeout(function () { if (wait[i]) { delete wait[i]; ok(false); } }, 20000); post('msg', Object.assign({ i: i }, o)); }); };
  if (fr) { window.addEventListener('message', function (e) { var d = e.data; if (e.source !== window.parent || e.origin !== location.origin || !d || d.vmap !== 1) return;
    if (d.t === 'host') { me.id = String(d.id || '').slice(0, 80); me.name = String(d.name || '').slice(0, 60); me.can = {}; ['send', 'pic', 'late'].forEach(function (k) { me.can[k] = !!(d.can && d.can[k] === true); }); if (me.onhost) me.onhost(); }
    else if (d.t === 'go' && typeof d.r === 'string') { if (me.ongo) me.ongo(d.r.slice(0, 4000)); }
    else if (d.t === 'back') post('backed', { r: window.vmapBack && window.vmapBack() ? 1 : 0 });
    else if (d.t === 'took' && wait[d.i]) { var f = wait[d.i]; delete wait[d.i]; f(!!d.ok); } });
    document.addEventListener('pointerup', function () { post('tap'); }); }
  return me;
};
