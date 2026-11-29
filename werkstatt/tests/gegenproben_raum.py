#!/usr/bin/env python3
"""Gegenproben zu S-W29: je ein absichtlicher Fehler in einer Kopie der Seite, der zuständige Test muss rot werden.
Aufruf: python3 werkstatt/tests/gegenproben_raum.py"""
import os, shutil, subprocess, sys, tempfile

WURZEL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEST = os.path.join(WURZEL, 'werkstatt', 'tests', 'raum_test.js')
FEHLER = [
    ('Zurück-Link im Spiel führt zur Startseite', 'raum/index.html', [("if (a) { e.preventDefault(); beiZurueck(); }", ''),
     ("if (istStartseite(w.location.pathname)) { beiStartseite(); return; }", '')], None, 'raum_spiel_zurueck'),
    ('Leiste schließt das Spiel nicht', 'raum/index.html', "document.getElementById('spielzu').addEventListener('click', schliesseSpiel);", '', 'raum_spiel'),
    ('Spiel-Adresse falsch', 'raum/index.html', "url: '../perlen/'", "url: '../perle/'", 'raum_adressen'),
    ('Ein Spiel fehlt an der Konsole', 'raum/index.html', "      { name: 'Ula Çarpsana!', url: '../ula/', text: 'Autoscooter-Crash im Feuerring.' }\n", '', 'raum_platz'),
    ('Spiel liegt nicht auf dem Fernseher', 'raum/index.html', '      rahmenAufBild();\n', '', 'raum_fernseher'),
    ('Esstisch ohne Spielfläche', 'raum/index.html', "flaeche: { ecken: [[eX - 0.45", "flaecheAus: { ecken: [[eX - 0.45", 'raum_flaeche'),
    ('Computer antwortet im 3D-Schach nicht', 'raum/tisch3d.js', 'fertig = () => { aufbauen(); zeigeStatus(); computerWennDran(); };', 'fertig = () => { aufbauen(); zeigeStatus(); };', 'raum_schach'),
    ('Vier gewinnt: Stein fällt nicht nach unten', 'raum/tischregeln.js', 'for (let r = 0; r < RE; r++) if (s.c[zelle(r, sp)] === null) { z.push({ id: sp, zelle: zelle(r, sp) }); break; }', 'for (let r = RE - 1; r >= 0; r--) if (s.c[zelle(r, sp)] === null) { z.push({ id: sp, zelle: zelle(r, sp) }); break; }', 'raum_tischspiel'),
    ('Tavla: Computer würfelt nicht', 'raum/tisch3d.js', "if (j.phase === 'wuerfeln') { plan = []; return { id: 'wurf', ueberall: true }; }", "if (j.phase === 'wuerfeln') { plan = []; return null; }", 'raum_tavla'),
    ('Neon Ada: Insel kommt nicht in den Raum', 'neon-ada/index.html', '    if (this.raum) this.raum.einsetzen(this.gruppe);\n', '\n', 'raum_modell'),
    ('Armband kommt nicht auf den Esstisch', 'raum/index.html', '    armbandBauen(geo, farben);\n', '\n', 'raum_armband'),
    ('Wand ohne Türöffnung', 'raum/index.html', 'box([wl, (TUER.h + H) / 2, TUER.z], [W, H - TUER.h, TUER.b + 2 * U], M.wand);', 'box([wl, H / 2, TUER.z], [W, H, TUER.b], M.wand);', 'raum_tuer'),
    ('Tür lässt sich nicht öffnen', 'raum/index.html', '      if (t && t.object.userData.tuer) { tuerOeffnen(); letzterTipp = null; return; }\n', '', 'raum_tuer'),
    ('Leuchteffekt ohne Kantenglättung', 'raum/index.html', 'samples: renderer.capabilities.isWebGL2 ? 4 : 0', 'samples: 0', 'raum_kanten'),
    ('Schwarze Figuren wieder hellbraun', 'raum/tisch3d.js', [("b: ['#060504', 0.5]", "b: ['#1d1512', 0.6]"), ("(farbe === 'b' ? dunkelMat : mat)", 'mat')], None, 'raum_farben'),
    ('Brett im Hochformat flach wie quer', 'raum/tisch3d.js', '(steil() ? 66 : 52)', '52', 'raum_farben'),
    ('Tavla: Wurf kommt nicht von außen', 'raum/tisch3d.js', "      if (m.id === 'wurf' && !m.wurf) m = { ...m, wurf: Q.wurf() };\n", '', 'raum_tavla'),
    ('Wanduhr: Stundenzeiger doppelt so schnell', 'raum/quellen.js', 'return { std: h * 30,', 'return { std: h * 60,', 'raum_uhr'),
    ('Tischspiele-Datei nicht eingebunden', 'raum/index.html', '<script src="tisch3d.js"></script>\n', '', 'raum_laden'),
    ('Perlen-Adapter ohne Formprüfung', 'raum/index.html', "return geo && Array.isArray(geo.perlen) && farben && typeof farben === 'object' ? { geo, farben } : null;", 'return { geo, farben };', 'raum_rahmen'),
    ('Ansicht: Ziehen dreht nicht', 'raum/index.html', [("{ ziehen.dreht = true; tisch3d.drehe(ev.clientX - ziehen.x0, ev.clientY - ziehen.y0); }", "{ ziehen.dreht = true; }"), ("else if (ziehen.dreht) tisch3d.drehe(ev.clientX - ziehen.x, ev.clientY - ziehen.y);", "")], None, 'raum_ansicht'),
    ('Ansicht: Zittern beim Antippen dreht', 'raum/index.html', "window.Raumansicht.istDrehen(weit)", "true", 'raum_ansicht'),
    ('Ansicht: Knopf Beste Ansicht ohne Wirkung', 'raum/tisch3d.js', "document.getElementById('schachansicht').addEventListener('click', () => tisch3d.besteAnsicht());", '', 'raum_ansicht'),
    ('Ansicht: neues Spiel startet nicht mit der besten Ansicht', 'raum/tisch3d.js', "ansicht = AN.neu(); ich.blick(false); markenZeigen(); weiter();", "ich.blick(false); markenZeigen(); weiter();", 'raum_ansicht'),
    ('Ansicht: Neigung ohne Grenze nach oben', 'raum/ansicht.js', 'MIN = 15, MAX = 86,', 'MIN = 15, MAX = 179,', 'raum_ansicht_grenze_oben', 'node'),
    ('Ansicht: Neigung ohne Grenze nach unten', 'raum/ansicht.js', 'MIN = 15, MAX = 86,', 'MIN = -80, MAX = 86,', 'raum_ansicht_grenze_unten', 'node'),
    ('Ansicht: Totzone entfernt', 'raum/ansicht.js', 'istDrehen: weg => weg >= TOTZONE', 'istDrehen: weg => true', 'raum_ansicht_totzone', 'node'),
    ('Ansicht: Drehen mit Anschlag statt frei', 'raum/ansicht.js', 'gier: rundGier(ans.gier + dx * K_GIER / RAD)', 'gier: klemme(ans.gier + dx * K_GIER / RAD, -90, 90)', 'raum_ansicht_umlauf', 'node'),
    ('Ansicht: Wächter gegen ungültige Zahlen entfernt', 'raum/ansicht.js', "if (!Number.isFinite(dx) || !Number.isFinite(dy)) return ans;", '', 'raum_ansicht_endlich', 'node'),
    ('Schach: Blick wieder steil', 'raum/tisch3d.js', 'hoch: 46, quer: 38', 'hoch: 66, quer: 52', 'raum_schach_unterscheiden'),
    ('Schach: Figuren nicht höher', 'raum/tisch3d.js', 'FIG_H = 1.3, FIG_B = 1.1', 'FIG_H = 1, FIG_B = 1', 'raum_schach_unterscheiden'),
    ('Schach: Weiß wieder fast wie das Feld', 'raum/tisch3d.js', "w: ['#e3c791', 0.55]", "w: ['#f1e6cf', 0.55]", 'raum_schach_unterscheiden'),
    ('Karte fehlt auf der Startseite', 'index.html', '<a class="karte" href="raum/">', '<a class="karte" href="raum/index.html">', 'raum_karte'),
]
env = dict(os.environ)
env.setdefault('NODE_PATH', subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip())
fehler = 0
nur = os.environ.get('NUR')
for name, datei, alt, neu, test, *art in FEHLER:
    if nur and not any(teil in name for teil in nur.split('|')):
        continue
    with tempfile.TemporaryDirectory() as tmp:
        kopie = os.path.join(tmp, 's')
        shutil.copytree(WURZEL, kopie, ignore=shutil.ignore_patterns('.git'))
        p = os.path.join(kopie, datei)
        t = open(p, encoding='utf-8').read()
        paare = alt if isinstance(alt, list) else [(alt, neu)]
        if any(t.count(a) != 1 for a, _ in paare):
            print(f'FEHLER Gegenprobe "{name}" greift nicht'); fehler += 1; continue
        for a, n in paare:
            t = t.replace(a, n)
        open(p, 'w', encoding='utf-8').write(t)
        skript = os.path.join(kopie, 'werkstatt', 'tests', 'raum_regeln_test.js') if art == ['node'] else TEST
        r = subprocess.run(['node', skript, kopie], env=env, capture_output=True, text=True, timeout=1500)
        rot = r.returncode != 0 and f'FEHLER {test}' in r.stdout
        fehler += not rot
        print(('OK     ' if rot else 'FEHLER ') + f'"{name}" -> {test} ' + ('rot' if rot else 'NICHT erkannt'))
sys.exit(1 if fehler else 0)
