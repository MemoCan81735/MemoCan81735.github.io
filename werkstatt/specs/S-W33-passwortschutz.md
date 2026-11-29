# S-W33: Neon Garaj mit Passwort schützen (verschlüsselte Seite)

**Status:** Entwurf, 29.11.2026

## Anlass
Der Betreiber fragte am 29.11.2026: "Kann ich neogaraj passwort geschützt machen". Er wählte per Entscheidungskarte "Verschlüsselte Seite mit Passwort" (29.11.2026, 13:15). GitHub Pages kann kein serverseitiges Passwort; ein im Browser-Code geprüftes Passwort wäre nur Sichtschutz. Echten Schutz gibt es nur, wenn die Seite verschlüsselt ausgeliefert wird.

## Anwendungsfall
Akteur: Betreiber und Freunde mit Passwort. Ziel: Nur wer das Passwort kennt, kann die Spiele öffnen. Gefühl: einmal Passwort eintippen, danach läuft alles wie bisher.
- U-1: Wer die Adresse öffnet, sieht nur ein Passwortfeld (Name, Symbol, kein Spielinhalt).
- U-2: Ein falsches Passwort zeigt eine ruhige Fehlermeldung, nichts wird freigegeben.
- U-3: Das richtige Passwort öffnet die Startseite mit allen Spielen; Spiele, Zurück-Links und Teilen funktionieren wie bisher.
- U-4: Ein Neuladen oder ein Direktlink auf ein Spiel fragt nicht erneut, solange der Tab (oder die App) offen ist; nach dem Schließen fragt die Seite wieder.
- U-5: Ohne Netz nach dem ersten Öffnen: Verhalten wie bisher (kein Offline-Versprechen).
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
| AK-4 | U-4: Neuladen im selben Tab: keine zweite Abfrage; neuer Tab ohne Sitzung: Abfrage | `schutz_test.js` |
| AK-5 | U-3: Kein Passwort und kein Schlüssel in Repo, Paket oder Tor (Suche: 0 Treffer); Passwort nur als Secret `NEONGARAJ_PASSWORT` | `schutz_pruefen.py` |
| AK-6 | Erfolgsmaß: Öffnen bis Startseite höchstens 4 s (Handyprofil, Paket höchstens 15 MB) | `schutz_test.js` |
| AK-7 | U-5: Paket verändert (1 Byte): Entschlüsselung scheitert mit Meldung, kein Teilinhalt | `schutz_test.js` |

## Prüfszenarien
| Nr. | Kategorie | Szenario | Kriterium |
| --- | --- | --- | --- |
| PS-1 | Normal | Richtiges Passwort, Startseite und Schach öffnen | AK-3 |
| PS-2 | Normal | Zurück-Link aus einem Spiel führt zur Startseite ohne neue Abfrage | AK-4 |
| PS-3 | Grenzwert | Passwort mit 1 und 200 Zeichen sowie Umlauten und Emoji | AK-2 |
| PS-4 | Fehlerfall | Falsches Passwort, danach richtiges: öffnet | AK-2 |
| PS-5 | Fehlerfall | Paket um 1 Byte verändert | AK-7 |
| PS-6 | Missbrauch | Direkter Aufruf von `/brettspiele/index.html` ohne Sitzung zeigt das Tor, nicht das Spiel | AK-1 |
| PS-7 | Missbrauch | 10 falsche Versuche in 5 s: Pause zwischen Versuchen, keine Sperre des Betreibers | AK-2 |
| PS-8 | Wiederholbarkeit | Bau zweimal mit gleichem Inhalt: Paket verschieden (neues Salz), beide entschlüsseln | AK-3, AK-5 |
| PS-9 | Wiederholbarkeit | Zweiter Besuch im selben Tab nach Neuladen | AK-4 |

## Gegenproben
Verstoß muss rot: Klartextdatei im öffentlichen Ordner; Passwort im Code; Salz fest statt zufällig; Paket ohne Authentifizierung. Fehlalarm muss grün bleiben: Tor mit dem Wort "Passwort" im Text, Paket mit Zufallsbytes.

## Technisches Design
- Schnittstellen: Browser `crypto.subtle` (PBKDF2, AES-GCM), Service Worker `sw.js` mit Nachricht `{art:"dateien", karte}`; Bau `bau_schutz.py <klartext-ordner> <ausgabe>`; Secret `NEONGARAJ_PASSWORT`.
- Datenformat: `paket.bin` Version 1: Kopf `NGP1`, Salz 16 B, Nonce 12 B, danach AES-GCM über ein Archiv (Pfad, Typ, Bytes). Im Tab nur `sessionStorage` mit abgeleitetem Schlüssel (kein Passwort).
- Alternativen: (a) Sichtschutz im Code (verworfen, kein Schutz); (b) privates Artifact (nur Betreiber); (c) Zugangsdienst davor (neuer Dienst); (d) je Spiel eigene Verschlüsselung (mehr Aufwand). Gewählt: ein Paket (vom Betreiber gewählt).
- Entscheidung: ein Paket plus Service Worker; Klartext in privatem Repo.
- Design-Review: offen, vor dem Bau durch `pruefer` (Sicherheit, kritisches Thema).
- **Spur:** kritisch (Sicherheit, Daten), über 150 Zeilen.
- Phasenplan: 29.11.2026; nicht anwendbar mit Grund: Phase 13 (Abnahme) wartet auf den Betreiber am Handy.

## Querschnitt
- Datenschutz: keine Anfragen an Fremdserver, keine Zählung; gespeichert wird nur der abgeleitete Schlüssel im Tab (`sessionStorage`).
- Sicherheit: AES-256-GCM, PBKDF2 600000 Runden, Salz und Nonce zufällig je Bau; Passwort nie im Repo; Grenzen siehe oben.
- Barrierefreiheit: Feld mit Beschriftung, Fehlermeldung als `role="alert"`, Tippfläche mindestens 44 px, Kontrast mindestens 4,5.
- Leistung: Entschlüsselung im Browser unter 2 s bei 15 MB; einmal je Tab.

## Freigaben (offen, einzeln per Karte)
1. Klartext in privates Repo verschieben und öffentliches Repo nur Tor und Paket.
2. Bau und Veröffentlichung mit dem Secret `NEONGARAJ_PASSWORT` in der Cloud-Umgebung.
3. Grenze "alter Verlauf bleibt öffentlich" zur Kenntnis genommen.
