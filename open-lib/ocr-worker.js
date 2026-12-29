// VERSO · reads the text of a picture inside this browser. Tesseract OCR (Apache-2.0), tesseract.js-core 7.0.0 (Apache-2.0), model slk of tessdata_fast (Apache-2.0)
var M = null, A = null;
function get(u) { return fetch('/open-lib/' + u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (b) { var x = new Uint8Array(b); return x[0] === 31 && x[1] === 139 ? new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (y) { return new Uint8Array(y); }) : x; }); }
function start() {
  if (A) return Promise.resolve();
  var simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])), n = 'ocr-7.0.0-' + (simd ? 'simd' : 'base');
  if (!self.TesseractCore) importScripts('/open-lib/' + n + '.js');
  return Promise.all([get(n + '.wasm.gz'), get('ocr-slk-1.gz')]).then(function (r) { return TesseractCore({ wasmBinary: r[0], print: function () {}, printErr: function () {} }).then(function (m) { M = m; M.FS.writeFile('slk.traineddata', r[1]); var a = new M.TessBaseAPI(); if (a.Init(null, 'slk', 1)) throw new Error('init'); A = a; }); });
}
self.onmessage = function (e) { start().then(function () { M.FS.writeFile('/input', new Uint8Array(e.data.img)); var read = function (m) { A.SetPageSegMode(m); A.SetImageFile(); var t = A.GetTSVText(0); A.Clear(); return t; }, n = function (t) { return t.split('\n').filter(function (l) { return l[0] === '5' && (l.split('\t')[11] || '').trim().length > 1; }).length; }, t = read(4); if (n(t) < 18) { var u = read(6); if (n(u) > n(t)) t = u; } M.FS.unlink('/input'); self.postMessage({ t: t }); }).catch(function (x) { self.postMessage({ err: String((x && x.message) || x) }); }); };
