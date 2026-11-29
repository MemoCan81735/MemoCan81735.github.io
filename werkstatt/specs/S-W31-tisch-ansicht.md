# S-W31: Blickwinkel am Spieltisch frei drehen

**Status:** gebaut, freigegeben am 29.11.2026, 10:10
<!-- Freigabe durch den Betreiber im Projekt-Thread per Entscheidungskarte "Wie soll man am Spieltisch den Blickwinkel ändern?": "Mit dem Finger frei drehen" (29.11.2026, 10:10). -->

## Anlass
Der Betreiber fragte am 29.11.2026, ob man beim Spielen am Tisch den Winkel ändern kann und ob zusätzlich mit dem besten Winkel angefangen wird. Gewählt: freies Drehen mit dem Finger. Der Start mit der besten Ansicht gilt schon (Winkel je Spiel, S-W29) und bleibt: jedes Spiel startet mit seiner besten Ansicht, auch nach einem Drehen im vorigen Spiel.

## Anwendungsfall
- U-1: Der Besucher startet ein Spiel am Spieltisch (Schach, Vier gewinnt, Tic Tac Toe, Reversi, Dame, Mühle, Mangala, Tavla) und sieht das Brett in der besten Ansicht, ganz im Bild.
- U-2: Der Besucher zieht mit dem Finger über das Bild; die Ansicht dreht sich um das Brett (seitwärts ohne Anschlag, steiler oder flacher innerhalb von 15° bis 86°), das Brett bleibt ganz im Bild.
- U-3: Der Besucher tippt nach dem Drehen auf ein Feld oder einen Stein; das gemeinte Feld wird getroffen, der Computer antwortet.
- U-4: Der Besucher zieht sehr weit nach oben oder unten; die Ansicht bleibt im erlaubten Bereich, das Brett im Bild.
- U-5: Der Besucher tippt "Beste Ansicht"; die Kamera fährt zurück auf die beste Ansicht des Spiels.
- U-6: Der Besucher schließt das Spiel und startet es neu (oder ein anderes); es beginnt wieder mit der besten Ansicht.

## Umfang
- Neu `raum/ansicht.js` (reine Rechnung ohne three.js: Abweichung `gier` und `neigung` in Grad, Grenzen 15° und 86°, Totzone 10 Pixel, Richtung zur Kamera). Die beste Ansicht je Spiel (`winkel` des Spiels, im Hochformat steiler) ist der Ausgangswert und bleibt unverändert.
- `raum/tisch3d.js`: beide Blickfunktionen (Schach und Tischspiele) rechnen mit der Abweichung; `tisch3d.drehe(dx, dy)` und `besteAnsicht()`; jeder Start setzt die Abweichung auf null.
- `raum/index.html`: Ziehen am Tisch dreht erst ab 10 Pixeln Weg (kürzere Wege bleiben Antippen); wer gedreht hat, löst beim Loslassen kein Antippen aus. Neuer Knopf "Beste Ansicht" in der Leiste.
- Nicht enthalten: Drehen im übrigen Raum (dort dreht Ziehen schon das Umsehen), Zoomen, Ansicht merken (jeder Start beginnt mit der besten Ansicht), Drehen mit zwei Fingern.

## Akzeptanzkriterien
| Nr. | Kriterium | Test |
| --- | --- | --- |
| AK-1 | Aus U-1, U-6: Start und Neustart beginnen mit der besten Ansicht (Abweichung 0, Kamera wie am Anfang), Brett ganz im Bild | `raum_test.js` |
| AK-2 | Aus U-2: Ziehen um 120 Pixel dreht die Kamera um mindestens 20° um das Brett, Brett bleibt ganz im Bild; unter 10 Pixeln Weg dreht nichts | `raum_test.js`, `raum_regeln_test.js` |
| AK-3 | Aus U-3: nach dem Drehen trifft Antippen das gemeinte Feld (Tic Tac Toe Mitte), der Computer antwortet | `raum_test.js` |
| AK-4 | Aus U-4: Gesamtwinkel immer zwischen 15° und 86°, bei Extremwerten und bei Vier gewinnt (Basis 16°); Seitendrehen ohne Anschlag (volle Umdrehung = beste Richtung) | `raum_test.js`, `raum_regeln_test.js` |
| AK-5 | Aus U-5: "Beste Ansicht" stellt Winkel und Kameraplatz wie am Anfang her (unter 0,02 Abstand) | `raum_test.js` |

## Prüfszenarien
| Nr. | Kategorie | Szenario | Kriterium |
| --- | --- | --- | --- |
| PS-1 | Normal | Tic Tac Toe öffnen, um 120 Pixel nach links ziehen, Feld antippen | AK-2, AK-3 |
| PS-2 | Grenzwert | Genau 9,9 und 10 Pixel Weg: Antippen, dann Drehen | AK-2 |
| PS-3 | Grenzwert | 4000 Pixel nach unten und nach oben ziehen: 86° und 15° | AK-4 |
| PS-4 | Fehlerfall | Zittern des Fingers (4 und 6 Pixel) beim Antippen: keine Drehung | AK-2 |
| PS-5 | Missbrauch | Sehr viele kleine Bewegungen und extreme Werte (1e6 Pixel): Winkel bleibt in den Grenzen, Zahlen bleiben endlich | AK-4 |
| PS-6 | Wiederholbarkeit | Zweimal 30/20 Pixel = einmal 60/40 Pixel; Spiel schließen und neu starten: wieder beste Ansicht | AK-1, AK-2 |
| PS-7 | Normal | "Beste Ansicht" nach Drehen und Extremwerten | AK-5 |

