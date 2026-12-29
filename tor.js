// Tor der geschützten Seite (S-W33). Entschlüsselt paket.bin im Browser und übergibt die Dateien an sw.js.
(function () {
  'use strict';
  var RUNDEN = 600000, KOPF = 'NGP1', PAUSE_MS = 1000;
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ohne Sitzung */ } },
             del: function (k) { try { sessionStorage.removeItem(k); } catch (e) { /* ohne Sitzung */ } } };
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function ausHex(s) { var a = new Uint8Array(s.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(s.substr(i * 2, 2), 16); return a; }
  async function schluesselAusPasswort(pw, salz) {
    var roh = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: RUNDEN }, roh, 256));
  }
  async function entschluesseln(paket, schluesselRoh) {
    var kopf = new TextDecoder().decode(paket.subarray(0, 4));
    if (kopf !== KOPF || paket.length < 4 + 16 + 12 + 16) throw new Error('Paket beschädigt');
    var nonce = paket.subarray(20, 32), daten = paket.subarray(32);
    var key = await crypto.subtle.importKey('raw', schluesselRoh, 'AES-GCM', false, ['decrypt']);
    var klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce, additionalData: paket.subarray(0, 4) }, key, daten);
    var ds = new Blob([klar]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(ds).arrayBuffer());
  }
  function archivLesen(b) {
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength), i = 0, dateien = [];
    while (i < b.length) {
      var pl = dv.getUint16(i); i += 2;
      var pfad = new TextDecoder().decode(b.subarray(i, i + pl)); i += pl;
      var tl = dv.getUint8(i); i += 1;
      var typ = new TextDecoder().decode(b.subarray(i, i + tl)); i += tl;
      var n = dv.getUint32(i); i += 4;
      if (pfad.indexOf('..') >= 0 || pfad[0] === '/' || i + n > b.length) throw new Error('Paket beschädigt');
      dateien.push({ pfad: pfad, typ: typ, bytes: b.slice(i, i + n).buffer }); i += n;
    }
    return dateien;
  }
  async function swBereit() {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    var reg = await navigator.serviceWorker.ready;
    return reg.active;
  }
  function anSw(sw, nachricht, uebertragbar) {
    return new Promise(function (ok, nein) {
      var mc = new MessageChannel(), t = setTimeout(function () { nein(new Error('Dienst antwortet nicht')); }, 15000);
      mc.port1.onmessage = function (e) { clearTimeout(t); ok(e.data); };
      sw.postMessage(nachricht, [mc.port2].concat(uebertragbar || []));
    });
  }
  async function paketHolen() {
    var r = await fetch('/paket.bin', { cache: 'no-cache' });
    if (!r.ok) throw new Error('Paket fehlt');
    var p = new Uint8Array(await r.arrayBuffer());
    var kennung = hex(await crypto.subtle.digest('SHA-256', p)).slice(0, 16);
    return { paket: p, kennung: kennung };
  }
  async function oeffnen(paket, kennung, schluesselRoh, ziel) {
    var sw = await swBereit();
    var st = await anSw(sw, { art: 'status' });
    if (st.kennung !== kennung) {
      var dateien = archivLesen(await entschluesseln(paket, schluesselRoh));
      var buf = dateien.map(function (d) { return d.bytes; });
      var antwort = await anSw(sw, { art: 'ablegen', kennung: kennung, dateien: dateien }, buf);
      if (!antwort || antwort.ok !== true) throw new Error('Ablegen fehlgeschlagen');
    }
    ss.set('ng_key', hex(schluesselRoh)); ss.set('ng_kennung', kennung);
    // Schleifenschutz: nur schnelle Wiederholungen (unter 10 s) zählen; Direktaufrufe mit Abstand (Lesezeichen, getippte Adresse) nicht
    var jetzt = Date.now(), n = jetzt - parseInt(ss.get('ng_zeit') || '0', 10) > 10000 ? 0 : parseInt(ss.get('ng_versuch') || '0', 10);
    if (n >= 3) { ss.del('ng_versuch'); throw new Error('Seite lässt sich nicht öffnen'); }
    ss.set('ng_versuch', String(n + 1)); ss.set('ng_zeit', String(jetzt));
    // S-W81: gleiche Adresse mit Anker (Lesezeichen kaminabend/#7) wäre nur ein Sprung im Dokument, darum neu laden
    if (new URL(ziel, location.href).href === location.href) location.reload(); else location.replace(ziel);
  }
  var NG = { schluesselAusPasswort: schluesselAusPasswort, entschluesseln: entschluesseln, archivLesen: archivLesen, paketHolen: paketHolen, oeffnen: oeffnen };
  window.NG = NG;

  var ziel = location.pathname + location.search + location.hash;
  var meldung = document.getElementById('meldung'), knopf = document.getElementById('knopf'), feld = document.getElementById('passwort');
  function zeige(t) { meldung.textContent = t; }
  async function autoStart() {
    var k = ss.get('ng_key'), kennung = ss.get('ng_kennung');
    if (!k || !kennung) return;
    try {
      var p = await paketHolen();
      if (p.kennung !== kennung) { ss.del('ng_key'); ss.del('ng_kennung'); return; }
      await oeffnen(p.paket, p.kennung, ausHex(k), ziel);
    } catch (e) { ss.del('ng_key'); zeige('Bitte Passwort erneut eingeben.'); }
  }
  document.getElementById('formular').addEventListener('submit', async function (ev) {
    ev.preventDefault(); if (knopf.disabled) return;
    var pw = feld.value; knopf.disabled = true; zeige('');
    var start = Date.now();
    try {
      if (pw.length < 1 || pw.length > 500) throw new Error('falsch');
      var p = await paketHolen();
      var schluessel = await schluesselAusPasswort(pw, p.paket.subarray(4, 20));
      await entschluesseln(p.paket, schluessel); // prüft das Passwort
      ss.del('ng_versuch');
      await oeffnen(p.paket, p.kennung, schluessel, ziel);
    } catch (e) {
      zeige(e && /beschädigt|fehlt/.test(e.message) ? 'Das Paket ist beschädigt. Bitte später erneut versuchen.' : 'Passwort falsch.');
      var rest = PAUSE_MS - (Date.now() - start);
      setTimeout(function () { knopf.disabled = false; feld.select(); }, Math.max(rest, 0));
      return;
    }
  });
  autoStart();
})();
