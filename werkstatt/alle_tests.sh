#!/usr/bin/env bash
# Alle Prüfungen der Spieleseite. Aufruf: bash werkstatt/alle_tests.sh [schnell|voll]
#   schnell (Standard, ~5 min): statisch, Handyformat, App-Tests Brettspiele, Luftdrift, Teilen
#   voll (~20 min): zusätzlich alle Gegenproben (jeder absichtliche Fehler muss seinen Test rot machen)
cd "$(dirname "$0")/.." || exit 1
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
set -e
python3 werkstatt/seite_pruefen.py --gegenproben
python3 werkstatt/phasen_pruefen.py
python3 werkstatt/regeln_raum.py --pruefen
python3 werkstatt/zufall_zeit_pruefen.py --gegenproben
python3 werkstatt/zufall_zeit_pruefen.py
python3 werkstatt/schutz_pruefen.py --gegenproben
python3 werkstatt/schutz_pruefen.py
node werkstatt/tests/schutz_test.js
node werkstatt/tests/raum_regeln_test.js
python3 werkstatt/tests/gegenproben_phasen.py
node werkstatt/seite_handy.js
python3 werkstatt/tests/strecken_test.py
python3 werkstatt/tests/wahrzeichen_test.py
node werkstatt/tests/saeulen_test.js
for t in ebru perlen etappe ula driftpokal_v2 neon_ada raum aufbau brett muehle dame tavla ayo brett3d schach_figuren lernen schule optik stimmung effekte aussenmasse strecken wahrzeichen luft teilen; do node "werkstatt/tests/${t}_test.js"; done
if [ "${1:-schnell}" = voll ]; then
  for g in etappe aufbau brett muehle dame tavla ayo brett3d schach_figuren lernen schule optik stimmung effekte aussenmasse strecken wahrzeichen luft teilen; do python3 "werkstatt/tests/gegenproben_${g}.py"; done
  python3 werkstatt/tests/gegenproben_saeulen.py
  python3 werkstatt/tests/gegenproben_raum.py
fi
echo "Alle Prüfungen grün (${1:-schnell})."
