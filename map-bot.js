

var VBOT = function (V, A) {
  'use strict';

  function forms(q) { var w = q.split(' '), cut = function (n) { return w.map(function (x) { return x.length > 3 + n && !/\d/.test(x) ? x.slice(0, -n) : x; }).join(' '); }, l = [q, cut(1), cut(2), cut(3)]; return l.filter(function (x, i) { return x.length > 2 && l.indexOf(x) === i; }); }
  async function where(q) { var c = A.here(), l = forms(q), best = null, bs = -1;

    for (var i = 0; i < l.length; i++) { var r = (await V.find(l[i], c) || []).filter(function (p) { return !p.get && p.here !== false; }); r.forEach(function (p, n) { var a = V.norm(p.name), k = 0; while (k < a.length && k < q.length && a[k] === q[k]) k++; var s = Math.max(k / Math.max(a.length, q.length), (' ' + a).indexOf(' ' + l[i]) >= 0 ? .45 : 0) + ({ o: .12, s: .06, a: .06 }[p.kind] || 0) - i * .03 - n * .004; if (s > bs) { bs = s; best = p; } }); if (bs > .98) break; } return best; }
  var KIND = [[/cerpac|benzin|pumpu|pumpa|tankov|naft/, 'čerpacia'], [/nabija/, 'nabíjačka'], [/parkov/, 'parkovisko'], [/lekaren|lekarn/, 'lekáreň'], [/nemocnic/, 'nemocnica'], [/bankomat/, 'bankomat'], [/restaurac|najest|jedlo/, 'reštaurácia'], [/kaviar|kava\b|kavu/, 'kaviareň'], [/potravin|supermarket|obchod/, 'supermarket'], [/toalet|zachod|\bwc\b/, 'toaleta'], [/polici/, 'polícia'], [/hotel|ubytov/, 'hotel']];

  var R = [
    [/^(pomoc|co vies|prikazy|help)$/, function () { A.help(); }],
    [/^(prva|druha|tretia|stvrta|1|2|3|4)( trasa)?$|^trasa (cislo )?(1|2|3|jedna|dva|tri)$/, function (q) { return A.option(/druh|2|dva/.test(q) ? 1 : /tret|3|tri/.test(q) ? 2 : /stvrt|4/.test(q) ? 3 : 0); }],
    [/^(ina|ine|inu|zmen|dalsia|dalsie|other) ?(trasa|trasu|trasy|cesta|cestu|cesty|route|routes)?$|^(chcem|ukaz|najdi) (inu|ine) (trasu|trasy|cestu|cesty)$/, function () { A.others(); }],
    [/(skopir|kopir|copy).*(trasu|trasa|trasy|link|route)?/, function () { A.copy(); }],
    [/(posli|zdielaj|zdielat|share|send).*(kde som|poloh|pozici|position)/, function () { A.share('me'); }],
    [/(posli|zdielaj|zdielat|share|send).*(sms|sprav)/, function () { A.share('sms'); }],
    [/(posli|zdielaj|zdielat|share|send).*(chat|vers)/, function () { A.share('verso'); }],
    [/^(posli|zdielaj|zdielat|share|send)( (trasu|cestu|link|jazdu|ciel|route))?$/, function () { A.share(''); }],
    [/(k|ku|do) (autu|auta)$|^kde (mam|je) auto$/, function () { A.car(); }],
    [/^(pokracuj|pokracovat|donaviguj|donavigovat|go on|continue)/, function () { A.on(); }],
    [/^(ukonci|skonci|zrus|koniec|zastav|vypni|stop)( (navigaciu|navigacie|navigacia|navigovanie|trasu|navigation|route))?$/, function () { A.stop(); }],
    [/(zapni|vypni|stis|stlm).*(hlas|zvuk)|^(ticho|mute)$/, function (q) { A.voice(/zapni/.test(q)); }],
    [/iba hlas|len hlas|bez mapy|skry mapu|voice only/, function () { A.look('vo'); }],
    [/(tmav|noc|dark|night)/, function () { A.look('night'); }],
    [/(denn|svetl|ukaz mapu|zobraz mapu|\bday\b)/, function () { A.look('day'); }],
    [/(cela|celu|velka|velku|maximaliz).*(map|displ)|^maximalizuj$/, function () { A.max(); }],
    [/^(pribliz|zoom in)/, function () { A.zoom(1); }], [/^(oddial|zoom out)/, function () { A.zoom(-1); }],
    [/(kolko|kedy|cas|how long|when).*(este|zostava|pridem|prichod|budem|dojdem|ciel|arriv)?/, function () { A.eta(); }],
    [/^(nahlas|pozor|hlasim|report)/, function (q) { A.report(/cerven|vazn|nehod|zapch|zatvoren|zdrzan|red/.test(q) ? 'red' : /zelen|vytlk|dier|zla cesta|green/.test(q) ? 'green' : /oranz|hliadk|polici|prekazk|orange/.test(q) ? 'orange' : ''); }],
    [/^(peso|chodza|pesi|walk)( k cielu| do ciela)?$/, function () { A.foot(); }],
    [/(domov|go home)$/, function () { A.home(); }],
    [/^(start|naviguj|ideme|ideme na to|vyraz|spusti navigaciu|zacni navigaciu|go)$/, function () { A.start(); }],
    [/^(spat|back)$/, function () { A.back(); }]
  ];
  async function run(text) { var raw = String(text || '').trim(), q = V.norm(raw).replace(/^(verso|vi|ai|prosim|please|hej)\s+/, '').replace(/\s+(prosim|please)$/, ''); if (!q) return ''; var m, i, p;

    m = /^(?:(?:chod|chcem ist|chcem|podme|pojdeme|idem|ideme|naviguj|zmen trasu|zmen cestu|trasa|trasu|prejdi|prejazd|ist|go)\s+)*(?:cez|through|via)\s+(.{2,60})$/.exec(q) || /^(?:pridaj|chcem|sprav|urob)?\s*(?:medzizastavku|medzizastavka|zastavku|zastavka|zastav(?: sa)?|stop at)\s+(?:v |vo |na |pri |do |cez )?(.{2,60})$/.exec(q);
    if (m && !/^(navigac|trasu$)/.test(m[1])) { for (i = 0; i < KIND.length; i++) if (KIND[i][0].test(m[1])) { A.near(KIND[i][1]); return 'near'; } p = await where(m[1]); if (!p) { A.none(m[1]); return 'none'; } await A.via(p); return 'via'; }
    if (/^(oznac|ukazem|vyberiem).*(map|bod|miesto)|na mape$/.test(q)) { A.mark(); return 'mark'; }
    for (i = 0; i < R.length; i++) if (R[i][0].test(q) && !(i === 0 && q.length > 12)) { if (/^(naviguj|chod|trasa|cesta|podme)/.test(q) && /\b(do|na|ku?)\b/.test(q) && !/(domov|autu|auta)$/.test(q)) break; await R[i][1](q); return 'step ' + i; }
    for (i = 0; i < KIND.length; i++) if (KIND[i][0].test(q)) { A.near(KIND[i][1]); return 'near'; }

    m = /^(?:(?:naviguj|navigovat|navigacia|chod|trasa|trasu|cesta|cestu|podme|ideme|idem|chcem ist|chcem|ukaz|najdi|hladaj|kde je|find|go|navigate|ciel|zmen ciel)\s+)+(?:ma\s+)?(?:do |na |k |ku |ulica |to )?(.{2,60})$/.exec(q); p = await where(m ? m[1] : q); if (p && (m || p.exact)) { await A.goal(p, !!m); return 'goal'; }
    if (A.vi) return A.vi(raw); A.unknown(raw); return 'unknown'; }
  return { run: run, where: where, forms: forms };
};