## Gegenproben
`python3 werkstatt/tests/gegenproben_raum.py` (Auswahl `NUR="Ansicht"`): Ziehen dreht nicht, Zittern dreht (Totzone fehlt), Knopf ohne Wirkung, Neustart ohne beste Ansicht (alle vier machen `raum_test.js` rot); Neigung ohne Grenze nach oben und unten, Totzone entfernt, Drehen mit Anschlag (alle vier machen `raum_regeln_test.js` rot). Plus ungültige Zahlen (NaN, Infinity) ohne Wächter machen `raum_regeln_test.js` rot. Fehlalarme: Antippen ohne Bewegung und der Test "Zittern" bleiben mit unverändertem Code grün (jeder Lauf von `raum_test.js` ohne Mutation ist die Fehlalarm-Probe); bekannte Lücke: Schach-Start und Vier gewinnt nur als Rechnung, nicht im Browser.

## Technisches Design
- Schnittstellen: `Raumansicht` (`neu`, `ziehe`, `winkel`, `richtung`, `istDrehen`), `tisch3d.drehe` und `tisch3d.besteAnsicht`; die Kamera wird weiter über `kameraAuf` gesetzt, das die Entfernung so wählt, dass alle Ecken des Bretts im Bild liegen.
- Datenformat: keine gespeicherten Daten; die Abweichung lebt nur im Speicher und beginnt bei jedem Start bei null.
- Alternativen: (a) Knopf mit drei festen Winkeln (verworfen, der Betreiber wählte freies Drehen); (b) Drehen mit zwei Fingern (verworfen: Ziehen mit einem Finger ist einfacher, Antippen bleibt durch Totzone erhalten); (c) freies Ziehen mit einem Finger und Knopf zurück (gewählt).
- Entscheidung: (c).
- **Spur:** normal, sichtbare Änderung ohne Sicherheit, Daten, Geld oder neue Architektur (rund 60 Zeilen).
- Phasenplan: 29.11.2026, dem Betreiber gemeldet, nicht anwendbar: Phase 5 (Review vor dem Bau) nicht vorab, Ersatz: Zweitprüfung durch `gegenleser` nach dem Bau; Phase 13 (Abnahme am Handy) wartet auf den Betreiber.
- Zweitprüfung: siehe Abschnitt Messwerte und Rückblick.
- Design-Review: Eigenprüfung gegen Spec und Regeln der Seite (keine fremden Server, Tippflächen, Handyformat, R-02 Zeit und Zufall nicht berührt); keine unabhängige Prüfung vor dem Bau.

## Querschnitt
- Datenschutz: nichts gespeichert, keine Anfragen nach außen.
- Sicherheit: keine Eingabe außer Zeigerbewegungen; Werte werden auf endliche Winkel begrenzt.
- Barrierefreiheit: "Beste Ansicht" ist ein Knopf mit Text und Tastatur erreichbar; Drehen ist ein Zusatz, alle Spielzüge gehen weiter per Antippen ohne Drehen.
- Leistung: pro Zeigerbewegung eine Kamerarechnung mit 30 Schritten über acht Ecken, unauffällig; gemessen im Testbrowser ohne Ruckeln beim Ziehen.

## Kritische Testfälle
- PS-1: Drehen, dann Feld antippen
- PS-2: Totzone von 10 Pixeln
- PS-3: Grenzen 15° und 86°

## Clean Code
- Clean Code: Prüfergebnis: `ansicht.js` 24 Zeilen (reine Funktionen), Änderungen in `tisch3d.js` und `index.html` je unter 20 Zeilen; beide Blickfunktionen teilen dieselbe Rechnung statt Kopien.

## E2E
| Schritt | Test |
| --- | --- |
| U-1 | Start mit der besten Ansicht (keine Abweichung), Brett ganz im Bild |
| U-2 | Ziehen mit dem Finger dreht die Ansicht um das Brett (mindestens 20°), Brett bleibt ganz im Bild |
| U-3 | nach dem Drehen trifft Antippen das gemeinte Feld, der Computer antwortet |
| U-4 | extremes Ziehen nach unten stoppt bei höchstens 86°, Brett im Bild |
| U-5 | Knopf "Beste Ansicht" stellt Winkel und Kameraplatz wie am Anfang her |
| U-6 | nach Schließen und neuem Start steht wieder die beste Ansicht |

## Dokumentation
- Neu: werkstatt/specs/S-W31-tisch-ansicht.md
- Neu: raum/ansicht.js
- Aktualisiert: raum/tisch3d.js
- Aktualisiert: raum/index.html
- Aktualisiert: werkstatt/tests/raum_test.js
- Aktualisiert: werkstatt/tests/raum_regeln_test.js
- Aktualisiert: werkstatt/tests/gegenproben_raum.py
- Aktualisiert: werkstatt/README.md
- Aktualisiert: werkstatt/abnahme/S-W29-spieleraum.md

## Messwerte und Rückblick
- Bilder aus Spielersicht (Handyformat 412×915 und 915×412, Schach, beste Ansicht, gedreht, flach): `docs/notizen/spieleraum-ansicht-2026-11-29/` im Projektordner.
- Abnahme am Handy offen (Schritt U-13 in `werkstatt/abnahme/S-W29-spieleraum.md`).
