// Schach und weitere Brettspiele in 3D auf dem Couchtisch des Spieleraums (UI-Schicht: Darstellung mit three.js, Eingaben, Bewegung).
// Regeln und Computer kommen aus chess.js, brettregeln.js und tischregeln.js, Zufall aus quellen.js (AR-5, AR-6, AR-9).
// Der Raum reicht seine Bausteine (Szene, Kamera, Hilfsfunktionen) über K hinein; zurück kommt der gemeinsame Zugang `tisch3d`.
window.Raum3dTisch = function (K) {
  const THREE = window.THREE;
  const { mat, geoBox, raum, SCH, canvas, strahl, zeiger, stationVon, dunkelMat, bY, stationen, kamera, aufBild, DEG, zeigeStation, tasten, tafel, steil, ring, karte, kameraAuf, feldRaum } = K;
  const glatt = x => x * x * (3 - 2 * x);
  // Blickwinkel (S-W31): beste Ansicht je Spiel plus Abweichung durch Ziehen; Rechnung in raum/ansicht.js
  const AN = window.Raumansicht;
  let ansicht = AN.neu(), ansichtBasis = 52, ansichtEcken = [], ansichtMitte = new THREE.Vector3();
  // ---------- Schach in 3D auf dem Couchtisch ----------
  // Regeln aus chess.js (wie im Spiel Brettspiele); einfacher Computer mit drei Halbzügen Vorausschau
  const schach = (function () {
    const tisch = stationen.find(s => s.id === 'spieltisch');
    const leiste = document.getElementById('schachleiste'), statusEl = document.getElementById('schachstatus');
    const knopfGegner = document.getElementById('schachgegner');
    const F = SCH.f, brettY = bY + 0.0195;
    const spiel = window.Chess ? new window.Chess() : null;
    const ich = { aktiv: false, takt() {}, klick() {}, starten() {}, beenden() {}, blick() {}, zeigen() {} };
    let sichtbar = true;
    if (!spiel) return ich;
    // Umrisse (Radius, Höhe) in Feldgrößen, gedreht zu Figuren
    const UMRISS = {
      p: [[0, 0], [0.36, 0], [0.36, 0.07], [0.27, 0.13], [0.15, 0.22], [0.11, 0.48], [0.2, 0.54], [0.12, 0.59], [0.19, 0.66], [0.21, 0.76], [0.17, 0.86], [0.08, 0.92], [0, 0.94]],
      r: [[0, 0], [0.4, 0], [0.4, 0.09], [0.31, 0.15], [0.25, 0.3], [0.23, 0.76], [0.31, 0.82], [0.31, 1.06], [0.22, 1.06], [0.22, 0.98], [0, 0.98]],
      n: [[0, 0], [0.4, 0], [0.4, 0.09], [0.3, 0.15], [0.24, 0.28], [0.22, 0.42], [0, 0.42]],
      b: [[0, 0], [0.38, 0], [0.38, 0.08], [0.29, 0.14], [0.19, 0.26], [0.13, 0.7], [0.22, 0.76], [0.14, 0.82], [0.2, 0.94], [0.21, 1.06], [0.15, 1.2], [0.06, 1.28], [0.07, 1.33], [0, 1.37]],
      q: [[0, 0], [0.42, 0], [0.42, 0.09], [0.32, 0.16], [0.21, 0.3], [0.14, 0.86], [0.25, 0.92], [0.16, 0.98], [0.22, 1.08], [0.29, 1.3], [0.2, 1.32], [0.12, 1.38], [0.08, 1.44], [0, 1.46]],
      k: [[0, 0], [0.43, 0], [0.43, 0.09], [0.33, 0.16], [0.22, 0.3], [0.15, 0.92], [0.26, 0.98], [0.17, 1.04], [0.23, 1.14], [0.27, 1.32], [0.12, 1.38], [0, 1.4]]
    };
    // S-W32: Figuren in der besten Ansicht gut unterscheidbar: flacher blicken, höhere und breitere Figuren, Weiß in Elfenbein
    const SCHACH_WINKEL = { hoch: 46, quer: 38 }, FIG_H = 1.3, FIG_B = 1.1;
    const geo = {};
    for (const [t, u] of Object.entries(UMRISS)) geo[t] = new THREE.LatheGeometry(u.map(([r, h]) => new THREE.Vector2(r * F, h * F)), 28);
    const teil = (x, y, z) => new THREE.BoxGeometry(x * F, y * F, z * F);
    const kreuzA = teil(0.08, 0.32, 0.08), kreuzB = teil(0.24, 0.08, 0.08);
    // Pferdekopf als ausgeschnittener Umriss
    const pferd = new THREE.Shape([[0.24, 0.36], [0.27, 0.78], [0.22, 1.02], [0.12, 1.18], [0.04, 1.3], [-0.02, 1.2], [-0.1, 1.19], [-0.3, 1.02], [-0.4, 0.88], [-0.36, 0.79], [-0.22, 0.8], [-0.1, 0.84], [-0.06, 0.72], [-0.2, 0.48], [-0.24, 0.36]].map(([x, y]) => new THREE.Vector2(x * F, y * F)));
    const kopf = new THREE.ExtrudeGeometry(pferd, { depth: 0.26 * F, bevelEnabled: true, bevelThickness: 0.03 * F, bevelSize: 0.03 * F, bevelSegments: 2 });
    kopf.translate(0, 0, -0.13 * F);
    const FARBE = { w: ['#e3c791', 0.55], b: ['#060504', 0.5] };   // fast schwarz: in Sonne und Lampenlicht wirkte #1d1512 hellbraun
    const figuren = new Map(); // Feld -> Gruppe
    let auswahl = null, ziele = [], anim = [], fertig = null, denkt = false, gegner = 'computer';
    const marken = [];
    const markeGeo = new THREE.CylinderGeometry(0.17 * F, 0.17 * F, 0.004, 24), schlagGeo = new THREE.CylinderGeometry(0.47 * F, 0.47 * F, 0.003, 32);
    const markeMat = mat('#8ff0b0', 0.3, 0, '#5fe08f', 1.6), schlagMat = mat('#ff9a7a', 0.3, 0, '#ff6a4a', 1.4);

    const fr = feld => ['abcdefgh'.indexOf(feld[0]), +feld[1] - 1];
    function feldPos(feld) { const [f, r] = fr(feld); const [x, z] = feldRaum(f, r); return new THREE.Vector3(x, brettY, z); }
    function figur(typ, farbe, feld) {
      const g = new THREE.Group(), m = (farbe === 'b' ? dunkelMat : mat)(...FARBE[farbe]);
      const teile = [new THREE.Mesh(geo[typ], m)];
      if (typ === 'k') { const a = new THREE.Mesh(kreuzA, m); a.position.y = 1.55 * F; const b = new THREE.Mesh(kreuzB, m); b.position.y = 1.56 * F; teile.push(a, b); }
      if (typ === 'n') {
        teile.push(new THREE.Mesh(kopf, m));
        g.rotation.y = farbe === 'w' ? Math.PI / 2 : -Math.PI / 2; // Springer im Profil, wie bei echten Sätzen
      }
      teile.forEach(t => { t.castShadow = true; t.receiveShadow = true; t.userData.figur = g; t.userData.leuchtBasis = m.emissive.clone(); g.add(t); tisch.meshes.push(t); stationVon.set(t, tisch); });
      g.userData = { feld, typ, farbe, mat: m };
      if (!sichtbar) g.traverse(t => t.layers.set(1));
      g.scale.set(FIG_B, FIG_H, FIG_B); g.position.copy(feldPos(feld));
      raum.add(g); figuren.set(feld, g);
      return g;
    }
    function weg(g) {
      raum.remove(g);
      g.children.forEach(t => { stationVon.delete(t); const i = tisch.meshes.indexOf(t); if (i >= 0) tisch.meshes.splice(i, 1); });
    }
    function aufbauen() {
      figuren.forEach(weg); figuren.clear();
      spiel.board().forEach((reihe, i) => reihe.forEach((x, j) => { if (x) figur(x.type, x.color, 'abcdefgh'[j] + (8 - i)); }));
    }
    function markenWeg() { marken.forEach(m => raum.remove(m)); marken.length = 0; ziele = []; if (auswahl) auswahl.userData.mat.emissive.setRGB(0, 0, 0); auswahl = null; }
    function waehle(g) {
      markenWeg();
      auswahl = g; g.userData.mat.emissive.set('#a8641e');
      ziele = spiel.moves({ square: g.userData.feld, verbose: true });
      ziele.forEach(z => {
        const m = new THREE.Mesh(z.captured ? schlagGeo : markeGeo, z.captured ? schlagMat : markeMat);
        m.position.copy(feldPos(z.to)); m.position.y += 0.002; m.userData.feld = z.to;
        raum.add(m); marken.push(m);
      });
    }
    function ziehe(z) {
      markenWeg();
      const zug = spiel.move({ from: z.from, to: z.to, promotion: 'q' });
      if (!zug) return;
      const g = figuren.get(zug.from);
      const geschlagen = zug.flags.includes('e') ? zug.to[0] + zug.from[1] : (zug.captured ? zug.to : null);
      if (geschlagen && figuren.get(geschlagen)) anim.push({ g: figuren.get(geschlagen), weg: true, t: 0, dauer: 0.25 });
      anim.push({ g, von: g.position.clone(), nach: feldPos(zug.to), t: 0, dauer: 0.4, hoch: zug.piece === 'n' ? 0.05 : 0.025 });
      if (zug.flags.includes('k') || zug.flags.includes('q')) {
        const r = zug.from[1], [rv, rn] = zug.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r];
        const turm = figuren.get(rv);
        if (turm) anim.push({ g: turm, von: turm.position.clone(), nach: feldPos(rn), t: 0, dauer: 0.4, hoch: 0.03 });
      }
      fertig = () => { aufbauen(); zeigeStatus(); computerWennDran(); };
    }
    // ---- Computer: Suche in raum/tischregeln.js, Zufall aus raum/quellen.js ----
    const besterZug = () => window.Tischregeln.schachZug(window.Chess, spiel.fen(), window.Raumquellen.zufall);
    function computerWennDran() {
      if (!ich.aktiv || gegner !== 'computer' || spiel.turn() !== 'b' || spiel.game_over()) return;
      denkt = true; zeigeStatus();
      setTimeout(() => {
        const z = besterZug(); denkt = false;
        if (z && ich.aktiv && spiel.turn() === 'b') ziehe(z); else zeigeStatus();
      }, 350);
    }
    function zeigeStatus() {
      let t;
      const amZug = spiel.turn() === 'w' ? 'Weiß' : 'Schwarz';
      if (spiel.in_checkmate()) t = gegner === 'computer' ? (spiel.turn() === 'w' ? 'Schachmatt. Der Computer gewinnt.' : 'Schachmatt. Du gewinnst!') : `Schachmatt. ${spiel.turn() === 'w' ? 'Schwarz' : 'Weiß'} gewinnt.`;
      else if (spiel.game_over()) t = 'Remis.';
      else if (denkt) t = 'Computer denkt …';
      else t = (gegner === 'computer' ? 'Du bist dran (Weiß)' : amZug + ' ist dran') + (spiel.in_check() ? '. Schach!' : '');
      statusEl.textContent = t;
    }
    function trefferSchach(ev) {
      const r = canvas.getBoundingClientRect();
      zeiger.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      strahl.setFromCamera(zeiger, kamera);
      // Feld unter dem Strahl auf der Brettebene und die erste getroffene Figur (hohe Figuren verdecken Felder dahinter)
      const ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), -brettY), p = new THREE.Vector3();
      let boden = null;
      if (strahl.ray.intersectPlane(ebene, p)) {
        raum.worldToLocal(p);
        const f = Math.round(3.5 + (p.z - SCH.z) / F), r = Math.round(3.5 - (p.x - SCH.x) / F);
        if (f >= 0 && f < 8 && r >= 0 && r < 8) boden = 'abcdefgh'[f] + (r + 1);
      }
      const t = strahl.intersectObjects([...figuren.values()], true)[0];
      return { boden, figur: t ? t.object.userData.figur.userData.feld : null };
    }
    ich.klick = ev => {
      if (anim.length || denkt || spiel.game_over()) return;
      if (gegner === 'computer' && spiel.turn() !== 'w') return;
      const { boden, figur } = trefferSchach(ev);
      const z = auswahl && (ziele.find(z => z.to === boden) || ziele.find(z => z.to === figur));
      if (z) { ziehe(z); return; }
      const eigen = f => f && figuren.get(f) && figuren.get(f).userData.farbe === spiel.turn() ? figuren.get(f) : null;
      // Beide Kandidaten: die Figur, deren Mitte im Bild näher am Finger liegt
      const kand = [eigen(figur), eigen(boden)].filter(Boolean);
      const abstand = g => { const m = raum.localToWorld(feldPos(g.userData.feld).add(new THREE.Vector3(0, 0.45 * F, 0))); const q = aufBild(m, canvas.clientWidth, canvas.clientHeight); return Math.hypot(q.x - ev.clientX, q.y - ev.clientY); };
      const g = kand.sort((a, c) => abstand(a) - abstand(c))[0];
      if (g) waehle(g); else markenWeg();
    };
    ich.takt = roh => {
      if (!anim.length) return;
      const dt = Math.min(0.05, roh);
      anim.forEach(a => {
        a.t = Math.min(1, a.t + dt / a.dauer);
        const k = glatt(a.t);
        if (a.weg) a.g.scale.setScalar(1 - k);
        else { a.g.position.lerpVectors(a.von, a.nach, k); a.g.position.y += Math.sin(Math.PI * k) * a.hoch; }
      });
      anim = anim.filter(a => a.t < 1);
      if (!anim.length && fertig) { const f = fertig; fertig = null; f(); }
    };
    ich.blick = sofort => {
      const mitte = raum.localToWorld(new THREE.Vector3(SCH.x, brettY, SCH.z));
      const h = 4.2 * F, ecken = [];
      for (const dx of [-h, h]) for (const dz of [-h, h]) for (const y of [0, 1.6 * FIG_H * F]) ecken.push(raum.localToWorld(new THREE.Vector3(SCH.x + dx, brettY + y, SCH.z + dz)));
      // Hochformat: steiler von oben, dann ist die hintere Brettkante fast so breit wie die vordere und das Brett größer
      ansichtBasis = steil() ? SCHACH_WINKEL.hoch : SCHACH_WINKEL.quer; ansichtEcken = ecken; ansichtMitte = mitte;
      const r = AN.richtung(ansichtBasis, ansicht), richtung = new THREE.Vector3(r[0], r[1], r[2]);
      kameraAuf(ecken, mitte, richtung, leiste.offsetHeight || 56, (statusEl.offsetHeight || 40) + 14, sofort);
    };
    ich.starten = () => {
      ich.aktiv = true;
      tafel.hidden = true; karte.hidden = true;
      document.body.classList.add('schachmodus');
      leiste.hidden = false; statusEl.hidden = false;
      tasten.clear(); ring.visible = false;
      knopfGegner.textContent = gegner === 'computer' ? 'Gegner: Computer' : 'Gegner: zu zweit';
      ansicht = AN.neu(); ich.blick(false); zeigeStatus(); computerWennDran();
      document.getElementById('schachzu').focus();
    };
    ich.beenden = () => {
      if (!ich.aktiv) return;
      ich.aktiv = false; markenWeg();
      leiste.hidden = true; statusEl.hidden = true;
      document.body.classList.remove('schachmodus');
      zeigeStation(tisch, false);
    };
    document.getElementById('schachzu').addEventListener('click', ich.beenden);
    knopfGegner.addEventListener('click', () => {
      if (!ich.aktiv) return;
      gegner = gegner === 'computer' ? 'zwei' : 'computer';
      knopfGegner.textContent = gegner === 'computer' ? 'Gegner: Computer' : 'Gegner: zu zweit';
      markenWeg(); zeigeStatus(); computerWennDran();
    });
    document.getElementById('schachzurueck').addEventListener('click', () => {
      if (!ich.aktiv || anim.length || denkt) return;
      spiel.undo();
      if (gegner === 'computer' && spiel.turn() === 'b') spiel.undo();
      markenWeg(); aufbauen(); zeigeStatus();
    });
    document.getElementById('schachneu').addEventListener('click', () => {
      if (!ich.aktiv || anim.length || denkt) return;
      spiel.reset(); markenWeg(); aufbauen(); zeigeStatus();
    });
    // Brett und Figuren weglegen, wenn ein anderes Spiel auf dem Tisch liegt (Ebene 1 wird nicht gezeichnet und nicht getroffen)
    ich.zeigen = an => {
      sichtbar = an;
      tisch.meshes.filter(m => m.userData.feld || m.userData.schachBrett || m.userData.figur).forEach(m => m.layers.set(an ? 0 : 1));
    };
    aufbauen();
    // Für die Prüfungen: wo ein Feld im Bild liegt, und der Spielstand
    window.raumSchach = {
      farben: () => { const f = tisch.meshes.find(x => x.userData.feld === 'a2'); return { figur: figuren.get('a2').userData.mat.color.getHexString(), feld: f.material.color.getHexString() }; },
      kopfAufBild: feld => { const g = figuren.get(feld); if (!g) return null; kamera.updateMatrixWorld(); g.updateMatrixWorld(true); return aufBild(new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).setY(new THREE.Box3().setFromObject(g).max.y), canvas.clientWidth, canvas.clientHeight); },
      feldAufBild: feld => { kamera.updateMatrixWorld(); const p = raum.localToWorld(feldPos(feld)); return aufBild(p, canvas.clientWidth, canvas.clientHeight); },
      zuege: () => spiel.history(),
      ruhig: () => !anim.length && !denkt && !fertig,
      figurAuf: feld => { const g = figuren.get(feld); return g ? g.userData.farbe + g.userData.typ : null; }
    };
    return ich;
  })();

  // ---------- Weitere Brettspiele in 3D auf dem Couchtisch ----------
  // Je Spiel: Regeln als reine Funktionen auf einem Zustand (dran 0 = du, 1 = Computer oder zweiter Spieler),
  // dazu Brett und Steine aus einfachen Körpern. Der Rahmen kümmert sich um Antippen, Bewegung, Computer und Zug zurück.
  const tischspiele = (function () {
    const tisch = stationen.find(s => s.id === 'spieltisch');
    const leiste = document.getElementById('schachleiste'), statusEl = document.getElementById('schachstatus');
    const knopfGegner = document.getElementById('schachgegner');
    // Lage auf dem Tisch: u nach rechts, y nach oben, v vom Spieler weg; die Gruppe sitzt in der Brettmitte auf der Tischplatte
    const lok = (u, y, v) => new THREE.Vector3(-v, y, u);
    const ich = { aktiv: false, spiel: null };
    let spiel = null, z = null, verlauf = [], gruppe = null, steine = new Map(), marken = [], auswahl = null;
    let anim = [], fertig = null, denkt = false, gegner = 'computer';
    const RG = window.Tischregeln, Q = window.Raumquellen;

    // ---- Spiele ----
    const SPIELE = {};

    // Tic Tac Toe: 3 × 3, Kreuz (du) gegen Kreis
    SPIELE.ttt = (function () {
      const C = 0.11, R = RG.ttt;
      const holz = mat('#a87b45', 0.25), rille = mat('#4a2f18', 0.2), rot = mat('#b8261a', 0.35), blau = mat('#123a8c', 0.35);
      return {
        name: 'Tic Tac Toe', farben: ['Kreuz', 'Kreis'], regeln: R, winkel: 58, halb: { u: 0.19, v: 0.19, h: 0.04 }, ebene: 0.016,
        start: R.start, zuege: R.zuege, bewerte: R.bewerte,
        ziehe: (s, m) => ({ s: R.ziehe(s, m), effekte: [{ art: 'fallen', id: m.id }] }),
        feldAus: (u, y, v) => { const sp = Math.floor(u / C + 1.5), re = Math.floor(v / C + 1.5); return sp >= 0 && sp < 3 && re >= 0 && re < 3 ? re * 3 + sp : null; },
        pos: i => lok((i % 3 - 1) * C, 0.016, (Math.floor(i / 3) - 1) * C),
        steine: s => s.c.map((x, i) => x === null ? null : { id: i, farbe: x }).filter(Boolean),
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, holz), lok(0, 0.008, 0), [0.36, 0.016, 0.36]);
          for (const k of [-0.5, 0.5]) {
            teil(new THREE.Mesh(geoBox, rille), lok(k * C, 0.0165, 0), [0.006, 0.002, 0.32]);
            teil(new THREE.Mesh(geoBox, rille), lok(0, 0.0165, k * C), [0.32, 0.002, 0.006]);
          }
        },
        stein(farbe) {
          const g = new THREE.Group();
          if (farbe === 0) {
            for (const w of [45, -45]) { const b = new THREE.Mesh(geoBox, rot); b.scale.set(0.085, 0.018, 0.02); b.position.y = 0.009; b.rotation.y = w * DEG; g.add(b); }
          } else {
            const t = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 12, 32), blau); t.rotation.x = Math.PI / 2; t.position.y = 0.009; g.add(t);
          }
          return g;
        }
      };
    })();

    // Vier gewinnt: senkrechter Rahmen 7 × 6, Rot (du) gegen Gelb; die Steine fallen nach unten
    SPIELE.vier = (function () {
      const C = 0.05, SP = 7, RE = 6, UNTEN = 0.035, R = RG.vier;
      const blau = mat('#123a8c', 0.25), rot = mat('#b8261a', 0.35), gelb = mat('#e0a800', 0.35);
      return {
        name: 'Vier gewinnt', farben: ['Rot', 'Gelb'], regeln: R, winkel: 16, halb: { u: 0.2, v: 0.04, h: 0.34 }, wand: true,
        start: R.start, zuege: R.zuege, bewerte: R.bewerte,
        ziehe: (s, m) => ({ s: R.ziehe(s, m), effekte: [{ art: 'fallen', id: m.zelle, hoehe: UNTEN + RE * C + 0.04 - (Math.floor(m.zelle / SP) + 0.5) * C - UNTEN }] }),
        feldAus: (u, y) => { const sp = Math.floor(u / C + 3.5); return sp >= 0 && sp < SP && y > 0 && y < UNTEN + RE * C + 0.06 ? sp : null; },
        pos: i => lok((i % SP - 3) * C, UNTEN + (Math.floor(i / SP) + 0.5) * C, 0),
        steine: s => s.c.map((x, i) => x === null ? null : { id: i, farbe: x }).filter(Boolean),
        brett(g, teil) {
          // Rahmen mit 42 Löchern, als ausgestanzte Platte
          const B = SP * C + 0.024, H = RE * C + 0.024;
          const form = new THREE.Shape([[-B / 2, 0], [B / 2, 0], [B / 2, H], [-B / 2, H]].map(([x, y]) => new THREE.Vector2(x, y)));
          for (let r = 0; r < RE; r++) for (let s = 0; s < SP; s++) {
            const loch = new THREE.Path(); loch.absarc((s - 3) * C, 0.012 + (r + 0.5) * C, 0.42 * C, 0, Math.PI * 2, true); form.holes.push(loch);
          }
          const rahmen = new THREE.Mesh(new THREE.ExtrudeGeometry(form, { depth: 0.014, bevelEnabled: false, curveSegments: 16 }), blau);
          rahmen.rotation.y = -Math.PI / 2; // Platte steht quer zum Blick
          teil(rahmen, lok(0, UNTEN - 0.012, -0.007));
          for (const k of [-1, 1]) teil(new THREE.Mesh(geoBox, blau), lok(k * (B / 2 - 0.01), 0.012, 0), [0.025, 0.024, 0.1]);
        },
        stein(farbe) {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * C, 0.4 * C, 0.011, 28), farbe === 0 ? rot : gelb);
          m.rotation.z = Math.PI / 2; // Scheibe steht im Rahmen
          const g = new THREE.Group(); g.add(m); return g;
        }
      };
    })();

    // Reversi: 8 × 8, Schwarz (du) beginnt, eingeschlossene Steine werden umgedreht
    SPIELE.reversi = (function () {
      const C = 0.05, R = RG.reversi;
      const filz = mat('#0f4a26', 0.1), linie = mat('#082a15', 0.1), schwarz = dunkelMat('#040404', 0.4), weiss = mat('#f2efe8', 0.4);
      return {
        name: 'Reversi', farben: ['Schwarz', 'Weiß'], regeln: R, winkel: 58, halb: { u: 0.22, v: 0.22, h: 0.02 }, ebene: 0.014, marken: true,
        start: R.start, zuege: R.zuege, bewerte: R.bewerte,
        ziehe(s, m) {
          const effekte = m.aussetzen ? [] : [{ art: 'fallen', id: m.id }, ...m.dreht.map(i => ({ art: 'drehen', id: i }))];
          return { s: R.ziehe(s, m), effekte };
        },
        feldAus: (u, y, v) => { const sp = Math.floor(u / C + 4), re = Math.floor(v / C + 4); return sp >= 0 && sp < 8 && re >= 0 && re < 8 ? re * 8 + sp : null; },
        pos: i => lok((i % 8 - 3.5) * C, 0.014, (Math.floor(i / 8) - 3.5) * C),
        steine: s => s.c.map((x, i) => x === null ? null : { id: i, farbe: x }).filter(Boolean),
        zusatz: s => { const [a, b] = R.zaehlen(s.c); return ` · Schwarz ${a} : ${b} Weiß`; },
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, mat('#5a3b26', 0.4)), lok(0, 0.006, 0), [0.44, 0.012, 0.44]);
          teil(new THREE.Mesh(geoBox, filz), lok(0, 0.0125, 0), [0.4, 0.002, 0.4]);
          for (let k = -4; k <= 4; k++) {
            teil(new THREE.Mesh(geoBox, linie), lok(k * C, 0.0137, 0), [0.0025, 0.0006, 0.4]);
            teil(new THREE.Mesh(geoBox, linie), lok(0, 0.0137, k * C), [0.4, 0.0006, 0.0025]);
          }
        },
        stein(farbe) {
          const g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.4 * C, 0.4 * C, 0.004, 28);
          const oben = new THREE.Mesh(geo, farbe === 0 ? schwarz : weiss), unten = new THREE.Mesh(geo, farbe === 0 ? weiss : schwarz);
          oben.position.y = 0.006; unten.position.y = 0.002; g.add(oben, unten);
          return g;
        }
      };
    })();


    // Ab hier: Regeln und Computer wörtlich aus den Brettspielen (raum/brettregeln.js)
    const BR = window.Brettregeln;
    const holzBrett = mat('#b8874f', 0.25), holzDunkel = mat('#5a3b26', 0.3), linieMat = mat('#2b1a0e', 0.1);
    const scheibe = (r, h, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m);

    // Dame (türkische Regeln): Weiß (du) unten, Steine ziehen gerade, Schlagen ist Pflicht
    if (BR) SPIELE.dame = (function () {
      const C = 0.05, hell = mat('#e8d3a8', 0.3), dunkel = mat('#9a6b3f', 0.3), weiss = mat('#f2ece0', 0.45), schwarz = dunkelMat('#060504', 0.45), krone = mat('#d9a520', 0.6, 0.3);
      const pack = j => ({ j, c: j.cells.map(x => x === null ? null : x[0] === 'W' ? 0 : 1), dran: j.currentPlayer === 'W' ? 0 : 1, ende: j.finished,
        sieger: j.finished ? (j.winner === 'W' ? 0 : j.winner === 'B' ? 1 : null) : null });
      const zug = z => ({ von: z.von, id: z.pfad[z.pfad.length - 1], pfad: z.pfad });
      return {
        name: 'Dame', farben: ['Weiß', 'Schwarz'], winkel: 58, halb: { u: 0.22, v: 0.22, h: 0.02 }, ebene: 0.014,
        start: () => pack(new BR.DameEntity().toJSON()),
        zuege: s => s.ende ? [] : BR.DameEntity.dameZuege(s.j.cells, s.j.currentPlayer).map(zug),
        ziehe(s, m) { const e = new BR.DameEntity(); e.loadFromJSON(s.j); e.zieh(m.von, m.pfad); return { s: pack(e.toJSON()), effekte: [{ art: 'ziehen', id: m.id, von: m.von }] }; },
        computer: s => { const z = BR.AIEngines.dame({ cells: s.j.cells.slice() }, s.j.currentPlayer, 4, 20000); return z ? zug(z) : null; },
        feldAus: (u, y, v) => { const sp = Math.floor(u / C + 4), re = Math.floor(4 - v / C); return sp >= 0 && sp < 8 && re >= 0 && re < 8 ? re * 8 + sp : null; },
        pos: i => lok((i % 8 - 3.5) * C, 0.014, (3.5 - Math.floor(i / 8)) * C),
        steine: s => s.j.cells.map((x, i) => x === null ? null : { id: i, farbe: x[0] === 'W' ? 0 : 1, dame: x.length === 2 }).filter(Boolean),
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, holzDunkel), lok(0, 0.006, 0), [0.44, 0.012, 0.44]);
          for (let r = 0; r < 8; r++) for (let s = 0; s < 8; s++) teil(new THREE.Mesh(geoBox, (r + s) % 2 ? dunkel : hell), lok((s - 3.5) * C, 0.0125, (3.5 - r) * C), [C, 0.002, C]);
        },
        stein(farbe, e) {
          const g = new THREE.Group(), m = farbe === 0 ? weiss : schwarz;
          const a = scheibe(0.42 * C, 0.009, m); a.position.y = 0.0045; g.add(a);
          if (e.dame) { const b = scheibe(0.42 * C, 0.009, m); b.position.y = 0.0135; const k = scheibe(0.15 * C, 0.002, krone); k.position.y = 0.019; g.add(b, k); }
          return g;
        }
      };
    })();

    // Mühle: Weiß (du) beginnt; Setzen, Ziehen, Springen; bei einer Mühle einen Stein wegnehmen
    if (BR) SPIELE.muehle = (function () {
      const C = 0.062, P = BR.MuehleEntity.POSITIONS, weiss = mat('#f2ece0', 0.45), schwarz = dunkelMat('#060504', 0.45), punkt = mat('#2b1a0e', 0.2);
      const pack = j => ({ j, c: j.cells.map(x => x === null ? null : x === 'W' ? 0 : 1), dran: j.currentPlayer === 'W' ? 0 : 1, ende: j.finished,
        sieger: j.finished ? (j.winner === 'W' ? 0 : j.winner === 'B' ? 1 : null) : null });
      const lade = j => { const e = new BR.MuehleEntity(); e.loadFromJSON(j); return e; };
      return {
        name: 'Mühle', farben: ['Weiß', 'Schwarz'], winkel: 58, halb: { u: 0.22, v: 0.22, h: 0.02 }, ebene: 0.013, marken: true,
        start: () => pack(new BR.MuehleEntity().toJSON()),
        zuege(s) {
          if (s.ende) return [];
          const e = lade(s.j);
          if (s.j.pendingRemoval) { const geg = s.j.currentPlayer === 'W' ? 'B' : 'W'; return s.j.cells.map((x, i) => x === geg && e.canRemove(i) ? { id: i, nehmen: true } : null).filter(Boolean); }
          if (s.j.phase === 'placing') return e.getValidPlacements().map(i => ({ id: i }));
          return e.getValidMovePairs().map(([von, nach]) => ({ von, id: nach }));
        },
        ziehe(s, m) {
          const e = lade(s.j); let effekte = [];
          if (m.nehmen) e.removePiece(m.id);
          else if (m.von !== undefined) { e.move(m.von, m.id); effekte = [{ art: 'ziehen', id: m.id, von: m.von }]; }
          else { e.place(m.id); effekte = [{ art: 'fallen', id: m.id }]; }
          return { s: pack(e.toJSON()), effekte };
        },
        computer(s) {
          const z = BR.AIEngines.muehle(s.j, s.j.currentPlayer, 3, 60000);
          if (!z) return null;
          if (s.j.pendingRemoval) return { id: z.entfernen, nehmen: true };
          return z.setzen !== undefined ? { id: z.setzen } : { von: z.von, id: z.nach };
        },
        feldAus(u, y, v) { let best = null, d = 0.45 * C; P.forEach(([x, yy], i) => { const a = Math.hypot(u - (x - 3) * C, v - (3 - yy) * C); if (a < d) { d = a; best = i; } }); return best; },
        pos: i => lok((P[i][0] - 3) * C, 0.013, (3 - P[i][1]) * C),
        steine: s => s.j.cells.map((x, i) => x === null ? null : { id: i, farbe: x === 'W' ? 0 : 1 }).filter(Boolean),
        zusatz(s, gegner) {
          const j = s.j, wer = gegner === 'computer' ? (j.currentPlayer === 'W' ? 'Du' : '') : '';
          if (s.ende) return '';
          if (j.pendingRemoval) return wer === 'Du' ? '. Mühle! Tippe einen schwarzen Stein zum Wegnehmen' : '. Mühle!';
          if (j.phase === 'placing') return ` · noch ${j.piecesToPlace[j.currentPlayer]} zu setzen`;
          return '';
        },
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, holzBrett), lok(0, 0.006, 0), [0.44, 0.012, 0.44]);
          const strich = (u1, v1, u2, v2) => { const lu = Math.abs(u2 - u1), lv = Math.abs(v2 - v1); teil(new THREE.Mesh(geoBox, linieMat), lok((u1 + u2) / 2, 0.0122, (v1 + v2) / 2), [lu + 0.004, 0.0006, lv + 0.004]); };
          for (let r = 0; r < 3; r++) { const a = (r - 3) * C, b = (3 - r) * C; strich(a, a, b, a); strich(a, b, b, b); strich(a, a, a, b); strich(b, a, b, b); }
          strich(-3 * C, 0, -C, 0); strich(C, 0, 3 * C, 0); strich(0, -3 * C, 0, -C); strich(0, C, 0, 3 * C);
          P.forEach(([x, y]) => teil(scheibe(0.012, 0.001, punkt), lok((x - 3) * C, 0.0125, (3 - y) * C)));
        },
        stein(farbe) { const g = new THREE.Group(), a = scheibe(0.36 * C, 0.009, farbe === 0 ? weiss : schwarz); a.position.y = 0.0045; g.add(a); return g; }
      };
    })();

    // Mangala: je sechs Mulden und ein Schatz; du hast die vordere Reihe und den Schatz rechts
    if (BR) SPIELE.mangala = (function () {
      const M = 0.068, glas = ['#3f8fd6', '#e05a4f', '#f0c240', '#5cbf6a', '#b46fd0', '#f08a3c'].map(f => mat(f, 0.7)), mulde = mat('#4a2f1a', 0.2);
      const pack = j => { const a = j.cells[6], b = j.cells[13]; return { j, c: j.cells.slice(), dran: j.currentPlayer === 'A' ? 0 : 1, ende: j.finished, sieger: j.finished ? (a > b ? 0 : b > a ? 1 : null) : null }; };
      const mitte = i => i === 6 ? [3.55 * M, 0] : i === 13 ? [-3.55 * M, 0] : i < 6 ? [(i - 2.5) * M, -0.055] : [(12 - i - 2.5) * M, 0.055];
      return {
        name: 'Mangala', farben: ['Vorne', 'Hinten'], winkel: 55, halb: { u: 0.3, v: 0.12, h: 0.03 }, ebene: 0.02, marken: true,
        start: () => pack(new BR.MangalaEntity().toJSON()),
        zuege: s => s.ende ? [] : [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12].filter(i => (s.dran === 0 ? i < 6 : i > 6) && s.j.cells[i] > 0).map(i => ({ id: i })),
        ziehe(s, m) { const e = new BR.MangalaEntity(); e.loadFromJSON(s.j); e.applyMove(m.id); return { s: pack(e.toJSON()), effekte: [] }; },
        computer: s => { const p = BR.AIEngines.mangala(s.j.cells.slice(), s.j.currentPlayer, 5); return p === null || p === undefined ? null : { id: p }; },
        feldAus(u, y, v) { let best = null, d = 0.45 * M; for (let i = 0; i < 14; i++) { const [mu, mv] = mitte(i); const a = Math.hypot(u - mu, v - mv); if (a < d) { d = a; best = i; } } return best; },
        pos: i => { const [u, v] = mitte(i); return lok(u, 0.02, v); },
        steine: s => s.j.cells.map((n, i) => n ? { id: i, farbe: 0, n } : null).filter(Boolean),
        zusatz: s => ` · Schatz ${s.j.cells[6]} : ${s.j.cells[13]}` + (s.j.lastExtraTurn && !s.ende ? ' · noch einmal' : ''),
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, holzBrett), lok(0, 0.01, 0), [0.6, 0.02, 0.2]);
          for (let i = 0; i < 14; i++) { const [u, v] = mitte(i); const r = i % 7 === 6 ? [0.05, 0.13] : [0.027, 0.027]; teil(new THREE.Mesh(geoBox, mulde), lok(u, 0.0202, v), [r[0] * 2 * (i % 7 === 6 ? 0.6 : 1), 0.001, r[1] * 2 * (i % 7 === 6 ? 0.6 : 1)]); }
        },
        stein(farbe, e) {
          const g = new THREE.Group(), gross = e.id % 7 === 6, kugel = new THREE.SphereGeometry(0.0075, 12, 8);
          for (let k = 0; k < e.n; k++) {
            const w = k * 2.4, r = Math.min(gross ? 0.024 : 0.02, 0.004 * Math.sqrt(k) * 2.2), lage = Math.floor(k / (gross ? 18 : 9));
            const m = new THREE.Mesh(kugel, glas[(e.id * 7 + k) % glas.length]);
            m.position.set(Math.cos(w) * r * (gross ? 0.8 : 1), 0.0075 + lage * 0.011, Math.sin(w) * r * (gross ? 2.2 : 1));
            g.add(m);
          }
          return g;
        }
      };
    })();

    // Tavla (türkisches Backgammon): Weiß (du) zieht von hinten rechts über links nach vorne rechts und trägt rechts ab
    if (BR) SPIELE.tavla = (function () {
      const W = 0.034, BAR = 0.03, KANTE = 0.17, LANG = 0.14, R = 0.0152, H = 0.007, Y = 0.0172, RAND = 6 * W + BAR / 2;
      const weiss = mat('#f2ece0', 0.45), rot = mat('#8c1f15', 0.45), filz = mat('#2f5a3a', 0.1), ablage = mat('#3a2414', 0.2);
      const spitze = [mat('#e3cf9f', 0.3), mat('#6b3a1f', 0.3)].map(m => { m.side = THREE.DoubleSide; return m; });
      const wuerfelMat = [mat('#fbfaf5', 0.5), mat('#c62a1c', 0.4)], wuerfelAus = mat('#8d8a84', 0.4), auge = [mat('#151515', 0.2), mat('#fbfaf5', 0.3)];
      const spalte = i => i < 12 ? 11 - i : i - 12;
      const uVon = sp => sp < 6 ? -BAR / 2 - (5.5 - sp) * W : BAR / 2 + (sp - 5.5) * W;
      const nr = x => x === 'bar' ? 24 : x === 'ab' ? 25 : x;
      const lade = j => { const e = new BR.TavlaEntity(); e.loadFromJSON(j); return e; };
      const pack = j => ({ j, c: [...j.cells, j.bar.A, j.bar.B, j.ab.A, j.ab.B], dran: j.currentPlayer === 'A' ? 0 : 1, ende: j.finished,
        sieger: j.finished ? (j.winner === 'A' ? 0 : 1) : null });
      // Platz des k-ten Steins eines Stapels: Spitze (p0…p23), Bar oder Ablage je Spieler
      function platz(schl, k) {
        const reihe = k % 5, lage = Math.floor(k / 5);
        if (schl[0] === 'p') { const i = +schl.slice(1), s = i < 12 ? -1 : 1; return lok(uVon(spalte(i)), Y + lage * H, s * (KANTE - R - reihe * 2 * R)); }
        const s = schl.endsWith('A') ? -1 : 1;
        if (schl.startsWith('bar')) return lok(0, Y + lage * H, s * (0.03 + R + reihe * 2 * R));
        return lok(RAND + 0.033, Y + R, s * (0.03 + k * 0.0088));
      }
      let letzt = null, plan = [];
      const wer = () => letzt && letzt.j.currentPlayer;
      const T = {
        name: 'Tavla', farben: ['Weiß', 'Rot'], winkel: 60, halb: { u: 0.29, v: 0.2, h: 0.03 }, ebene: Y, quellen: true,
        start: () => pack(new BR.TavlaEntity().toJSON()),
        zuege(s) {
          if (s.ende) return [];
          if (s.j.phase === 'wuerfeln') return [{ id: 'wurf', ueberall: true }];
          const gesehen = new Set();
          return lade(s.j).getValidMoves().filter(z => { const k = z.von + '>' + z.nach; if (gesehen.has(k)) return false; gesehen.add(k); return true; })
            .map(z => ({ von: nr(z.von), id: nr(z.nach), roh: z }));
        },
        ziehe(s, m) {
          const e = lade(s.j), p = s.j.currentPlayer;
          if (m.id === 'wurf') {
            if (!m.wurf) throw new Error('Tavla: der Wurf kommt von außen (raum/quellen.js)');
            e.setzeWurf(m.wurf[0], m.wurf[1]);
            return { s: pack(e.toJSON()), effekte: [{ art: 'fallen', id: 'w0', hoehe: 0.07 }, { art: 'fallen', id: 'w1', hoehe: 0.09 }] };
          }
          const alt = s.j, { von, nach } = m.roh;
          e.applyMove(von, nach);
          const j = e.toJSON();
          const ziel = nach === 'ab' ? `ab${p}:${j.ab[p] - 1}` : `p${nach}:${Math.abs(j.cells[nach]) - 1}`;
          const quelle = von === 'bar' ? `bar${p}:${alt.bar[p] - 1}` : `p${von}:${Math.abs(alt.cells[von]) - 1}`;
          return { s: pack(j), effekte: [{ art: 'ziehen', id: ziel, von: quelle }] };
        },
        computer(s) {
          const j = s.j;
          if (j.phase === 'wuerfeln') { plan = []; return { id: 'wurf', ueberall: true }; }
          const gueltig = T.zuege(s), passt = z => z && gueltig.find(g => g.roh.von === z.von && g.roh.nach === z.nach);
          let m = passt(plan.shift());
          if (!m) {
            plan = BR.AIEngines.tavla({ pkt: j.cells.slice(), bar: { ...j.bar }, ab: { ...j.ab } }, j.currentPlayer, j.rest.slice(), 2);
            m = passt(plan.shift());
          }
          return m || gueltig[0] || null;
        },
        feldAus(u, y, v) {
          if (Math.abs(u) < BAR / 2) return 24;
          if (u > RAND + 0.008) return 25;
          if (u < -RAND || Math.abs(v) > KANTE + 0.01) return null;
          const sp = Math.max(0, Math.min(11, u < 0 ? Math.floor((u + BAR / 2) / W + 6) : 6 + Math.floor((u - BAR / 2) / W)));
          return v < 0 ? 11 - sp : 12 + sp;
        },
        // Zahlen sind Felder (Spitze, 24 Bar, 25 Ablage) und zeigen auf den nächsten freien Platz; Texte sind einzelne Steine oder Würfel
        pos(id) {
          if (typeof id === 'string') {
            if (id[0] === 'w') return lok(3 * W + BAR / 2 + (id === 'w0' ? -0.02 : 0.02), Y, 0);
            const [schl, k] = id.split(':'); return platz(schl, +k);
          }
          const j = letzt.j, p = wer();
          if (id === 24) return platz('bar' + p, j.bar[p]);
          if (id === 25) { const q = platz('ab' + p, j.ab[p]); q.y = Y; return q; }
          return platz('p' + id, Math.abs(j.cells[id]));
        },
        steine(s) {
          letzt = s; const j = s.j, out = [];
          j.cells.forEach((x, i) => { for (let k = 0; k < Math.abs(x); k++) out.push({ id: `p${i}:${k}`, farbe: x > 0 ? 0 : 1 }); });
          for (const p of ['A', 'B']) {
            for (let k = 0; k < j.bar[p]; k++) out.push({ id: `bar${p}:${k}`, farbe: p === 'A' ? 0 : 1 });
            for (let k = 0; k < j.ab[p]; k++) out.push({ id: `ab${p}:${k}`, farbe: p === 'A' ? 0 : 1, ab: true });
          }
          if (j.wurf.length === 2) {
            const ziehen = j.phase === 'ziehen', roller = ziehen === (j.currentPlayer === 'A') ? 0 : 1, pasch = j.wurf[0] === j.wurf[1];
            j.wurf.forEach((w, k) => {
              const benutzt = ziehen && (pasch ? j.rest.length <= (k === 0 ? 2 : 0) : !j.rest.includes(w) || (k === 0 && j.wurf[1] === w));
              out.push({ id: 'w' + k, farbe: roller, wert: w, benutzt });
            });
          }
          return out;
        },
        zusatz(s, gegner) {
          const j = s.j, comp = gegner === 'computer';
          if (s.ende) return j.mars ? ' · Mars, doppelte Punkte' : '';
          let t = '';
          if (j.phase === 'wuerfeln') { if (!comp || j.currentPlayer === 'A') t = ' · Tippen zum Würfeln'; }
          else t = ` · Würfel ${j.rest.join(' ')}`;
          if (j.ausgesetzt) t += comp ? (j.ausgesetzt === 'A' ? ' · Du konntest nicht ziehen' : ' · Computer konnte nicht ziehen') : ` · ${j.ausgesetzt === 'A' ? 'Weiß' : 'Rot'} konnte nicht ziehen`;
          if (j.ab.A || j.ab.B) t += ` · draußen ${j.ab.A} : ${j.ab.B}`;
          return t;
        },
        brett(g, teil) {
          teil(new THREE.Mesh(geoBox, holzDunkel), lok(0.025, 0.008, 0), [0.53, 0.0162, 0.4]);
          for (const k of [-1, 1]) teil(new THREE.Mesh(geoBox, filz), lok(k * (BAR / 2 + 3 * W), 0.0163, 0), [6 * W, 0.0006, 2 * KANTE + 0.006]);
          teil(new THREE.Mesh(geoBox, ablage), lok(RAND + 0.033, 0.0163, 0), [0.042, 0.0006, 2 * KANTE]);
          for (let i = 0; i < 24; i++) {
            const u = uVon(spalte(i)), s = i < 12 ? -1 : 1;
            // Dreieck in (x = -v, y = -u); nach dem Drehen liegt es flach auf dem Filz
            const form = new THREE.Shape([[-s * KANTE, -(u - W / 2)], [-s * KANTE, -(u + W / 2)], [-s * (KANTE - LANG), -u]].map(([a, b]) => new THREE.Vector2(a, b)));
            const m = new THREE.Mesh(new THREE.ShapeGeometry(form), spitze[i % 2]); m.rotation.x = -Math.PI / 2;
            teil(m, new THREE.Vector3(0, 0.0169, 0));
          }
        },
        stein(farbe, e) {
          const g = new THREE.Group();
          if (e.wert) {
            const D = 0.022, w = new THREE.Mesh(geoBox, e.benutzt ? wuerfelAus : wuerfelMat[farbe]); w.scale.set(D, D, D); w.position.y = D / 2; g.add(w);
            const A = 0.0062, L = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
              5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[e.wert];
            for (const [a, b] of L) { const p = scheibe(0.0021, 0.0008, auge[farbe]); p.position.set(a * A, D + 0.0003, b * A); g.add(p); }
            return g;
          }
          const m = scheibe(R, H, farbe === 0 ? weiss : rot);
          if (e.ab) m.rotation.z = Math.PI / 2; else m.position.y = H / 2;
          g.add(m); return g;
        }
      };
      return T;
    })();

    // ---- Rahmen ----
    function registriere(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.leuchtBasis = m.material.emissive.clone(); tisch.meshes.push(m); stationVon.set(m, tisch); } }); }
    function abmelden(o) { o.traverse(m => { if (m.isMesh) { stationVon.delete(m); const i = tisch.meshes.indexOf(m); if (i >= 0) tisch.meshes.splice(i, 1); } }); }
    // Was auf der Tischplatte unter dem Brett liegt (Buch, Becher), solange ein Brett liegt ausblenden
    let verdeckt = [];
    function freiraeumen() {
      verdeckt.forEach(m => { m.visible = true; }); verdeckt = [];
      if (!gruppe) return;
      gruppe.updateMatrixWorld(true);
      const brett = new THREE.Box3().setFromObject(gruppe), k = new THREE.Box3();
      brett.expandByScalar(0.01);
      // zweimal: auch was auf dem Ausgeblendeten steht (Streuer auf dem Buch)
      const flaechen = [brett];
      for (let runde = 0; runde < 2; runde++) raum.traverse(m => {
        if (!m.isMesh || !m.visible || verdeckt.includes(m)) return;
        for (let o = m; o; o = o.parent) if (o === gruppe) return;
        k.setFromObject(m);
        if (k.min.y < bY - 0.005 || k.min.y > bY + 0.08) return;
        if (flaechen.some(f => k.min.x < f.max.x && k.max.x > f.min.x && k.min.z < f.max.z && k.max.z > f.min.z)) { verdeckt.push(m); flaechen.push(k.clone()); }
      });
      verdeckt.forEach(m => { m.visible = false; });
    }
    function aufbauen(neuesSpiel) {
      if (gruppe) { abmelden(gruppe); raum.remove(gruppe); }
      spiel = neuesSpiel; steine.clear();
      gruppe = new THREE.Group(); gruppe.position.set(SCH.x, bY, SCH.z); raum.add(gruppe);
      spiel.brett(gruppe, (m, p, groesse) => { m.position.copy(p); if (groesse) m.scale.set(groesse[2], groesse[1], groesse[0]); gruppe.add(m); });
      registriere(gruppe);
      freiraeumen();
    }
    // Größen sind als (u, y, v) angegeben; in der Gruppe liegt u auf z und v auf x
    function steineZeigen() {
      steine.forEach(st => { abmelden(st); gruppe.remove(st); }); steine.clear();
      spiel.steine(z).forEach(e => { const { id, farbe } = e; const st = spiel.stein(farbe, e); st.position.copy(spiel.pos(id)); gruppe.add(st); registriere(st); steine.set(id, st); });
    }
    function markenZeigen() {
      marken.forEach(m => gruppe.remove(m)); marken = [];
      if (z.ende || (gegner === 'computer' && z.dran === 1)) return;
      const alle = spiel.zuege(z).filter(m => !m.aussetzen);
      const punkt = (id, farbe, r = 0.008) => {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.002, 20), mat(farbe, 0.3, 0, farbe, 1.2));
        k.position.copy(spiel.pos(id)); k.position.y += auswahl !== null || !alle.some(m => m.nehmen) ? 0.001 : 0.012; gruppe.add(k); marken.push(k);
      };
      if (auswahl !== null) {
        punkt(auswahl, '#ffb567', 0.016);
        alle.filter(m => m.von === auswahl).forEach(m => punkt(m.id, '#6fe09a'));
      } else if (alle.some(m => m.nehmen)) alle.forEach(m => punkt(m.id, '#ff6a4a', 0.012));
      else if (spiel.marken) alle.filter(m => m.von === undefined).forEach(m => punkt(m.id, '#6fe09a'));
      else if (spiel.quellen) [...new Set(alle.map(m => m.von).filter(v => v !== undefined))].forEach(id => punkt(id, '#ffd36a'));
    }
    function ausfuehren(m) {
      if (m.id === 'wurf' && !m.wurf) m = { ...m, wurf: Q.wurf() };
      verlauf.push(z);
      const { s, effekte } = spiel.ziehe(z, m);
      z = s; auswahl = null; steineZeigen(); markenZeigen();
      effekte.forEach(e => {
        const st = steine.get(e.id); if (!st) return;
        if (e.art === 'fallen') { const nach = st.position.clone(); const von = nach.clone(); von.y += e.hoehe || 0.08; st.position.copy(von); anim.push({ st, von, nach, t: 0, dauer: 0.35 }); }
        if (e.art === 'ziehen') { const nach = st.position.clone(), von = spiel.pos(e.von); st.position.copy(von); anim.push({ st, von, nach, t: 0, dauer: 0.4, bogen: 0.03 }); }
        if (e.art === 'drehen') { st.rotation.x = Math.PI; anim.push({ st, dreh: true, t: 0, dauer: 0.45, nach: st.position.clone() }); }
      });
      zeigeStatus();
      fertig = () => weiter();
      if (!anim.length) { const f = fertig; fertig = null; f(); }
    }
    function weiter() {
      if (!ich.aktiv || z.ende) { zeigeStatus(); return; }
      const nur = spiel.zuege(z);
      const computer = gegner === 'computer' && z.dran === 1;
      if (computer) {
        denkt = true; zeigeStatus();
        setTimeout(() => { if (!ich.aktiv) { denkt = false; return; } const m = spiel.computer ? spiel.computer(z) : RG.besterZug(spiel.regeln, z, Q.waehle); denkt = false; if (m) ausfuehren(m); else zeigeStatus(); }, 380);
      } else if (nur.length === 1 && nur[0].aussetzen) {
        statusEl.textContent = (gegner === 'computer' ? 'Du kannst nicht setzen und musst aussetzen' : spiel.farben[z.dran] + ' muss aussetzen');
        denkt = true; setTimeout(() => { denkt = false; if (ich.aktiv) ausfuehren(nur[0]); }, 1300);
      } else zeigeStatus();
    }
    function zeigeStatus() {
      const f = spiel.farben, zus = spiel.zusatz ? spiel.zusatz(z, gegner) : '';
      let t;
      if (z.ende) t = z.sieger === null ? 'Unentschieden.' : gegner === 'computer' ? (z.sieger === 0 ? 'Du gewinnst!' : 'Der Computer gewinnt.') : f[z.sieger] + ' gewinnt!';
      else if (denkt && gegner === 'computer') t = 'Computer denkt …';
      else t = gegner === 'computer' ? `Du bist dran (${f[0]})` : f[z.dran] + ' ist dran';
      statusEl.textContent = t + zus;
    }
    ich.klick = ev => {
      if (anim.length || denkt || z.ende || (gegner === 'computer' && z.dran === 1)) return;
      // Züge ohne Feld (z. B. Würfeln) gehen mit jedem Tipp aufs Brett
      const frei = spiel.zuege(z).find(m => m.ueberall);
      if (frei) { ausfuehren(frei); return; }
      const r = canvas.getBoundingClientRect();
      zeiger.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      strahl.setFromCamera(zeiger, kamera);
      // Ebene des Spiels: liegend auf Höhe spiel.ebene oder als Wand quer zum Blick (v = 0)
      gruppe.updateMatrixWorld(true);
      const n = spiel.wand ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const punkt = spiel.wand ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, spiel.ebene, 0);
      const ebene = new THREE.Plane().setFromNormalAndCoplanarPoint(n.transformDirection(gruppe.matrixWorld), gruppe.localToWorld(punkt));
      const p = new THREE.Vector3();
      if (!strahl.ray.intersectPlane(ebene, p)) return;
      gruppe.worldToLocal(p);
      const id = spiel.feldAus(p.z, p.y, -p.x);
      const alle = spiel.zuege(z);
      const m = auswahl !== null ? alle.find(m => m.von === auswahl && m.id === id) : alle.find(m => m.von === undefined && m.id === id);
      if (m && !m.aussetzen) { auswahl = null; ausfuehren(m); return; }
      // Eigenen Stein wählen (Spiele, in denen ein Stein von einem Feld zum anderen zieht)
      auswahl = alle.some(m => m.von === id) ? id : null;
      markenZeigen();
    };
    ich.takt = roh => {
      if (!anim.length) return;
      const dt = Math.min(0.05, roh);
      anim.forEach(a => {
        a.t = Math.min(1, a.t + dt / a.dauer); const k = glatt(a.t);
        if (a.dreh) { a.st.rotation.x = Math.PI * (1 - k); a.st.position.y = a.nach.y + Math.sin(Math.PI * k) * 0.03; }
        else if (a.bogen) { a.st.position.lerpVectors(a.von, a.nach, k); a.st.position.y += Math.sin(Math.PI * k) * a.bogen; }
        else a.st.position.lerpVectors(a.von, a.nach, a.t * a.t);
      });
      anim = anim.filter(a => a.t < 1);
      if (!anim.length && fertig) { const f = fertig; fertig = null; f(); }
    };
    ich.blick = sofort => {
      const h = spiel.halb, ecken = [];
      gruppe.updateMatrixWorld(true);
      for (const u of [-h.u, h.u]) for (const v of [-h.v, h.v]) for (const y of [0, h.h]) ecken.push(gruppe.localToWorld(lok(u, y, v)));
      const mitte = gruppe.localToWorld(lok(0, h.h / 2, 0));
      ansichtBasis = spiel.wand || !steil() ? spiel.winkel : Math.min(74, spiel.winkel + 14); ansichtEcken = ecken; ansichtMitte = mitte;
      const r = AN.richtung(ansichtBasis, ansicht), richtung = new THREE.Vector3(r[0], r[1], r[2]);
      kameraAuf(ecken, mitte, richtung, leiste.offsetHeight || 56, (statusEl.offsetHeight || 40) + 14, sofort);
    };
    // Spiel auf den Tisch legen (ohne zu starten), z. B. damit im Raum das zuletzt gespielte Brett liegt
    ich.hinlegen = id => {
      if (ich.spiel === id && gruppe) return;
      ich.spiel = id; aufbauen(SPIELE[id]); z = spiel.start(); verlauf = []; auswahl = null; anim = []; fertig = null; steineZeigen();
    };
    ich.wegraeumen = () => { if (gruppe) { abmelden(gruppe); raum.remove(gruppe); gruppe = null; ich.spiel = null; freiraeumen(); } };
    ich.starten = id => {
      ich.hinlegen(id);
      ich.aktiv = true;
      tafel.hidden = true; karte.hidden = true;
      document.body.classList.add('schachmodus');
      leiste.hidden = false; statusEl.hidden = false;
      knopfGegner.textContent = gegner === 'computer' ? 'Gegner: Computer' : 'Gegner: zu zweit';
      tasten.clear(); ring.visible = false;
      ansicht = AN.neu(); ich.blick(false); markenZeigen(); weiter();
      document.getElementById('schachzu').focus();
    };
    ich.beenden = () => {
      if (!ich.aktiv) return;
      ich.aktiv = false; denkt = false;
      marken.forEach(m => gruppe.remove(m)); marken = [];
      leiste.hidden = true; statusEl.hidden = true;
      document.body.classList.remove('schachmodus');
      zeigeStation(tisch, false);
    };
    knopfGegner.addEventListener('click', () => {
      if (!ich.aktiv) return;
      gegner = gegner === 'computer' ? 'zwei' : 'computer';
      knopfGegner.textContent = gegner === 'computer' ? 'Gegner: Computer' : 'Gegner: zu zweit';
      markenZeigen(); weiter();
    });
    document.getElementById('schachzurueck').addEventListener('click', () => {
      if (!ich.aktiv || anim.length || denkt || !verlauf.length) return;
      z = verlauf.pop();
      while (gegner === 'computer' && z.dran === 1 && verlauf.length) z = verlauf.pop();
      auswahl = null; steineZeigen(); markenZeigen(); zeigeStatus();
    });
    document.getElementById('schachneu').addEventListener('click', () => {
      if (!ich.aktiv || anim.length || denkt) return;
      z = spiel.start(); verlauf = []; auswahl = null; steineZeigen(); markenZeigen(); zeigeStatus();
    });
    document.getElementById('schachzu').addEventListener('click', ich.beenden);
    // Für die Prüfungen
    window.raumTisch = {
      feldAufBild(id) { gruppe.updateMatrixWorld(true); const p = gruppe.localToWorld(spiel.pos(id)); return aufBild(p, canvas.clientWidth, canvas.clientHeight); },
      zustand: () => z && { c: z.c.slice(), dran: z.dran, ende: z.ende, sieger: z.sieger },
      ruhig: () => !anim.length && !denkt && !fertig,
      spiel: () => ich.spiel,
      zuege: () => spiel.zuege(z).map(m => ({ von: m.von, id: m.id })),
      zahl: () => verlauf.length,
      steine: () => steine.size
    };
    return ich;
  })();

  // Ein gemeinsamer Zugang für Eingaben, Bild und Leiste, egal welches Spiel auf dem Tisch liegt
  const tisch3d = {
    get aktiv() { return schach.aktiv || tischspiele.aktiv; },
    klick(ev) { (schach.aktiv ? schach : tischspiele).klick(ev); },
    beenden() { if (schach.aktiv) schach.beenden(); else tischspiele.beenden(); },
    blick(s) { (schach.aktiv ? schach : tischspiele).blick(s); },
    // Ziehen mit dem Finger: Ansicht um das Brett drehen (dx, dy in Pixeln)
    drehe(dx, dy) { if (!this.aktiv) return; ansicht = AN.ziehe(ansicht, dx, dy, ansichtBasis); this.blick(true); },
    besteAnsicht() { if (!this.aktiv) return; ansicht = AN.neu(); this.blick(false); },
    takt(roh) { schach.takt(roh); tischspiele.takt(roh); },
    starten(id) {
      // Das Leuchten des Platzes abschalten, sonst wirken die Farben auf dem Brett blass
      stationen.find(s => s.id === 'spieltisch').meshes.forEach(m => { if (m.userData.leuchtBasis) m.material.emissive.copy(m.userData.leuchtBasis); });
      if (id === 'schach') { tischspiele.wegraeumen(); schach.zeigen(true); schach.starten(); }
      else { schach.zeigen(false); tischspiele.starten(id); }
    }
  };
  document.getElementById('schachansicht').addEventListener('click', () => tisch3d.besteAnsicht());
  // Für die Prüfungen
  window.raumAnsicht = {
    zustand: () => ({ gier: ansicht.gier, neigung: ansicht.neigung, winkel: AN.winkel(ansichtBasis, ansicht) }),
    kamera: () => kamera.position.toArray(), mitte: () => ansichtMitte.toArray(),
    imBild: () => { const W = canvas.clientWidth, H = canvas.clientHeight; return ansichtEcken.length > 0 && ansichtEcken.every(e => { const q = aufBild(e, W, H); return q.z < 1 && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H; }); }
  };
  return tisch3d;
};
