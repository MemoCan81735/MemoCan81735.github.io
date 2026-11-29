# S-W33: Neon Garaj mit Passwort schützen (verschlüsselte Seite)

**Status:** freigegeben, 29.11.2026, 15:58
<!-- Freigaben des Betreibers per Entscheidungskarte im Projekt-Thread am 29.11.2026: Schutzweg verschlüsselte Seite (13:15), Klartext in privates Repo NeonCaycuma (15:29), Passwort als Secret NEONGARAJ_PASSWORT, das der Betreiber selbst anlegt (15:57), alter Verlauf bleibt lesbar zur Kenntnis genommen (15:58). -->

## Anlass
Der Betreiber fragte am 29.11.2026: "Kann ich neogaraj passwort geschützt machen". Er wählte per Entscheidungskarte "Verschlüsselte Seite mit Passwort" (29.11.2026, 13:15). GitHub Pages kann kein serverseitiges Passwort; ein im Browser-Code geprüftes Passwort wäre nur Sichtschutz. Echten Schutz gibt es nur, wenn die Seite verschlüsselt ausgeliefert wird.

## Anwendungsfall
Akteur: Betreiber und Freunde mit Passwort. Ziel: Nur wer das Passwort kennt, kann die Spiele öffnen. Gefühl: einmal Passwort eintippen, danach läuft alles wie bisher.
- U-1: Wer die Adresse öffnet, sieht nur ein Passwortfeld (Name, Symbol, kein Spielinhalt).
- U-2: Ein falsches Passwort zeigt eine ruhige Fehlermeldung, nichts wird freigegeben.
- U-3: Das richtige Passwort öffnet die Startseite mit allen Spielen; Spiele, Zurück-Links und Teilen funktionieren wie bisher.
- U-4: Ein Neuladen oder ein Direktlink auf ein Spiel fragt nicht erneut, solange der Tab (oder die App) offen ist; nach dem Schließen fragt die Seite wieder.
- U-5: Ohne Sitzung (neuer Tab, nach dem Schließen) führt jeder Direktlink auf ein Spiel zuerst zum Passwortfeld und danach zurück zu diesem Spiel.
- U-6: Ein beschädigtes Paket meldet einen Fehler und zeigt nie Teilinhalt.
- Erfolgsmaß: Öffnen bis Startseite höchstens 4 s am Handy; kein Klartext der Spiele im öffentlichen Repo (neue Stände).

## Umfang
- Ganze Seite verschlüsselt: ein Paket `paket.bin` (AES-256-GCM, Schlüssel per PBKDF2-SHA256, 600000 Runden, zufälliges Salz und Nonce je Bau) plus kleines Tor (`index.html`, `tor.js`, `sw.js`).
- Nach der Entschlüsselung liefert ein Service Worker die Dateien aus dem Speicher des Tabs aus, damit relative Adressen unverändert gelten.
- Klartext der Seite liegt künftig in einem **privaten** Repo (Vorschlag: `NeonCaycuma`, Ordner `seite/`); das öffentliche Repo `MemoCan81735.github.io` enthält nur Tor und Paket. Bau und Veröffentlichung mit `werkstatt/bau_schutz.py`.
- Nicht enthalten: Konten, Passwort pro Person, Zurücknehmen bereits veröffentlichter Stände.

## Grenzen (ehrlich, in die Abnahme)
1. Der **bisherige Verlauf** des öffentlichen Repos bleibt lesbar (Git-Verlauf, Zwischenspeicher, Internet-Archiv). Geschützt sind nur neue Stände. Vollständiger Schutz verlangt, dass der Betreiber das Repo neu anlegt (Claude kann keine Repos anlegen).
2. Wer das Paket herunterlädt, kann das Passwort offline raten; Schutz hängt an der Stärke (Vorschlag: mindestens 4 Zufallswörter oder 16 Zeichen).
3. Wer das Passwort kennt, kann die Spiele weitergeben.

