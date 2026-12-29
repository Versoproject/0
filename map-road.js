

var VROAD = function (V, url) {
  'use strict';
  var S = V.S, ls = V.ls, js = function (k, d) { try { return JSON.parse(ls(k) || '') || d; } catch (e) { return d; } }, me = { on: ls('road') !== '0', items: [], off: [], at: 0, offAt: null, mine: js('rmine', {}), voted: js('rvote', {}) };

  var K = me.K = { green: { i: '🟢', c: '#2e9e44', sec: 5 }, orange: { i: '🟠', c: '#f08a00', sec: 60 }, red: { i: '🔴', c: '#d0201b', sec: 300 }, closed: { i: '⛔', sec: 0 }, works: { i: '🚧', sec: 90 } };

  me.sec = function (i) { return i.off ? 0 : K[i.k].sec * (i.k === 'red' ? Math.min(3, i.n || 1) : 1); };
  var hex = function (b) { return Array.from(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); };
  async function mark(id) { var s = ls('rsec'); if (!s) { s = hex(crypto.getRandomValues(new Uint8Array(32))); ls('rsec', s); } return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s + ':' + id))); }
  var uuid = function () { if (crypto.randomUUID) return crypto.randomUUID(); var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = hex(b); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
  me.load = async function () { if (!me.on) return false; try { var r = await fetch(url + '?a=all', { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined }); if (!r.ok) return false; var j = await r.json(); take(j); return true; } catch (e) { return false; } };
  function take(j) { me.at = Date.now(); me.offAt = j.officialAt; me.items = (j.reports || []).filter(function (r) { return K[r.k]; }).map(function (r) { return { id: r.id, k: r.k, lat: r.y, lon: r.x, d: r.d, r: r.r, m: r.m, s: r.s, t: r.t, n: r.n, mine: !!me.mine[r.id] }; }); me.off = (j.official || []).filter(function (o) { return !o.later; }).map(where).filter(Boolean); var live = new Set(me.items.map(function (i) { return i.id; })); ['mine', 'voted'].forEach(function (k) { Object.keys(me[k]).forEach(function (id) { if (!live.has(id) && Date.now() - me[k][id] > 864e5) delete me[k][id]; }); }); ls('rmine', JSON.stringify(me.mine)); ls('rvote', JSON.stringify(me.voted)); if (S.mainG) me.pin(S.mainG); }
  me.take = take;
  me.valid = function () { var n = Date.now() / 1000; return me.on ? me.items.filter(function (i) { return !i.t || i.t > n; }) : []; };
  me.sure = function (i) { return i.off ? i.span : true; };

  var names = null; function town(s) { if (!names) { names = new Map(); var b = S.base.box; S.base.pl.forEach(function (p) { var k = V.norm(p[1]); (names.get(k) || names.set(k, []).get(k)).push({ lat: b[1] + p[3] / 1e4, lon: b[0] + p[2] / 1e4, n: p[1] }); }); } return names.get(V.norm(s.replace(/\(.*?\)/g, ' ').replace(/^(odb\.|obec|motorest|most|diaľničná prípojka)\s+/i, '').replace(/^[DR]\d+\s+/, '').split(/[-\/,]/)[0])) || null; }
  function where(o, n) { var a = (o.a || []).map(town).filter(Boolean), A, B, best = 1e9; if (!a.length) return null; if (a.length === 1) { if (a[0].length > 1) return null; A = B = a[0][0]; } else a[0].forEach(function (p) { a[1].forEach(function (q) { var d = V.dist(p, q); if (d < best) { best = d; A = p; B = q; } }); }); var L = V.dist(A, B); if (L > 45000) return null; return { off: 1, id: 'o' + n, k: o.c ? 'closed' : 'works', r: o.r, A: A, B: B, L: L, span: L > 400, heavy: o.w, text: o.t, head: o.h, f: o.f, u: o.u, lat: (A.lat + B.lat) / 2, lon: (A.lon + B.lon) / 2, d: null }; }
  var near = function (o, la, lo) { var p = { lat: la, lon: lo }; return V.dist(p, o.A) + V.dist(p, o.B) < o.L + (o.span ? 1800 : 4400); }, has = function (ref, r) { return ref && ref.split(' · ').indexOf(r) >= 0; };

  me.pin = function (m) { var g = m.gr; me.off.forEach(function (o) { var b = 1e12, X = V.wx(o.lon), Y = V.wy(o.lat); for (var i = 0; i < g.n; i++) { if (!has(g.names[g.rf[i]], o.r)) continue; for (var k = g.o[i]; k < g.o[i + 1]; k += 2) { var d = Math.hypot(g.ox + g.p[k] - X, g.oy + g.p[k + 1] - Y); if (d < b) { b = d; o.px = V.lonOf(g.ox + g.p[k]); o.py = V.latOf(g.oy + g.p[k + 1]); } } } if (o.px && !near(o, o.py, o.px)) o.px = null; }); };

  me.apply = function (L, ask) { L.nshut = 0; if (!me.on || L.mode === 'foot' || (ask && ask.ignore)) return; var all = ask && ask.avoid, bx = [1e12, 1e12, -1e12, -1e12]; L.gs.forEach(function (g) { if (g.big) { bx = [-1e12, -1e12, 1e12, 1e12]; return; } bx = [Math.min(bx[0], g.ox), Math.min(bx[1], g.oy - 4e5), Math.max(bx[2], g.ox + 4e5), Math.max(bx[3], g.oy + 1e5)]; });
    var add = function (a, sec) { L.mul[a] += sec / Math.max(1, L.cost[a >> 1]); };
    me.valid().forEach(function (r) { var X = V.wx(r.lon), Y = V.wy(r.lat); if (X < bx[0] || X > bx[2] || Y < bx[1] || Y > bx[3]) return; var sec = all && r.k !== 'green' ? 1500 : me.sec(r);
      var one = {}; V.shutAt(L, r).forEach(function (s) { if (one[s.big]) return; one[s.big] = 1; var c = r.d === null ? 0 : Math.cos(s.an - r.d * Math.PI / 8); if (r.d === null || c > .4) add(2 * s.e, sec); if (r.d === null || c < -.4) add(2 * s.e + 1, sec); if (sec >= 60) L.nshut++; }); });
    me.off.forEach(function (o) { if (o.k !== 'closed' || !(o.span || all)) return; for (var e = 0; e < L.E; e++) { var g = L.gs[L.gi[e]], i = L.ei[e]; if (!has(g.names[g.rf[i]], o.r)) continue; var k = g.o[i] + 2 * ((g.o[i + 1] - g.o[i]) >> 2); if (near(o, V.latOf(g.oy + g.p[k + 1]), V.lonOf(g.ox + g.p[k]))) { L.mul[2 * e] = L.mul[2 * e + 1] = V.SHUT; L.nshut++; } } }); };

  me.hits = function (rt) { var out = []; if (!me.on) return out; var P = rt.pts, b = [1e12, 1e12, -1e12, -1e12]; P.forEach(function (p) { if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; });
    me.valid().forEach(function (r) { var X = V.wx(r.lon), Y = V.wy(r.lat), u = V.unit(r.lat), R = 22 / u; if (X < b[0] - R || X > b[2] + R || Y < b[1] - R || Y > b[3] + R) return; var bd = R, at = -1; for (var i = 0; i + 1 < P.length; i++) { var p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], z = dx * dx + dy * dy, t = z ? Math.max(0, Math.min(1, ((X - p[0]) * dx + (Y - p[1]) * dy) / z)) : 0, d = Math.hypot(p[0] + t * dx - X, p[1] + t * dy - Y); if (d < bd && (r.d === null || Math.cos(Math.atan2(dy, dx) - r.d * Math.PI / 8) > .4)) { bd = d; at = rt.cum[i] + t * (rt.cum[i + 1] - rt.cum[i]); } } if (at >= 0) out.push({ it: r, d: at }); });
    if (rt.mode !== 'foot') me.off.forEach(function (o) { if (o.heavy) return; var first = -1, l = 0; rt.roads.forEach(function (w, k) { if (!has(w.r, o.r)) return; var e = rt.roads[k + 1], m = rt.pts[e ? (w.i + e.i) >> 1 : w.i]; if (!near(o, V.latOf(m[1]), V.lonOf(m[0]))) return; if (first < 0) first = w.d; l += (e ? e.d : rt.len) - w.d; }); if (first >= 0 && l > 60) out.push({ it: o, d: first, len: l }); });
    return out.sort(function (a, c) { return a.d - c.d; }); };

  me.matters = function (h) { return h.it.k === 'closed' || h.it.k === 'red'; };

  async function post(b) { var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (r.status === 429) throw V.err('RLIM'); if (!r.ok) throw V.err('RNET'); return r.json(); }
  me.send = async function (k, p) { var id = uuid(), j; try { j = await post({ a: 'add', id: id, by: await mark(id), k: k, y: +p.lat.toFixed(5), x: +p.lon.toFixed(5), d: p.dir === undefined || p.dir === null ? null : ((Math.round(p.dir / (Math.PI / 8)) % 16) + 16) % 16, r: (p.name || '').slice(0, 60), l: p.line || [] }); } catch (e) { throw e.code ? e : V.err('RNET'); } if (!j.ok) throw V.err('RNET'); if (j.same) { await me.vote(j.same, 1, k); await me.load(); return j.same; } me.mine[id] = Date.now(); ls('rmine', JSON.stringify(me.mine)); await me.load(); if (!me.items.some(function (i) { return i.id === id; })) me.items.unshift({ id: id, k: k, lat: p.lat, lon: p.lon, d: null, r: p.name || '', m: Date.now() / 1000, s: Date.now() / 1000, t: null, n: 1, mine: true }); return id; };
  me.vote = async function (id, v, k) { var j; try { j = await post(Object.assign({ a: 'vote', id: id, by: await mark(id), v: v }, k ? { k: k } : null)); } catch (e) { throw e.code ? e : V.err('RNET'); } me.voted[id] = Date.now(); ls('rvote', JSON.stringify(me.voted)); if (j.gone) me.items = me.items.filter(function (i) { return i.id !== id; }); else me.items.forEach(function (i) { if (i.id === id && j.yes) i.n = j.yes; if (i.id === id && j.k && K[j.k]) { i.k = j.k; i.s = i.m = Date.now() / 1000; i.t = null; } }); return j; };
  me.set = function (v) { me.on = v; ls('road', v ? '1' : '0'); if (!v) { me.items = []; me.off = []; } };
  return me;
};

