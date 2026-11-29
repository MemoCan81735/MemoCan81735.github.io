// Blickwinkel am Spieltisch (S-W31): reine Rechnung ohne three.js, Zeit und Zufall.
// Die beste Ansicht eines Spiels (Winkel `basis` in Grad über der Tischplatte) ist der Start; Ziehen ändert nur die Abweichung
// `ans = { gier, neigung }` in Grad: gier dreht frei um das Brett, neigung ist auf 15° bis 86° Gesamtwinkel begrenzt.
(function () {
  const RAD = Math.PI / 180, MIN = 15, MAX = 86, K_GIER = 0.006, K_NEIGUNG = 0.004, TOTZONE = 10; // K in Bogenmaß je Pixel
  const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const rundGier = g => { const r = ((g + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };
  window.Raumansicht = {
    MIN, MAX, TOTZONE,
    neu: () => ({ gier: 0, neigung: 0 }),
    winkel: (basis, ans) => klemme(basis + ans.neigung, MIN, MAX),
    // dx und dy in Pixeln: nach rechts ziehen dreht zur Seite, nach unten ziehen blickt steiler von oben
    ziehe(ans, dx, dy, basis) {
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return ans; // ungültige Eingabe ändert nichts
      const neigung = klemme(ans.neigung + dy * K_NEIGUNG / RAD, MIN - basis, MAX - basis);
      return { gier: rundGier(ans.gier + dx * K_GIER / RAD), neigung };
    },
    // Einheitsvektor von der Brettmitte zur Kamera (x, y nach oben, z)
    richtung(basis, ans) {
      const a = this.winkel(basis, ans) * RAD, g = ans.gier * RAD;
      return [Math.cos(a) * Math.cos(g), Math.sin(a), -Math.cos(a) * Math.sin(g)];
    },
    istDrehen: weg => weg >= TOTZONE
  };
})();
