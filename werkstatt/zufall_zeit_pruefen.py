#!/usr/bin/env python3
"""R-02 für den Spieleraum: Zufall und Uhrzeit entstehen nur in raum/quellen.js (Boundary).
Überall sonst in raum/*.js und raum/index.html ist `Math.random`, `new Date`, `Date.now` oder `performance.now`
nur auf Zeilen mit dem Vermerk `// takt` erlaubt (reiner Bedienungstakt der Oberfläche, keine Regel); in tischregeln.js und brettregeln.js
gilt auch der Vermerk nicht. Ausgenommen: quellen.js und die Bibliothek three.min.js.
Aufruf: python3 werkstatt/zufall_zeit_pruefen.py [--gegenproben]"""
import os, re, shutil, sys, tempfile

WURZEL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MUSTER = re.compile(r'Math\.random|new Date\b|Date\.now|performance\.now')
AUSGENOMMEN = {'quellen.js', 'three.min.js'}  # eigene Bibliothek (three.js) und die Quelle selbst
OHNE_TAKT = {'tischregeln.js', 'brettregeln.js'}  # Regeln und Computer: auch mit Vermerk kein Zufall und keine Zeit

def pruefe(wurzel):
    treffer = []
    ordner = os.path.join(wurzel, 'raum')
    for name in sorted(os.listdir(ordner)):
        if name in AUSGENOMMEN or not name.endswith(('.js', '.html')):
            continue
        for nr, zeile in enumerate(open(os.path.join(ordner, name), encoding='utf-8'), 1):
            if MUSTER.search(zeile) and ('// takt' not in zeile or name in OHNE_TAKT):
                treffer.append(f'raum/{name}:{nr}: {zeile.strip()[:90]}')
    return treffer

def haupt():
    t = pruefe(WURZEL)
    for z in t: print('FEHLER Zufall/Zeit außerhalb von quellen.js:', z)
    if not t: print('OK     Z1_zufall_zeit: Zufall und Uhrzeit nur in raum/quellen.js (oder Zeile mit "// takt")')
    return 1 if t else 0

def gegenproben():
    fehler = 0
    faelle = [
        ('Math.random in den Regeln', 'raum/tischregeln.js', '\nconst probe = Math.random();\n', True),
        ('new Date in index.html', 'raum/index.html', '\nconst probe = new Date();\n', True),
        ('Date.now in einer neuen Datei', 'raum/neu.js', 'const probe = Date.now();\n', True),
        ('performance.now ohne Vermerk', 'raum/index.html', '\nconst probe = performance.now();\n', True),
        ('Math.random mit Vermerk // takt in den Regeln', 'raum/tischregeln.js', '\nconst probe = Math.random(); // takt\n', True),
        ('Fehlalarm: performance.now mit Vermerk // takt', 'raum/index.html', '\nconst probe = performance.now(); // takt\n', False),
        ('Fehlalarm: Math.random in quellen.js', 'raum/quellen.js', '\nconst probe = Math.random();\n', False),
        ('Fehlalarm: Wort "Datum" im Text', 'raum/index.html', '\n// das Datum steht hier\n', False),
    ]
    for name, datei, zusatz, soll_rot in faelle:
        with tempfile.TemporaryDirectory() as tmp:
            kopie = os.path.join(tmp, 's'); os.makedirs(os.path.join(kopie, 'raum'))
            for f in os.listdir(os.path.join(WURZEL, 'raum')):
                if f.endswith(('.js', '.html')): shutil.copy(os.path.join(WURZEL, 'raum', f), os.path.join(kopie, 'raum', f))
            with open(os.path.join(kopie, datei), 'a', encoding='utf-8') as f: f.write(zusatz)
            rot = bool(pruefe(kopie))
        gut = rot == soll_rot
        fehler += not gut
        print(('OK     ' if gut else 'FEHLER ') + f'Gegenprobe "{name}": ' + ('rot' if rot else 'grün') + (' wie erwartet' if gut else ' (falsch)'))
    return 1 if fehler else 0

if __name__ == '__main__':
    sys.exit(gegenproben() if '--gegenproben' in sys.argv else haupt())
