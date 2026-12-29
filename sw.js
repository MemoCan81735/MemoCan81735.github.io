// Service Worker der geschützten Seite (S-W33): liefert die entschlüsselten Dateien aus der Cache API aus.
'use strict';
var CACHE = 'ng-karte', MARKE = '/__ng/kennung';
var EIGENE = ['/tor.js', '/sw.js', '/paket.bin', '/404.html'];
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
async function kennung() {
  var c = await caches.open(CACHE), r = await c.match(MARKE);
  return r ? await r.text() : null;
}
self.addEventListener('message', function (e) {
  var d = e.data || [], port = e.ports && e.ports[0];
  e.waitUntil((async function () {
    if (d.art === 'status') { port.postMessage({ kennung: await kennung() }); return; }
    if (d.art === 'sperren') { await caches.delete(CACHE); port.postMessage({ ok: true }); return; }
    if (d.art === 'ablegen') {
      await caches.delete(CACHE);
      var c = await caches.open(CACHE);
      for (var f of d.dateien) {
        await c.put('/__ng/' + f.pfad, new Response(f.bytes, { headers: { 'content-type': f.typ } }));
      }
      await c.put(MARKE, new Response(d.kennung));
      port.postMessage({ ok: true });
    }
  })());
});
function pfadVon(url) {
  var p = decodeURIComponent(url.pathname);
  if (p.charAt(p.length - 1) === '/') p += 'index.html';
  return p;
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var p = pfadVon(url);
  if (EIGENE.indexOf(p) >= 0) return;
  e.respondWith((async function () {
    var c = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      // Nur aus der Seite heraus (gleicher Ursprung als Verweis); Direktlinks gehen zum Tor.
      var ref = req.referrer || '';
      if (ref.indexOf(self.location.origin + '/') !== 0) return fetch(req);
    }
    var r = await c.match('/__ng/' + p.slice(1));
    if (!r && req.mode === 'navigate' && !/\.[a-z0-9]+$/i.test(p)) {
      // Verzeichnis ohne Schrägstrich: wie GitHub Pages zum Verzeichnis mit Schrägstrich, sonst stimmen relative Verweise nicht
      if (await c.match('/__ng/' + p.slice(1) + '/index.html')) return Response.redirect(url.pathname + '/' + url.search, 301);
    }
    return r || fetch(req);
  })());
});
