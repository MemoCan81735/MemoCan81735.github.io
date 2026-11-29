// Boundary für Zeit und Zufall des Spieleraums (R-02): Uhrzeit und Zufall entstehen nur hier.
// Regeln, Computer und Uhr bekommen sie hineingereicht; zur Prüfung gibt es werkstatt/zufall_zeit_pruefen.py.
(function () {
  const zufall = () => Math.random();
  window.Raumquellen = {
    zufall,                                                       // Zahl von 0 (einschließlich) bis 1 (ausschließlich)
    waehle: liste => liste[Math.floor(zufall() * liste.length)],  // ein Eintrag aus einer nicht leeren Liste
    wurf: () => [1 + Math.floor(zufall() * 6), 1 + Math.floor(zufall() * 6)],
    jetzt: () => new Date(),
    // Zeigerwinkel in Grad im Uhrzeigersinn ab 12 Uhr, rein aus dem hineingereichten Datum
    zeigerWinkel(d) {
      const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      return { std: h * 30, min: m * 6, sek: s * 6 };
    }
  };
})();
