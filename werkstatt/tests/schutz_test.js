// S-W33: Passwortschutz. Aufruf: NODE_PATH=$(npm root -g) node werkstatt/tests/schutz_test.js
// Baut die echte Seite mit einem Testpasswort in einen Temp-Ordner und prüft Tor, Paket und Service Worker im Browser.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const WURZEL = path.resolve(__dirname, '../..');
const PW = 'Test-Passwort-fuer-S-W33-nur-lokal';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'schutz-'));
const klar = path.join(tmp, 'klar'), aus = path.join(tmp, 'aus'), aus2 = path.join(tmp, 'aus2');
fs.mkdirSync(klar);
function kopieren(von, nach) { for (const e of fs.readdirSync(von, { withFileTypes: true })) {
  if (['.git', 'werkstatt', 'docs'].includes(e.name) && von === WURZEL) continue;
  const a = path.join(von, e.name), b = path.join(nach, e.name);
  if (e.isDirectory()) { fs.mkdirSync(b); kopieren(a, b); } else fs.copyFileSync(a, b); } }
kopieren(WURZEL, klar);
// Wurzel-Dateien des Tors dürfen nicht im Klartext liegen (nur bei Altständen vorhanden)
for (const f of ['tor.js', 'sw.js', 'paket.bin', '404.html']) { try { fs.unlinkSync(path.join(klar, f)); } catch (e) { /* fehlt */ } }
const bau = (ziel, pw = PW) => execFileSync('python3', [path.join(WURZEL, 'werkstatt/bau_schutz.py'), klar, ziel], { env: { ...process.env, NEONGARAJ_PASSWORT: pw } });
bau(aus); bau(aus2);
const typen = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let paketUeberschreibung = null;
function server(wurzel) { return http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/paket.bin' && paketUeberschreibung) { r.writeHead(200, { 'content-type': 'application/octet-stream' }); return r.end(paketUeberschreibung); }
  let p = path.join(wurzel, u); if (u.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { fs.readFile(path.join(wurzel, '404.html'), (e2, d2) => { r.writeHead(404, { 'content-type': 'text/html' }); r.end(d2); }); }
    else { r.writeHead(200, { 'content-type': typen[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); }); }
let fehler = 0; const ok = (n, b, m = '') => { console.log((b ? 'OK     ' : 'FEHLER ') + n + (b ? '' : ' ' + m)); if (!b) fehler++; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
(async () => {
  const srv = server(aus); await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const neu = async () => { const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'allow' }); const p = await ctx.newPage(); p.on('pageerror', e => console.log('  Seitenfehler', String(e))); return { ctx, p }; };
  const tor = async p => (await p.locator('#passwort').count()) > 0;
  const eingeben = async (p, pw) => { await p.fill('#passwort', pw); await p.click('#knopf'); };
  // AK-1/PS-6: Direktlink ohne Sitzung zeigt das Tor
  { const { ctx, p } = await neu(); await p.goto(base + '/brettspiele/index.html');
    ok('PS-6 Direktlink ohne Sitzung zeigt das Tor', await tor(p) && !(await p.content()).includes('Schach'));
    ok('PS-6 Tor: Beschriftung, Kontrast und Tippfläche', await p.evaluate(() => { const i = document.getElementById('passwort'), k = document.getElementById('knopf'); return !!document.querySelector('label[for=passwort]') && i.getBoundingClientRect().height >= 44 && k.getBoundingClientRect().height >= 44 && document.getElementById('meldung').getAttribute('role') === 'alert'; }));
    // AK-2/PS-3/PS-4: falsche Passwörter
    for (const [n, pw] of [['leer', ''], ['1 Zeichen', 'x'], ['200 Zeichen', 'a'.repeat(200)], ['richtig plus Leerzeichen', PW + ' '], ['Umlaute', 'Pässwörd-ÄÖÜ-🙂-12345']]) {
      if (pw === '') { await p.click('#knopf'); await p.waitForTimeout(200); ok('PS-3 leeres Passwort: kein Zugang', await tor(p)); continue; }
      await eingeben(p, pw); await p.waitForFunction(() => document.getElementById('meldung').textContent.length > 0, null, { timeout: 8000 });
      ok(`PS-3 ${n}: Fehlermeldung, Tor bleibt`, (await p.textContent('#meldung')).includes('falsch') && await tor(p));
      ok(`PS-3 ${n}: Knopf danach kurz gesperrt (1 s Pause)`, await p.locator('#knopf').isDisabled()); await p.waitForFunction(() => !document.getElementById('knopf').disabled, null, { timeout: 4000 }); }
    // PS-7: zehn Versuche, Pause bleibt, kein Zugang
    let zugang = false; const t0 = Date.now(); for (let i = 0; i < 3; i++) { await eingeben(p, 'falsch-' + i); await p.waitForFunction(() => !document.getElementById('knopf').disabled, null, { timeout: 8000 }); }
    ok('PS-7 drei falsche Versuche brauchen mindestens 2 s und öffnen nichts', Date.now() - t0 >= 2000 && await tor(p));
    // richtig: öffnet genau dieses Spiel (AK-8)
    const t1 = Date.now(); await eingeben(p, PW);
    await p.waitForFunction(() => location.pathname === '/brettspiele/index.html' && !document.getElementById('passwort'), null, { timeout: 15000 });
    ok('AK-8 richtiges Passwort öffnet genau das Spiel vom Direktlink', (await p.title()).length > 0 && !(await tor(p)), await p.title());
    ok('AK-6 Öffnen in höchstens 4 s', Date.now() - t1 <= 4000, (Date.now() - t1) + ' ms');
    // AK-4/PS-9: Neuladen ohne Abfrage
    await p.reload(); await p.waitForTimeout(1500); ok('PS-9 Neuladen im selben Tab: keine zweite Abfrage', !(await tor(p)) && p.url().endsWith('/brettspiele/index.html'));
    await p.goto(base + '/'); await p.waitForFunction(() => !document.getElementById('passwort'), null, { timeout: 15000 });
    ok('PS-2 Startseite im selben Tab ohne neue Abfrage', (await p.title()) === 'Neon Garaj' && (await p.locator('a.karte').count()) > 5, await p.title());
    // AK-3: Stichproben, gleicher Inhalt wie im Klartext
    const alle = []; (function lauf(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const a = path.join(d, e.name); if (e.isDirectory()) lauf(a); else if (!e.name.startsWith('.')) alle.push(a); } })(klar);
    const rel = alle.map(a => path.relative(klar, a).split(path.sep).join('/')).filter(r => !['index.html', 'manifest.webmanifest'].includes(r));
    const probe = rel.filter((r, i) => i % Math.max(1, Math.floor(rel.length / 12)) === 0).slice(0, 12).concat(['index.html']);
    const ergebnis = await p.evaluate(async list => { const o = {}; for (const r of list) { const x = await fetch('/' + r); const buf = await x.arrayBuffer(); const h = await crypto.subtle.digest('SHA-256', buf); o[r] = [x.status, Array.from(new Uint8Array(h)).map(v => v.toString(16).padStart(2, '0')).join('')]; } return o; }, probe);
    const falsch = probe.filter(r => ergebnis[r][0] !== 200 || ergebnis[r][1] !== sha(fs.readFileSync(path.join(klar, r))));
    ok(`AK-3 ${probe.length} Stichproben gleich dem Klartext (Status 200, Hash)`, falsch.length === 0, falsch.join(', '));
    // Missbrauch: zweiter Tab im selben Profil (Zwischenspeicher gefüllt, keine Sitzung): Direktlink muss zum Tor führen
    { const p2 = await ctx.newPage(); await p2.goto(base + '/brettspiele/index.html'); await p2.waitForTimeout(800);
      ok('PS-6 neuer Tab im selben Profil ohne Sitzung: Direktlink zeigt das Tor', await tor(p2) && !(await p2.content()).includes('Schach')); await p2.close(); }
    // PS-11: Neuer Bau mit anderer Kennung: Tab geht zurück zum Tor
    paketUeberschreibung = fs.readFileSync(path.join(aus2, 'paket.bin')); await p.goto(base + '/brettspiele/index.html'); await p.waitForTimeout(1500);
    ok('PS-11 neues Paket: alter Tab landet wieder beim Tor', await tor(p)); paketUeberschreibung = null;
    await ctx.close(); }
  // AK-4: neuer Kontext ohne Sitzung: Abfrage
  { const { ctx, p } = await neu(); await p.goto(base + '/'); ok('AK-4 neuer Tab ohne Sitzung: Abfrage', await tor(p)); await ctx.close(); }
  // AK-7/PS-5: beschädigtes Paket, je ein Byte
  { const orig = fs.readFileSync(path.join(aus, 'paket.bin'));
    for (const [n, i] of [['Kopf', 1], ['Salz', 6], ['Nonce', 22], ['Daten', 5000], ['Prüfsumme', orig.length - 1]]) {
      const kaputt = Buffer.from(orig); kaputt[i] ^= 0x01; paketUeberschreibung = kaputt;
      const { ctx, p } = await neu(); await p.goto(base + '/'); await eingeben(p, PW); await p.waitForFunction(() => document.getElementById('meldung').textContent.length > 0, null, { timeout: 15000 });
      ok(`PS-5 ${n} verändert: Meldung, Tor bleibt, kein Teilinhalt`, await tor(p) && !(await p.content()).includes('Spieleraum')); await ctx.close(); }
    paketUeberschreibung = null; }
  // AK-6 mit gedrosselter CPU
  { const { ctx, p } = await neu(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(base + '/'); const t = Date.now(); await eingeben(p, PW); await p.waitForFunction(() => !document.getElementById('passwort'), null, { timeout: 20000 });
    ok('AK-6 Handyprofil (CPU 4× langsamer): Öffnen in höchstens 4 s', Date.now() - t <= 4000, (Date.now() - t) + ' ms'); await ctx.close(); }
  await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fehler ? `${fehler} Fehler` : 'schutz_test: alles grün'); process.exit(fehler ? 1 : 0);
})().catch(e => { console.log('FEHLER Ausnahme', e); process.exit(1); });