## Akzeptanzkriterien
| Nr. | Kriterium | Test |
| --- | --- | --- |
| AK-1 | U-1: Vor Eingabe enthält keine ausgelieferte Datei einen Spieltitel, Spielcode oder Bildnamen aus dem Klartext (Suche nach 30 Marken: 0 Treffer) | `schutz_test.js` |
| AK-2 | U-2: Falsches Passwort (leer, 1 Zeichen, 200 Zeichen, richtiges plus Leerzeichen): Fehlermeldung, kein Inhalt, nächster Versuch erst nach 1 s Pause | `schutz_test.js` |
| AK-3 | U-3: Richtiges Passwort: Startseite sichtbar, 12 Stichproben-Seiten laden mit Status 200 und demselben Inhalt wie im Klartext (Hash gleich) | `schutz_test.js` |
| AK-4 | U-4: Neuladen im selben Tab (Seite und Spiel): keine zweite Abfrage; neuer Tab ohne Sitzung: Abfrage | `schutz_test.js` |
| AK-5 | U-3: Kein Passwort und kein Schlüssel in Repo, Paket oder Tor (Suche: 0 Treffer); Passwort nur als Secret `NEONGARAJ_PASSWORT` | `schutz_pruefen.py` |
| AK-6 | Erfolgsmaß: Öffnen bis Startseite höchstens 4 s (Handyprofil, Paket höchstens 15 MB) | `schutz_test.js` |
| AK-7 | U-6: Paket verändert (1 Byte je im Kopf, Salz, Nonce, Daten, Prüfsumme, 5 Läufe): Entschlüsselung scheitert mit Meldung, kein Teilinhalt | `schutz_test.js` |
| AK-8 | U-5: Direktlink `/brettspiele/` ohne Sitzung zeigt das Tor (`404.html` ist das Tor) und öffnet nach richtigem Passwort genau dieses Spiel | `schutz_test.js` |
| AK-9 | U-3: Bau verweigert Passwörter unter 16 Zeichen und Pfade mit `..` oder absolutem Anfang; Paket höchstens 15 MB | `schutz_pruefen.py` |

## Prüfszenarien
| Nr. | Kategorie | Szenario | Kriterium |
| --- | --- | --- | --- |
| PS-1 | Normal | Richtiges Passwort, Startseite und Schach öffnen | AK-3 |
| PS-2 | Normal | Zurück-Link aus einem Spiel führt zur Startseite ohne neue Abfrage | AK-4 |
| PS-3 | Grenzwert | Passwort mit 1 und 200 Zeichen sowie Umlauten und Emoji | AK-2 |
| PS-4 | Fehlerfall | Falsches Passwort, danach richtiges: öffnet | AK-2 |
| PS-5 | Fehlerfall | Paket um 1 Byte verändert | AK-7 |
| PS-6 | Missbrauch | Direkter Aufruf von `/brettspiele/index.html` ohne Sitzung zeigt das Tor, nicht das Spiel; mit Sitzung öffnet er das Spiel | AK-1, AK-8 |
| PS-10 | Missbrauch | Passwort mit 15 Zeichen beim Bau und Archivpfad `../x`: Bau bricht ab | AK-9 |
| PS-11 | Fehlerfall | Neuer Bau veröffentlicht, alter Tab mit alter Paketkennung: Rückkehr zum Tor | AK-4 |
| PS-7 | Missbrauch | 10 falsche Versuche in 5 s: Pause zwischen Versuchen, keine Sperre des Betreibers | AK-2 |
| PS-8 | Wiederholbarkeit | Bau zweimal mit gleichem Inhalt: Paket verschieden (neues Salz), beide entschlüsseln | AK-3, AK-5 |
| PS-9 | Wiederholbarkeit | Zweiter Besuch im selben Tab nach Neuladen | AK-4 |

## Gegenproben
Verstoß muss rot: Klartextdatei im öffentlichen Ordner; Passwort im Code; Salz fest statt zufällig; Paket ohne Authentifizierung. Fehlalarm muss grün bleiben: Tor mit dem Wort "Passwort" im Text, Paket mit Zufallsbytes.

