// Regeln und Computer der Tischspiele im Spieleraum (Control und Entity, ohne three.js und ohne Zeit oder Zufall, R-01, R-02).
// Zustand je Spiel: { c: Felder, dran: 0|1, ende, sieger }; Zufall kommt als Funktion hinein (aus raum/quellen.js).
(function () {
  // Tic Tac Toe: 3 × 3, Kreuz (0, du) gegen Kreis (1)
  const ttt = (function () {
    const LINIEN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const ende = c => { for (const [a, b, d] of LINIEN) if (c[a] !== null && c[a] === c[b] && c[a] === c[d]) return c[a]; return c.every(x => x !== null) ? 'remis' : null; };
    return {
      tiefe: 9,
      start: () => ({ c: Array(9).fill(null), dran: 0, ende: false, sieger: null }),
      zuege: s => s.ende ? [] : s.c.map((x, i) => x === null ? { id: i } : null).filter(Boolean),
      ziehe(s, m) {
        const c = s.c.slice(); c[m.id] = s.dran;
        const e = ende(c);
        return { c, dran: 1 - s.dran, ende: e !== null, sieger: e === 'remis' ? null : e };
      },
      bewerte: () => 0
    };
  })();

  // Vier gewinnt: 7 Spalten × 6 Reihen, Rot (0, du) gegen Gelb (1); Reihe 0 ist unten
  const vier = (function () {
    const SP = 7, RE = 6;
    const zelle = (r, c) => r * SP + c;
    function sieger(c) {
      for (let r = 0; r < RE; r++) for (let s = 0; s < SP; s++) {
        const x = c[zelle(r, s)]; if (x === null) continue;
        for (const [dr, ds] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          let k = 1; while (k < 4) { const rr = r + dr * k, ss = s + ds * k; if (rr >= RE || ss < 0 || ss >= SP || c[zelle(rr, ss)] !== x) break; k++; }
          if (k === 4) return x;
        }
      }
      return c.every(x => x !== null) ? 'remis' : null;
    }
    function fensterWert(c) { // Viererfenster bewerten, aus Sicht von Spieler 0
      let w = 0;
      const zaehle = zellen => { let a = 0, b = 0; for (const i of zellen) { if (c[i] === 0) a++; else if (c[i] === 1) b++; } if (a && b) return 0; return a === 3 ? 50 : a === 2 ? 8 : b === 3 ? -60 : b === 2 ? -8 : 0; };
      for (let r = 0; r < RE; r++) for (let s = 0; s < SP; s++) for (const [dr, ds] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const rr = r + dr * 3, ss = s + ds * 3; if (rr >= RE || ss < 0 || ss >= SP) continue;
        w += zaehle([0, 1, 2, 3].map(k => zelle(r + dr * k, s + ds * k)));
      }
      for (let r = 0; r < RE; r++) { const x = c[zelle(r, 3)]; if (x === 0) w += 6; else if (x === 1) w -= 6; }
      return w;
    }
    return {
      tiefe: 5,
      start: () => ({ c: Array(SP * RE).fill(null), dran: 0, ende: false, sieger: null }),
      zuege(s) {
        if (s.ende) return [];
        const z = [];
        for (const sp of [3, 2, 4, 1, 5, 0, 6]) for (let r = 0; r < RE; r++) if (s.c[zelle(r, sp)] === null) { z.push({ id: sp, zelle: zelle(r, sp) }); break; }
        return z;
      },
      ziehe(s, m) {
        const c = s.c.slice(); c[m.zelle] = s.dran;
        const e = sieger(c);
        return { c, dran: 1 - s.dran, ende: e !== null, sieger: e === 'remis' ? null : e };
      },
      bewerte: s => fensterWert(s.c)
    };
  })();

  // Reversi: 8 × 8, Schwarz (0, du) beginnt, eingeschlossene Steine werden umgedreht
  const reversi = (function () {
    const RICHT = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    const GEWICHT = [100, -20, 10, 5, 5, 10, -20, 100, -20, -40, -2, -2, -2, -2, -40, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
      5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -40, -2, -2, -2, -2, -40, -20, 100, -20, 10, 5, 5, 10, -20, 100];
    function dreht(c, i, sp) {
      if (c[i] !== null) return [];
      const r0 = Math.floor(i / 8), s0 = i % 8, alle = [];
      for (const [dr, ds] of RICHT) {
        const reihe = []; let r = r0 + dr, s = s0 + ds;
        while (r >= 0 && r < 8 && s >= 0 && s < 8 && c[r * 8 + s] === 1 - sp) { reihe.push(r * 8 + s); r += dr; s += ds; }
        if (reihe.length && r >= 0 && r < 8 && s >= 0 && s < 8 && c[r * 8 + s] === sp) alle.push(...reihe);
      }
      return alle;
    }
    const moeglich = (c, sp) => c.map((x, i) => { const d = dreht(c, i, sp); return d.length ? { id: i, dreht: d } : null; }).filter(Boolean);
    const zaehlen = c => [c.filter(x => x === 0).length, c.filter(x => x === 1).length];
    return {
      tiefe: 4, zaehlen,
      start() { const c = Array(64).fill(null); c[27] = 1; c[28] = 0; c[35] = 0; c[36] = 1; return { c, dran: 0, ende: false, sieger: null }; },
      zuege(s) {
        if (s.ende) return [];
        const z = moeglich(s.c, s.dran);
        return z.length ? z : [{ id: 'aussetzen', aussetzen: true }];
      },
      ziehe(s, m) {
        const c = s.c.slice();
        if (!m.aussetzen) { c[m.id] = s.dran; m.dreht.forEach(i => { c[i] = s.dran; }); }
        const dran = 1 - s.dran;
        const fertig = !moeglich(c, dran).length && !moeglich(c, s.dran).length;
        const [a, b] = zaehlen(c);
        return { c, dran, ende: fertig, sieger: fertig ? (a > b ? 0 : b > a ? 1 : null) : null };
      },
      bewerte: s => s.c.reduce((w, x, i) => w + (x === 0 ? GEWICHT[i] : x === 1 ? -GEWICHT[i] : 0), 0) + (moeglich(s.c, 0).length - moeglich(s.c, 1).length) * 3
    };
  })();

  // Alpha-Beta-Suche über die reinen Regeln eines Spiels; unter gleich guten Zügen wählt `waehle` (Zufall von außen)
  function suche(r, s, tiefe, a, b) {
    if (s.ende) return s.sieger === 0 ? 1e6 + tiefe : s.sieger === 1 ? -1e6 - tiefe : 0;
    if (tiefe === 0) return r.bewerte(s);
    const max = s.dran === 0;
    let best = max ? -Infinity : Infinity;
    for (const m of r.zuege(s)) {
      const v = suche(r, r.ziehe(s, m), tiefe - 1, a, b);
      if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
      if (b <= a) break;
    }
    return best;
  }
  function besterZug(r, s, waehle) {
    const max = s.dran === 0; let best = [], wert = max ? -Infinity : Infinity;
    for (const m of r.zuege(s)) {
      const v = suche(r, r.ziehe(s, m), r.tiefe - 1, -Infinity, Infinity);
      if (max ? v > wert : v < wert) { wert = v; best = [m]; } else if (v === wert) best.push(m);
    }
    return best.length ? waehle(best) : null;
  }

  // Schach-Computer (Regeln liefert chess.js, hier als Klasse hineingereicht): zwei Halbzüge, Zufall `zufall() * 10 - 5` als Würze
  const WERT = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function bewerten(g) { // aus Sicht von Weiß
    let w = 0;
    g.board().forEach((reihe, i) => reihe.forEach((x, j) => {
      if (!x) return;
      let v = WERT[x.type];
      if (x.type !== 'k') v += (3.5 - Math.abs(3.5 - j)) * 3 + (3.5 - Math.abs(3.5 - i)) * 3;
      if (x.type === 'p') v += (x.color === 'w' ? 6 - i : i - 1) * 5;
      w += x.color === 'w' ? v : -v;
    }));
    return w;
  }
  function schachSuche(g, tiefe, alpha, beta) {
    if (tiefe === 0) return bewerten(g);
    const zuege = g.moves({ verbose: true });
    if (!zuege.length) return g.in_check() ? (g.turn() === 'w' ? -100000 - tiefe : 100000 + tiefe) : 0;
    zuege.sort((a, c) => (c.captured ? WERT[c.captured] : 0) - (a.captured ? WERT[a.captured] : 0));
    const max = g.turn() === 'w';
    let best = max ? -Infinity : Infinity;
    for (const z of zuege) {
      g.move(z); const v = schachSuche(g, tiefe - 1, alpha, beta); g.undo();
      if (max) { if (v > best) best = v; if (v > alpha) alpha = v; } else { if (v < best) best = v; if (v < beta) beta = v; }
      if (beta <= alpha) break;
    }
    return best;
  }
  function schachZug(Chess, fen, zufall) {
    const g = new Chess(fen), max = g.turn() === 'w';
    let best = null, wert = max ? -Infinity : Infinity;
    for (const z of g.moves({ verbose: true })) {
      g.move(z); const v = schachSuche(g, 2, -Infinity, Infinity) + zufall() * 10 - 5; g.undo();
      if (max ? v > wert : v < wert) { wert = v; best = z; }
    }
    return best;
  }

  window.Tischregeln = { ttt, vier, reversi, besterZug, schachZug };
})();
