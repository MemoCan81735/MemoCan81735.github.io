#!/usr/bin/env python3
"""S-W33: Baut aus dem Klartext der Seite die geschützte Fassung (Tor plus verschlüsseltes Paket).
Aufruf: NEONGARAJ_PASSWORT=... python3 werkstatt/bau_schutz.py <klartext-ordner> <ausgabe-ordner>
Paket 'NGP1': Kopf 4 B (als zusätzliche geprüfte Daten), Salz 16 B, Nonce 12 B, AES-256-GCM über ein gzip-Archiv
(je Datei: Pfadlänge 2 B, Pfad, Typlänge 1 B, Typ, Größe 4 B, Bytes). Schlüssel: PBKDF2-SHA256, 600000 Runden.
Zufall (Salz, Nonce) kommt aus os.urandom und wird nur hier erzeugt; Tests reichen ihn über ZUFALL hinein."""
import gzip, hashlib, mimetypes, os, shutil, struct, sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

KOPF = b"NGP1"
RUNDEN = 600000
MIN_PW = 16
MAX_PAKET = 15 * 1024 * 1024
TOR = Path(__file__).parent / "schutz"
EIGENE = {"tor.js", "sw.js", "paket.bin", "404.html"}
NICHT_AUSLIEFERN = {"werkstatt", "docs"}  # Werkzeuge und Notizen gehören nicht ins Paket
OEFFENTLICH = ["bilder/symbole/neongaraj-192.png", "manifest.webmanifest"]
ZUFALL = os.urandom


def typ_von(p):
    return {".webmanifest": "application/manifest+json", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
            ".html": "text/html; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml"}.get(
        p.suffix.lower()) or mimetypes.guess_type(p.name)[0] or "application/octet-stream"


def sammeln(wurzel):
    dateien = []
    for p in sorted(wurzel.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(wurzel).as_posix()
        if any(t.startswith(".") for t in rel.split("/")) and rel != ".nojekyll":
            continue
        if rel == ".nojekyll" or rel.split("/")[0] in NICHT_AUSLIEFERN:
            continue
        if ".." in rel.split("/") or rel.startswith("/"):
            raise SystemExit(f"Pfad nicht erlaubt: {rel}")
        if rel in EIGENE:
            raise SystemExit(f"Name belegt vom Tor: {rel}")
        dateien.append((rel, p))
    return dateien


def archiv(dateien):
    teile = []
    for rel, p in dateien:
        b = rel.encode(); t = typ_von(p).encode(); d = p.read_bytes()
        teile.append(struct.pack(">H", len(b)) + b + struct.pack(">B", len(t)) + t + struct.pack(">I", len(d)) + d)
    return gzip.compress(b"".join(teile), 9, mtime=0)


def paket(archiv_bytes, passwort):
    if len(passwort) < MIN_PW:
        raise SystemExit(f"Passwort zu kurz: mindestens {MIN_PW} Zeichen")
    salz, nonce = ZUFALL(16), ZUFALL(12)
    schluessel = hashlib.pbkdf2_hmac("sha256", passwort.encode(), salz, RUNDEN, 32)
    p = KOPF + salz + nonce + AESGCM(schluessel).encrypt(nonce, archiv_bytes, KOPF)
    if len(p) > MAX_PAKET:
        raise SystemExit(f"Paket zu groß: {len(p)} Bytes (Grenze {MAX_PAKET})")
    return p


def bauen(klartext, ausgabe, passwort):
    klartext, ausgabe = Path(klartext), Path(ausgabe)
    dateien = sammeln(klartext)
    if not any(r == "index.html" for r, _ in dateien):
        raise SystemExit("index.html fehlt im Klartext")
    p = paket(archiv(dateien), passwort)
    if ausgabe.exists():
        shutil.rmtree(ausgabe)
    ausgabe.mkdir(parents=True)
    (ausgabe / "paket.bin").write_bytes(p)
    for ziel in ("index.html", "404.html"):
        shutil.copy(TOR / "tor.html", ausgabe / ziel)
    shutil.copy(TOR / "tor.js", ausgabe / "tor.js"); shutil.copy(TOR / "sw.js", ausgabe / "sw.js")
    (ausgabe / ".nojekyll").write_text("")
    for rel in OEFFENTLICH:
        q = klartext / rel
        if q.exists():
            (ausgabe / rel).parent.mkdir(parents=True, exist_ok=True); shutil.copy(q, ausgabe / rel)
    return len(p), len(dateien)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    pw = os.environ.get("NEONGARAJ_PASSWORT", "")
    n, k = bauen(sys.argv[1], sys.argv[2], pw)
    print(f"Gebaut: {k} Dateien, Paket {n} Bytes")
