#!/usr/bin/env python3
"""S-W33: Prüft das öffentliche Repo der geschützten Seite: nur Tor, Paket und Symbole, Paket mit Kopf NGP1 und höchstens 20 MiB (wie MAX_PAKET im privaten Repo, S-W86),
kein Klartext (keine weiteren HTML- oder Skriptdateien). Der Klartext liegt im privaten Repo."""
import sys
from pathlib import Path
W = Path(__file__).resolve().parent.parent
ERLAUBT = {"index.html", "404.html", "tor.js", "sw.js", "paket.bin", ".nojekyll", "manifest.webmanifest",
           "bilder/symbole/neongaraj-192.png", "werkstatt/schutz_ausgabe_pruefen.py", "werkstatt/install_hooks.sh",
           "werkstatt/hooks/pre-commit", "werkstatt/hooks/pre-push", "werkstatt/README.md", ".gitignore", "LICENSE"}
p = []
for f in W.rglob("*"):
    r = f.relative_to(W)
    if f.is_file() and r.parts[0] != ".git" and "__pycache__" not in r.parts and r.as_posix() not in ERLAUBT:
        p.append(f"Datei nicht erlaubt (Klartext gehört ins private Repo): {r.as_posix()}")
pk = W / "paket.bin"
if not pk.exists() or pk.read_bytes()[:4] != b"NGP1":
    p.append("paket.bin fehlt oder hat keinen Kopf NGP1")
elif pk.stat().st_size > 20 * 1024 * 1024:
    p.append("paket.bin größer als 20 MiB")
if p:
    print("Schutz-Ausgabe: FEHLER\n  " + "\n  ".join(p)); sys.exit(1)
print("Schutz-Ausgabe: ok")
