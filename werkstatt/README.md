# Werkstatt der Spieleseite

Prüfungen, bevor etwas auf die Seite kommt (Shift Left):

- `bash werkstatt/install_hooks.sh` einmal je Klon: Commit prüft statisch, Push prüft Gegenproben und Handyformat.
- `python3 werkstatt/phasen_pruefen.py`: Tore der 14 Phasen in jeder Spec ab 04.11.2026 (aus der App-Vorlage übernommen, läuft vor jedem Commit), Gegenproben `werkstatt/tests/gegenproben_phasen.py`.
- `werkstatt/fehlerliste.md`: spät gefundene Fehler mit frühester Stufe (Rückblick nach jeder Änderung).
- `python3 werkstatt/seite_pruefen.py` statisch (Grundgerüst, keine fremden Server, Verweise, Zurück-Link, Symbol, Anonymität, keine Fachsprache).
- `python3 werkstatt/seite_pruefen.py --gegenproben` prüft die Prüfung selbst (12 Verstöße müssen rot, 6 erlaubte Fälle grün bleiben).
- `node werkstatt/seite_handy.js` lädt alle Seiten bei 412×915 und 915×412 mit Playwright.
- `bash werkstatt/alle_tests.sh` alles zusammen (läuft vor jedem Push); `bash werkstatt/alle_tests.sh voll` zusätzlich alle Gegenproben.
- App-Tests in `werkstatt/tests/`: `driftpokal_v2_test.js` (S-W28: Driftpokal v2, Bau mit `bau_driftpokal_v2.py <dist/driftpokal-v2.html>`, Zurück-Link im Querformat, Rennen startet), `neon_ada_test.js` (S-W27: Neon Ada, Zurück-Links, Prüfhaken, gesperrte Karte per Adresse), `raum_regeln_test.js` (S-W29 Umbau: Regeln, Computer, Zufallsquelle und Uhrzeit ohne Browser; dazu `zufall_zeit_pruefen.py [--gegenproben]`: Zufall und Uhrzeit nur in `raum/quellen.js`, sonst Zeile mit `// takt`), `raum_test.js` (S-W29: Spieleraum, Schilder, Spielfenster, Zurück-Link im Spiel führt in den Raum, Brettspiele in 3D, `gegenproben_raum.py`; Regeln von Dame, Mühle, Mangala und Tavla kopiert `regeln_raum.py` aus den Brettspielen nach `raum/brettregeln.js`, `--pruefen` meldet eine veraltete Kopie), `raum_test.js` prüft auch S-W32 (Schach: Figuren in der besten Ansicht gut unterscheidbar, Höhen im Bild, Farbabstand), `raum_test.js` enthält auch S-W31 (Tisch-Ansicht: beste Ansicht je Spiel, Drehen mit dem Finger über `raum/ansicht.js`, Knopf "Beste Ansicht"; Rechnung in `raum_regeln_test.js`), `aufbau_test.js` (S-W25: Auswahl mit Kacheln, Kopfzeile, gleiche Abschnitte, Tippflächen, Querformat; Bilder mit `BILDER=ordner`), `brett_test.js` (S-W02), `muehle_test.js` (S-W15, Bilder mit `BILDER=ordner`), `tavla_test.js` (S-W24, Tavla, `gegenproben_tavla.py`, Bilder mit `BILDER=ordner`), `ayo_test.js` (S-W30, Ayo: Regeln, Schlagen, Kette, Füttern, Grand Slam, Ende, Speicher, Übung, Stärke, 2D, 3D, Lernhilfe, Zurück, `gegenproben_ayo.py`, Bilder mit `BILDER=ordner`), `dame_test.js` (S-W23, Dame: Regeln, Schlagzwang, Übung, Stärke, Hilfe, Speicher, Bilder mit `BILDER=ordner`), `brett3d_test.js` (S-W05), `schach_figuren_test.js` (S-W06), `lernen_test.js` (S-W07), `schule_test.js` (S-W08), `optik_test.js` (S-W09), `stimmung_test.js` (S-W10), `strecken_test.py` und `strecken_test.js` (S-W11), `wahrzeichen_test.py` und `wahrzeichen_test.js` (S-W12 bis S-W14), `saeulen_test.js` (S-W16, Säulen und großes Schild, `gegenproben_saeulen.py`), `etappe_test.js` (S-W17), `ebru_test.js` (S-W18, seit S-W21 Ebru 2.0 mit klassischer Fassung unter `ebru-klassisch/`, Bau mit `bau_ebru.py <build/ebru2.html>`), `luft_test.js` (S-W03), `teilen_test.js` (S-W04), je mit `gegenproben_*.py`. Einzelne Tests mit `NUR=name`.
- Passwortschutz (S-W33): `bau_schutz.py <klartext> <ausgabe>` baut Tor und verschlüsseltes Paket (Passwort nur aus `NEONGARAJ_PASSWORT`, mindestens 16 Zeichen), `schutz_pruefen.py [--gegenproben]` prüft die Ausgabe, `tests/schutz_test.js` prüft Tor, Paket und Dienst im Browser; Quellen des Tors in `werkstatt/schutz/`.
- `teilen.js` im Hauptordner ist der gemeinsame Baustein zum Teilen von Ergebnissen.

