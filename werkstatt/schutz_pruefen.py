#!/usr/bin/env python3
"""S-W33: Prüft die geschützte Ausgabe. Aufruf: python3 werkstatt/schutz_pruefen.py [--gegenproben]
Baut mit einem Testpasswort aus dem Klartext der Seite (Repo ohne .git, werkstatt, docs, Tor-Dateien) und prüft:
AK-1 keine Marke aus dem Klartext in der Ausgabe, AK-5 weder Passwort noch Schlüssel in der Ausgabe, AK-9 Bau verweigert
zu kurze Passwörter und Pfade mit '..'; Ausgabe enthält nur Tor, Paket und Symbole."""
import hashlib, os, re, shutil, struct, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bau_schutz as B

WURZEL = Path(__file__).resolve().parent.parent
PW = "Pruef-Passwort-S-W33-nur-lokal"
ERLAUBT = {"index.html", "404.html", "tor.js", "sw.js", "paket.bin", ".nojekyll", "manifest.webmanifest", "bilder/symbole/neongaraj-192.png"}


def klartext(ziel):
    for e in WURZEL.iterdir():
        if e.name in (".git", "werkstatt", "docs", "__pycache__") or e.name in B.EIGENE:
            continue
        shutil.copytree(e, ziel / e.name) if e.is_dir() else shutil.copy(e, ziel / e.name)


def marken(kl, n=30):
    m = []
    for p in sorted(kl.rglob("*.html")):
        for t in re.findall(r"<title>([^<]{6,60})</title>", p.read_text(errors="ignore")):
            if t not in m and t != "Neon Garaj":
                m.append(t)
    for p in sorted(kl.rglob("*.js")):
        for t in re.findall(r"function ([A-Za-z]{10,30})\(", p.read_text(errors="ignore")):
            if t not in m:
                m.append(t)
    return m[:n]


def pruefen(ausgabe, kl, pw):
    probleme = []
    dateien = {p.relative_to(ausgabe).as_posix(): p for p in ausgabe.rglob("*") if p.is_file()}
    for r in dateien:
        if r not in ERLAUBT:
            probleme.append(f"AK-1 unerlaubte Datei in der Ausgabe: {r}")
    ms = marken(kl)
    if len(ms) < 10:
        probleme.append(f"AK-1 zu wenige Marken ({len(ms)})")
    for r, p in dateien.items():
        if r in ("manifest.webmanifest", "bilder/symbole/neongaraj-192.png"):
            continue
        b = p.read_bytes()
        for m in ms:
            if m.encode() in b:
                probleme.append(f"AK-1 Marke '{m}' in {r}")
        if pw.encode() in b:
            probleme.append(f"AK-5 Passwort in {r}")
        salz = b[4:20] if r == "paket.bin" else None
        if salz:
            k = hashlib.pbkdf2_hmac("sha256", pw.encode(), salz, B.RUNDEN, 32)
            if k in b or k.hex().encode() in b:
                probleme.append("AK-5 Schlüssel im Paket")
    return probleme


def bauen_test(tmp, pw=PW):
    kl, aus = tmp / "kl", tmp / "aus"
    kl.mkdir(); klartext(kl)
    B.bauen(kl, aus, pw)
    return kl, aus


def lauf():
    probleme = []
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); kl, aus = bauen_test(t)
        probleme += pruefen(aus, kl, PW)
        for pw, name in (("zu-kurz-15-zeich", "15 Zeichen"), ("", "leer")):
            try:
                B.paket(b"x", pw[:15]); probleme.append(f"AK-9 Passwort {name} wurde akzeptiert")
            except SystemExit:
                pass
        B.paket(b"x", "x" * 16)  # genau 16 ist erlaubt
        (kl / "..x").write_text("a")
        with tempfile.TemporaryDirectory() as t2:
            for bad in ("tor.js", "paket.bin"):
                (kl / bad).write_text("x")
                try:
                    B.bauen(kl, Path(t2) / "a", PW); probleme.append(f"AK-9 Name {bad} wurde akzeptiert")
                except SystemExit:
                    pass
                (kl / bad).unlink()
        sa = (aus / "paket.bin").read_bytes()
        with tempfile.TemporaryDirectory() as t3:
            B.bauen(kl, Path(t3) / "a", PW)
            if (Path(t3) / "a" / "paket.bin").read_bytes()[4:32] == sa[4:32]:
                probleme.append("PS-8 Salz oder Nonce gleich bei zwei Bauten")
        if len(sa) > B.MAX_PAKET:
            probleme.append("AK-9 Paket größer als die Grenze")
    return probleme