## Technisches Design
- Schnittstellen: Browser `crypto.subtle` (PBKDF2, AES-GCM), Service Worker `sw.js` mit Nachricht `{art:"dateien", karte}`; Bau `bau_schutz.py <klartext-ordner> <ausgabe>`; Secret `NEONGARAJ_PASSWORT`.
- Datenformat: `paket.bin` Version 1: Kopf `NGP1` (4 B, als zusätzliche authentifizierte Daten in GCM), Salz 16 B, Nonce 12 B, danach AES-GCM über ein gzip-komprimiertes Archiv (je Datei: Pfadlänge 2 B, Pfad UTF-8, Größe 4 B, Bytes; Pfade ohne `..` und ohne führenden `/`). Im Tab nur `sessionStorage`: abgeleiteter Schlüssel (hex) und Paketkennung (erste 8 B der Prüfsumme), nie das Passwort.
- Ablauf: Tor holt `paket.bin`, entschlüsselt, schickt die Dateikarte per `postMessage` an `sw.js`, wartet auf die Bestätigung und lädt dann die gemerkte Zieladresse. Nach Neuladen oder Direktlink (alle unbekannten Pfade liefern `404.html`, das ist das Tor) entschlüsselt das Tor mit dem Schlüssel aus `sessionStorage` neu, ohne Passwortfrage. Ohne Sitzung zeigt das Tor die Abfrage. Der SW hält die Karte nur im Arbeitsspeicher; ist sie weg, antwortet er mit dem Tor.
- Grenze: `sessionStorage` und SW gelten für den ganzen Ursprung `memocan81735.github.io`; die Seite hat keine Eingabe von Fremden, ein Schlüssel im Tab ist so lesbar wie das Passwort-Eingabefeld. Passwortpflicht: mindestens 16 Zeichen (Bau prüft).
- Messweg Leistung: Playwright, Handyprofil 412×915, CPU-Drosselung 4×, Netz lokal; Netzzeit (Mobilfunk 12 MB) steht nicht in den 4 s und wird in der Abnahme am Handy gemessen.
- Alternativen: (a) Sichtschutz im Code (verworfen, kein Schutz); (b) privates Artifact (nur Betreiber); (c) Zugangsdienst davor (neuer Dienst); (d) je Spiel eigene Verschlüsselung (mehr Aufwand). Gewählt: ein Paket (vom Betreiber gewählt).
- Entscheidung: ein Paket plus Service Worker; Klartext in privatem Repo.
- Design-Review: 29.11.2026 durch `gegenleser` (Sonnet; Vorgabe des Betreibers: kein Opus), 11 Befunde (2 hoch, 5 mittel, 4 niedrig), eingearbeitet in Ablauf, Datenformat, AK-7 bis AK-9 und PS-10, PS-11. Keine Prüfung durch Opus, weil der Betreiber Opus ausgeschlossen hat.
- **Spur:** kritisch (Sicherheit, Daten), über 150 Zeilen.
- Phasenplan: 29.11.2026; nicht anwendbar mit Grund: Phase 13 (Abnahme) wartet auf den Betreiber am Handy.

## Querschnitt
- Datenschutz: keine Anfragen an Fremdserver, keine Zählung; gespeichert wird nur der abgeleitete Schlüssel im Tab (`sessionStorage`).
- Sicherheit: AES-256-GCM, PBKDF2 600000 Runden, Salz und Nonce zufällig je Bau; Passwort nie im Repo; Grenzen siehe oben.
- Barrierefreiheit: Feld mit Beschriftung, Fehlermeldung als `role="alert"`, Tippfläche mindestens 44 px, Kontrast mindestens 4,5.
- Leistung: Entschlüsselung im Browser unter 2 s bei 15 MB; einmal je Tab.

## Kritische Testfälle
- PS-6: Direktlink ohne Sitzung zeigt das Tor, auch im selben Profil mit gefülltem Zwischenspeicher
- PS-3: falsche Passwörter an den Grenzen öffnen nichts
- PS-5: ein verändertes Byte je Bereich öffnet nichts
- PS-10: zu kurzes Passwort und Pfad mit .. brechen den Bau ab
- PS-11: neues Paket schickt alte Tabs zurück zum Tor

## Freigaben (erteilt am 29.11.2026, einzeln per Karte)
1. Klartext in privates Repo `NeonCaycuma/seite` verschieben; öffentliches Repo nur Tor und Paket.
2. Secret `NEONGARAJ_PASSWORT`: der Betreiber legt es selbst an.
3. Grenze "alter Verlauf bleibt öffentlich" zur Kenntnis genommen.

## Prüfung im Betrieb
Tests mit Klartext (`alle_tests.sh`, Handyformat) laufen im privaten Repo auf `seite/`; im öffentlichen Repo läuft nur `schutz_pruefen.py` und `schutz_test.js`.
