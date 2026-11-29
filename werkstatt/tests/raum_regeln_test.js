// S-W29 Umbau (AR-1 bis AR-6): Regeln, Computer, Zufall und Uhrzeit des Spieleraums ohne Browser prüfen.
// Aufruf: node werkstatt/tests/raum_regeln_test.js [Ordner]
const fs = require('fs'), path = require('path');
const wurzel = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
let fehler = 0; const ok = (n, b, m = '') => { console.log((b ? 'OK     ' : 'FEHLER ') + n + (b ? '' : ' ' + m)); if (!b) fehler++; };
function lade(datei) {
  const f = path.join(wurzel, 'raum', datei);
  if (!fs.existsSync(f)) return null;
  const win = {}; new Function('window', fs.readFileSync(f, 'utf8'))(win); return win;
}
const Q = (lade('quellen.js') || {}).Raumquellen, R = (lade('tischregeln.js') || {}).Tischregeln;
const Chess = require(path.join(wurzel, 'brettspiele/lib/chess.js')).Chess;
ok('raum_regeln_laden: quellen.js und tischregeln.js laden ohne Browser', !!Q && !!R);
if (Q && R) {
  // AR-4: Wanduhr rechnet aus einem hineingereichten Datum
  const w = Q.zeigerWinkel(new Date(2026, 0, 1, 3, 0, 0));
  ok('raum_regeln_uhr: 3:00:00 = Stunde 90°, Minute 0°, Sekunde 0°', w.std === 90 && w.min === 0 && w.sek === 0, JSON.stringify(w));
  const w2 = Q.zeigerWinkel(new Date(2026, 0, 1, 12, 30, 0));
  ok('raum_regeln_uhr: 12:30:00 = Stunde 15°, Minute 180° (12 Uhr = 0°)', w2.std === 15 && w2.min === 180, JSON.stringify(w2));
  const w3 = Q.zeigerWinkel(new Date(2026, 0, 1, 18, 0, 30));
  ok('raum_regeln_uhr: 18:00:30 = Sekunde 180°, Minute 3°, Stunde 180,25°', w3.sek === 180 && w3.min === 3 && Math.abs(w3.std - 180.25) < 1e-9, JSON.stringify(w3));
  // AR-1/2: Zufallsquellen
  const mal = Array.from({ length: 300 }, () => Q.wurf());
  ok('raum_regeln_wurf: 300 Würfe, nur Zahlen 1 bis 6, alle sechs Augen kommen vor', mal.every(([a, b]) => a >= 1 && a <= 6 && b >= 1 && b <= 6 && Number.isInteger(a) && Number.isInteger(b)) && new Set(mal.flat()).size === 6);
  ok('raum_regeln_waehle: Auswahl aus einer Liste, nie außerhalb', Array.from({ length: 200 }, () => Q.waehle(['a', 'b', 'c'])).every(x => 'abc'.includes(x)));
  ok('raum_regeln_jetzt: jetzt() liefert ein Datum', Q.jetzt() instanceof Date);

  // AR-5: Tic Tac Toe
  const T = R.ttt; let s = T.start();
  ok('raum_regeln_ttt: Start hat 9 Züge, Kreuz (0) beginnt', T.zuege(s).length === 9 && s.dran === 0);
  for (const id of [0, 3, 1, 4, 2]) s = T.ziehe(s, { id });
  ok('raum_regeln_ttt: Kreuz gewinnt mit der oberen Reihe, danach keine Züge', s.ende && s.sieger === 0 && T.zuege(s).length === 0, JSON.stringify(s));
  let r = T.start(); for (const id of [0, 1, 2, 4, 3, 5, 7, 6, 8]) r = T.ziehe(r, { id });
  ok('raum_regeln_ttt: volles Brett ohne Dreierreihe = Remis', r.ende && r.sieger === null, JSON.stringify(r));
  // AR-5: Vier gewinnt
  const V = R.vier; let v = V.start();
  ok('raum_regeln_vier: Start hat 7 Spalten', V.zuege(v).length === 7);
  for (let i = 0; i < 6; i++) { const z = V.zuege(v).find(m => m.id === 3); v = V.ziehe(v, z); }
  ok('raum_regeln_vier: nach 6 Steinen ist Spalte 3 voll (6 Züge übrig), Steine liegen unten zuerst', V.zuege(v).length === 6 && v.c[3] !== null && v.c[3 + 7 * 5] !== null);
  v = V.start(); for (const sp of [0, 0, 1, 1, 2, 2, 3]) v = V.ziehe(v, V.zuege(v).find(m => m.id === sp));
  ok('raum_regeln_vier: Rot gewinnt mit vier in der unteren Reihe', v.ende && v.sieger === 0, JSON.stringify({ ende: v.ende, sieger: v.sieger }));
  // AR-5: Reversi
  const Rv = R.reversi; let x = Rv.start();
  ok('raum_regeln_reversi: Start hat 4 Züge für Schwarz', Rv.zuege(x).length === 4 && x.dran === 0);
  const z0 = Rv.zuege(x)[0]; x = Rv.ziehe(x, z0);
  ok('raum_regeln_reversi: erster Zug dreht genau einen Stein, Weiß ist dran', z0.dreht.length === 1 && x.dran === 1 && x.c.filter(c => c === 0).length === 4);
  // Reversi: Aussetzen, Spielende, Gewinner; Vier gewinnt: volles Brett
  {
    const c = Array(64).fill(null); c[0] = 1; c[1] = 0; // Schwarz (0) kann nichts setzen? Schwarz hat keinen Zug, Weiß schon (Feld 2 dreht Feld 1)
    const st = { c, dran: 0, ende: false, sieger: null };
    const z = Rv.zuege(st);
    ok('raum_regeln_reversi: ohne Zug für Schwarz bleibt nur "aussetzen"', z.length === 1 && z[0].aussetzen === true, JSON.stringify(z));
    const n = Rv.ziehe(st, z[0]);
    ok('raum_regeln_reversi: Aussetzen ändert das Brett nicht, Weiß ist dran, Spiel läuft', n.dran === 1 && n.c.every((x, i) => x === c[i]) && !n.ende, JSON.stringify(n.dran));
    const voll = Array(64).fill(0); voll[63] = 1;
    const ende = Rv.ziehe({ c: voll.map((x, i) => i === 62 ? null : x), dran: 1, ende: false, sieger: null }, { aussetzen: true });
    ok('raum_regeln_reversi: kein Zug für beide = Ende, Mehrheit gewinnt (Schwarz)', ende.ende && ende.sieger === 0, JSON.stringify(ende.sieger));
    ok('raum_regeln_reversi: bewerte ist für die Startstellung ausgeglichen (0 = kein Vorteil)', Math.abs(Rv.bewerte(Rv.start())) <= 3, String(Rv.bewerte(Rv.start())));
    // volles Brett ohne Viererreihe (Muster: Farbe = ((Reihe / 2) + Spalte) mod 2), letzter freier Platz oben rechts
    const muster = []; for (let r = 0; r < 6; r++) for (let sp = 0; sp < 7; sp++) muster.push(((r >> 1) + sp) % 2);
    const fast = muster.slice(); fast[41] = null;
    const letzter = V.zuege({ c: fast, dran: muster[41], ende: false, sieger: null });
    const fertig = V.ziehe({ c: fast, dran: muster[41], ende: false, sieger: null }, letzter[0]);
    ok('raum_regeln_vier: volles Brett ohne Viererreihe = Remis (Ende, kein Sieger)', letzter.length === 1 && fertig.ende && fertig.sieger === null, JSON.stringify(fertig.sieger));
    const hoch = V.zuege(V.ziehe(V.start(), V.zuege(V.start()).find(m => m.id === 0))).find(m => m.id === 0);
    ok('raum_regeln_vier: zweiter Stein in derselben Spalte liegt eine Reihe höher (Zelle 7)', hoch.zelle === 7, JSON.stringify(hoch));
  }
  // AR-2/6: Computer mit hineingereichter Zufallsquelle
  const sieg = { c: [0, 0, null, 1, 1, null, null, null, null], dran: 1, ende: false, sieger: null };
  const a1 = R.besterZug(T, sieg, a => a[0]), a2 = R.besterZug(T, sieg, a => a[a.length - 1]);
  ok('raum_regeln_computer: Tic Tac Toe: Kreis gewinnt in 1 (Feld 5), unabhängig von der Zufallsquelle', a1.id === 5 && a2.id === 5, JSON.stringify([a1, a2]));
  const block = { c: [0, 0, null, null, 1, null, null, null, null], dran: 1, ende: false, sieger: null };
  const b1 = R.besterZug(T, block, a => a[0]);
  ok('raum_regeln_computer: Tic Tac Toe: Kreis blockt die Reihe (Feld 2)', b1.id === 2, JSON.stringify(b1));
  const liste = []; R.besterZug(T, T.start(), a => { liste.push(a.length); return a[0]; });
  ok('raum_regeln_computer: bei gleich guten Zügen wird die Zufallsquelle gefragt (Liste mit mehreren Zügen)', liste.length === 1 && liste[0] > 1, JSON.stringify(liste));
  // AR-6: Schach-Computer
  const FEN = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
  const zuege = [0, 0.5, 0.999].map(f => R.schachZug(Chess, FEN, () => f));
  ok('raum_regeln_schach: Matt in 1 (Ra8#) für jede Zufallszahl', zuege.every(m => m && m.san === 'Ra8#'), JSON.stringify(zuege.map(m => m && m.san)));
  const start = new Chess(); const m1 = R.schachZug(Chess, start.fen().replace(' w ', ' b '), () => 0.5);
  ok('raum_regeln_schach: aus der Ausgangsstellung gibt es einen legalen Zug für Schwarz', !!m1 && m1.color === 'b');
  const matt = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  ok('raum_regeln_schach: ohne legalen Zug (Matt) kommt null', R.schachZug(Chess, matt.fen(), () => 0.5) === null);
}
// S-W31: Blickwinkel am Spieltisch frei drehen (reine Rechnung ohne Browser)
{
  const A = (lade('ansicht.js') || {}).Raumansicht;
  ok('raum_ansicht_laden: ansicht.js lädt ohne Browser', !!A);
  if (A) {
    const n = A.neu(), r0 = A.richtung(52, n);
    ok('raum_ansicht_beste: Start = beste Ansicht: Richtung wie bisher (cos 52°, sin 52°, 0)', Math.abs(r0[0] - Math.cos(52 * Math.PI / 180)) < 1e-9 && Math.abs(r0[1] - Math.sin(52 * Math.PI / 180)) < 1e-9 && Math.abs(r0[2]) < 1e-9, JSON.stringify(r0));
    const d = A.ziehe(n, 100, 0, 52);
    ok('raum_ansicht_gier: Ziehen nach rechts dreht um die Hochachse, Neigung bleibt', d.gier !== 0 && d.neigung === 0 && Math.abs(A.winkel(52, d) - 52) < 1e-9, JSON.stringify(d));
    const rd = A.richtung(52, d);
    ok('raum_ansicht_einheit: gedrehte Richtung hat Länge 1 und gleiche Höhe (y)', Math.abs(Math.hypot(...rd) - 1) < 1e-9 && Math.abs(rd[1] - r0[1]) < 1e-9, JSON.stringify(rd));
    const voll = A.ziehe(n, 360 / 0.006 * (Math.PI / 180) * 1, 0, 52);
    ok('raum_ansicht_umlauf: eine volle Umdrehung zeigt wieder die beste Richtung (frei drehbar, kein Anschlag)', Math.abs(A.richtung(52, voll)[0] - r0[0]) < 1e-6 && Math.abs(A.richtung(52, voll)[2] - r0[2]) < 1e-6, JSON.stringify(voll));
    ok('raum_ansicht_grenze_oben: extremes Ziehen nach unten stoppt bei höchstens 86°', A.winkel(52, A.ziehe(n, 0, 1e6, 52)) === 86 && A.winkel(16, A.ziehe(n, 0, 1e6, 16)) === 86);
    ok('raum_ansicht_grenze_unten: extremes Ziehen nach oben stoppt bei mindestens 15°', A.winkel(52, A.ziehe(n, 0, -1e6, 52)) === 15 && A.winkel(16, A.ziehe(n, 0, -1e6, 16)) === 15);
    ok('raum_ansicht_null: Ziehen um 0 Pixel ändert nichts', JSON.stringify(A.ziehe(n, 0, 0, 52)) === JSON.stringify(n));
    ok('raum_ansicht_totzone: unter 10 Pixeln Weg gilt als Antippen, ab 10 als Drehen', !A.istDrehen(0) && !A.istDrehen(9.9) && A.istDrehen(10) && A.istDrehen(300));
    const zwei = A.ziehe(A.ziehe(n, 30, 20, 52), 30, 20, 52), eins = A.ziehe(n, 60, 40, 52);
    let viele = n; for (let i = 0; i < 10000; i++) viele = A.ziehe(viele, 3, 2, 52);
    const bad = A.ziehe(A.ziehe(n, NaN, 5, 52), Infinity, 1e300, 52);
    ok('raum_ansicht_endlich: 10000 kleine Züge, NaN, Infinity und 1e300 lassen alle Winkel endlich', Number.isFinite(viele.gier) && Number.isFinite(viele.neigung) && A.winkel(52, viele) <= 86 && Number.isFinite(bad.gier) && Number.isFinite(bad.neigung) && Number.isFinite(A.winkel(52, bad)), JSON.stringify([viele, bad]));
    ok('raum_ansicht_wiederholbar: zweimal 30/20 Pixel = einmal 60/40 Pixel', Math.abs(zwei.gier - eins.gier) < 1e-9 && Math.abs(zwei.neigung - eins.neigung) < 1e-9, JSON.stringify([zwei, eins]));
    ok('raum_ansicht_zurueck: neu() liefert wieder die beste Ansicht, unabhängig von vorherigem Ziehen', JSON.stringify(A.neu()) === JSON.stringify({ gier: 0, neigung: 0 }));
  }
}
process.exit(fehler ? 1 : 0);