def gegenproben():
    fehler = []
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); kl, aus = bauen_test(t)
        if pruefen(aus, kl, PW):
            fehler.append("Fehlalarm: saubere Ausgabe wird beanstandet")
        # Verstoß 1: Klartextdatei in der Ausgabe
        shutil.copy(kl / "index.html", aus / "spiel.html")
        if not pruefen(aus, kl, PW): fehler.append("Klartextdatei nicht erkannt")
        (aus / "spiel.html").unlink()
        # Verstoß 2: Passwort im Tor
        (aus / "tor.js").write_text((aus / "tor.js").read_text() + f"\n// {PW}\n")
        if not any("Passwort" in p for p in pruefen(aus, kl, PW)): fehler.append("Passwort im Tor nicht erkannt")
        shutil.copy(B.TOR / "tor.js", aus / "tor.js")
        # Verstoß 3: Marke im Tor
        m = marken(kl)[0]
        (aus / "tor.js").write_text((aus / "tor.js").read_text() + f"\n// {m}\n")
        if not any("Marke" in p for p in pruefen(aus, kl, PW)): fehler.append("Marke im Tor nicht erkannt")
        shutil.copy(B.TOR / "tor.js", aus / "tor.js")
        # Verstoß 4: Klartext im Paket (ohne Verschlüsselung)
        (aus / "paket.bin").write_bytes(b"NGP1" + b"\0" * 28 + (kl / "index.html").read_bytes() + m.encode())
        if not any("Marke" in p for p in pruefen(aus, kl, PW)): fehler.append("unverschlüsseltes Paket nicht erkannt")
        # Verstoß 5: fester Schlüssel im Paket
        k = hashlib.pbkdf2_hmac("sha256", PW.encode(), b"\1" * 16, B.RUNDEN, 32)
        (aus / "paket.bin").write_bytes(b"NGP1" + b"\1" * 16 + b"\0" * 12 + k)
        if not any("Schlüssel" in p for p in pruefen(aus, kl, PW)): fehler.append("Schlüssel im Paket nicht erkannt")
        # Fehlalarm: Tor darf das Wort Passwort enthalten
        shutil.copy(B.TOR / "tor.js", aus / "tor.js")
        B.bauen(kl, aus, PW)
        if "Passwort" not in (aus / "index.html").read_text(): fehler.append("Tor ohne Wort Passwort (Annahme falsch)")
        if pruefen(aus, kl, PW): fehler.append("Fehlalarm: Wort Passwort im Tor")
        # Verstoß 6: Salz fest (Zufall ersetzt)
        alt = B.ZUFALL
        B.ZUFALL = lambda n: b"\7" * n
        try:
            B.bauen(kl, t / "a1", PW); B.bauen(kl, t / "a2", PW)
        finally:
            B.ZUFALL = alt
        if (t / "a1" / "paket.bin").read_bytes()[4:32] != (t / "a2" / "paket.bin").read_bytes()[4:32]:
            fehler.append("Prüfung der festen Zufallsquelle kaputt")
    return fehler


if __name__ == "__main__":
    if "--gegenproben" in sys.argv:
        f = gegenproben()
        if f:
            print("Gegenproben: FEHLER\n  " + "\n  ".join(f)); sys.exit(1)
        print("Gegenproben: ok (6 Verstöße erkannt, 2 Fehlalarme bleiben grün)")
    else:
        p = lauf()
        if p:
            print("schutz_pruefen: FEHLER\n  " + "\n  ".join(p)); sys.exit(1)
        print("schutz_pruefen: ok")