Specs: `werkstatt/specs/`. Symbole: `bilder/symbole/`.

## Ablauf in 14 Phasen (verbindlich seit 04.11.2026)
Gilt für jede neue Funktion in einem Spiel. Quelle: `/mnt/project-files/vorlagen/app-vorlage/docs/phasen.md`. Jede Phase hat ein Tor, ohne Tor keine nächste Phase.
1. Anforderung und Motivation (Anlass in der Spec, bei neuen Spielen `anforderungen.md`), 2. Anwendungsfälle (U-1 bis U-n), 3. Technisches Design (Schnittstellen, Datenformat, Alternativen, Entscheidung),
4. Architektur und Querschnitt (Schichten, Datenschutz, Sicherheit, Barrierefreiheit, Leistung), 5. Design-Review durch einen zweiten Agenten vor dem Bauen,
6. Prüfszenarien und 1 bis 5 kritische Testfälle, Test rot vor Code, 7. Implementierung, 8. Tests und Gegenproben, 9. Clean Code, 10. E2E je Schritt U-n mit Bild aus Spielersicht,
11. Veröffentlichung (Version, Änderung, Rückweg, Linkprüfung, Lizenzen), 12. Dokumentation, 13. Abnahme am Handy, 14. Rückblick mit Messwerten und Fehlerliste.
Die Spec-Abschnitte heißen wie in der Vorlage (`Technisches Design`, `Querschnitt`, `Kritische Testfälle`, `Clean Code`, `E2E`, `Dokumentation`, `Veröffentlichung`, `Rückblick`); `phasen_pruefen.py` prüft sie je Status.
Abweichung zur Vorlage: Die Spiele sind bewusst je eine HTML-Datei ohne `src/`; die 400-Zeilen-Grenze gilt daher für neue Klassen, das Ergebnis steht als Satz unter "Clean Code".

## Erlebnis prüfen (Pflicht bei sichtbaren Änderungen, seit 04.11.2026)
Shift Left fängt technische Fehler; Fehler im Erlebnis (zu schwach, nicht lesbar, nicht wie das Original) fielen bisher erst am Handy auf. Deshalb:
1. **Aus Spielersicht prüfen:** Vor dem Veröffentlichen mindestens ein Bild aus dem laufenden Spiel (Spielerkamera, Handyformat), auf dem die Änderung zu sehen ist, selbst ansehen und der Meldung beilegen. Einzelvorschauen ersetzen das nicht. Ohne dieses Bild ist die Änderung nicht fertig.
2. **Wahrnehmung als Zahl in die Spec:** Für alles Sichtbare messbare Kriterien aus Spielersicht (Mindestgröße in Pixeln bei festem Abstand, Kontrast, Sichtdauer, Sekunden bis zum Wow-Moment), mit Test.
3. **Vorher zeigen:** Bei sichtbaren Änderungen mit Geschmacksfrage zwei oder drei Varianten als Bild zur Auswahl vorlegen, bevor gebaut wird; bis zur Antwort an der empfohlenen weiterarbeiten.
4. **Nächsten Schritt mitdenken:** Naheliegende Erweiterungen (bei Nachbauten echter Orte: Namen, echte Formen, Details) selbst anbieten oder in die Spec aufnehmen, statt auf die Nachfrage zu warten.
5. **Spiele-Maßstab:** Jede Spiel-Spec prüft die zehn Merkmale aus `/mnt/project-files/docs/allgemein/spiele-qualitaet.md`.
