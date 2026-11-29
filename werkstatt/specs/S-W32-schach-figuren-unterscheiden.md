# S-W32: Schachfiguren in der besten Ansicht gut unterscheiden

**Status:** gebaut, Variante C vorläufig gewählt (Betreiber hat die Auswahlkarte vom 29.11.2026 noch nicht beantwortet; bis dahin gilt die Empfehlung C)
<!-- Freigabe: offen. Eintragen: Karte "Welche Schach-Variante soll ich fest einbauen?" (29.11.2026, 12:20), Antwort und Zeit. -->

## Anlass
Der Betreiber schrieb am 29.11.2026: "Beim Schach will ich in der besten Ansicht wirklich die Figuren gut unterscheiden können." Befund aus dem Bild (Handyformat, `docs/notizen/spieleraum-ansicht-2026-11-29/schach-hoch-beste.png`): Bei 66° Blick von oben sehen Bauer, Läufer und Dame fast gleich aus, die weißen Figuren verschwimmen mit den hellen Feldern.

## Anwendungsfall
- U-1: Der Spieler startet Schach am Spieltisch (Handy hochkant oder quer) und sieht die Grundstellung in der besten Ansicht.
- U-2: Er erkennt auf einen Blick jede Figurenart: Bauer, Turm, Springer, Läufer, Dame, König, bei Weiß und Schwarz.
- U-3: Er erkennt weiße Figuren klar gegen helle Felder.
- U-4: Das Brett bleibt ganz im Bild, Tippen und Drehen (S-W31) funktionieren wie bisher.

## Umfang
- Beste Ansicht Schach flacher: 46° hochkant (vorher 66°), 38° quer (vorher 52°).
- Figuren 30 % höher und 10 % breiter (`FIG_H = 1.3`, `FIG_B = 1.1`); Kameraeinpassung rechnet die höheren Figuren mit.
- Weiße Figuren in Elfenbein `#e3c791` (vorher `#f1e6cf`).
- Nicht enthalten: andere Spiele, neue Figurenformen, Brettfarben.

## Akzeptanzkriterien (aus Spielersicht, Hochformat 412 px breit)
| Nr. | Kriterium | Test |
| --- | --- | --- |
| AK-1 | U-2: Bauer im Bild mindestens 26 px hoch; Läufer mindestens 12 px und König mindestens 24 px höher als der Bauer (Messwerte der gebauten Fassung im Rückblick) | `raum_test.js` |
| AK-2 | U-1: Blick im Hochformat höchstens 50° steil | `raum_test.js` |
| AK-3 | U-3: Farbabstand (RGB) weiße Figur zu hellem Feld mindestens 35 (vorher 28) | `raum_test.js` |
| AK-4 | U-4: Brett bleibt ganz im Bild, e2-e4 per Antippen geht, Brettbreite hinten mindestens 70 % der vorderen | `raum_test.js` (vorhandene Prüfungen) |

## Prüfszenarien
| Nr. | Kategorie | Szenario | Kriterium |
| --- | --- | --- | --- |
| PS-1 | Normal | Schach starten Hochformat, Höhen von Bauer, Läufer, König messen | AK-1 |
| PS-2 | Grenzwert | Werte knapp über den Schwellen gemessen (Bauer 30 statt 26) | AK-1 |
| PS-3 | Fehlerfall | Zurück auf 66°: Test rot | AK-2 |
| PS-4 | Missbrauch | Drehen (S-W31) bis 86° steil: Figuren bleiben im Bild | AK-4 (S-W31 `raum_ansicht`) |
| PS-5 | Wiederholbarkeit | Neustart und Beste Ansicht: dieselben Höhen | AK-1, S-W31 AK-1 |

## Gegenproben
`NUR="Schach:"`: Blick wieder steil, Figuren nicht höher, Weiß wieder fast wie das Feld (alle drei machen `raum_schach_unterscheiden` rot). Fehlalarm: unveränderter Code bleibt grün.

## Technisches Design
- Schnittstellen: nur Testhaken `raumSchach.kopfAufBild` und `raumSchach.farben`, sonst unverändert.
- Alles in `raum/tisch3d.js` (Konstanten `SCHACH_WINKEL`, `FIG_H`, `FIG_B`, Farbe), Testhaken `raumSchach.kopfAufBild` und `raumSchach.farben`.
- Datenformat: keine gespeicherten Daten.
- Alternativen: A nur flacher; B flacher plus höher; C zusätzlich Elfenbein (gewählt, empfohlen).
- Entscheidung: C (Empfehlung, Karte offen).
- Nachteil: schwarze Bauern verdecken etwas von der hinteren Reihe.
- **Spur:** normal, sichtbare Änderung (rund 15 Zeilen).
- Phasenplan: 29.11.2026, dem Betreiber gemeldet, nicht anwendbar: Phase 5 (Review vor dem Bau) nur als Eigenprüfung, keine unabhängige Prüfung (unter 150 Zeilen); Phase 13 (Abnahme am Handy) wartet auf den Betreiber.
- Design-Review: Eigenprüfung gegen Spec und Regeln der Seite.

## Querschnitt
- Datenschutz: nichts gespeichert, keine Anfragen.
- Sicherheit: keine neue Eingabe.
- Barrierefreiheit: höhere Kontraste und größere Figuren helfen; Bedienung unverändert.
- Leistung: gleiche Anzahl Dreiecke.

## Kritische Testfälle
- PS-1: Höhen im Bild
- PS-3: steiler Blick wird erkannt

## Clean Code
- Clean Code: Prüfergebnis: eine Konstantenzeile und drei Haken, keine Kopien.

## E2E
| Schritt | Test |
| --- | --- |
| U-1 | Blick höchstens 50° steil |
| U-2 | Bauer im Bild mindestens 26 px hoch |
| U-3 | weiße Figur und helles Feld unterscheiden sich um mindestens 35 |
| U-4 | Zug e2-e4 per Antippen, der Computer antwortet |

## Dokumentation
- Neu: werkstatt/specs/S-W32-schach-figuren-unterscheiden.md
- Aktualisiert: raum/tisch3d.js
- Aktualisiert: werkstatt/tests/raum_test.js
- Aktualisiert: werkstatt/tests/gegenproben_raum.py
- Aktualisiert: werkstatt/abnahme/S-W29-spieleraum.md

## Messwerte und Rückblick
- Gemessen Variante C (CSS px, Hochformat 412 breit): Bauer 30, Turm 34, Springer 44, Läufer 45, Dame 48, König 57; quer (915 breit): Bauer 35, Springer 54, Läufer 55, Dame 59, König 71.
- Bilder: `docs/notizen/spieleraum-schach-2026-11-29/` (A, B, C je hoch und quer).
- Abnahme am Handy offen.
