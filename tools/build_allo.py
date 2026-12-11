"""Álló (3:4) mobil-változatok: Desktop-on lévő bővített fotókból assets/img/<név>-allo-{480,800,1600}.webp
(a 1600-as a natív szélesség, nem nagyít). A forrás is bekerül: tools/forras/img/<név>-allo.<ext>.
A build_gallery.py a <név>-allo-1600.webp meglétéből tudja, hogy van álló változat.
Futtatás: py tools/build_allo.py"""
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DESK = Path.home() / "Desktop"
SRC = ROOT / "tools" / "forras" / "img"
OUT = ROOT / "assets" / "img"

MAP = {  # galéria-név: Desktop-fájl
    "telihold-terasz": "telihold terasz.jpeg",
    "telihold-nappali": "telihold nappali.jpeg",
    "telihold-nappali2": "telihold nappali 2.jpeg",
    "telihold-konyha": "telihold konyha.jpeg",
    "telihold-halo": "telihold háló.jpeg",
    "felhold-nappali": "félhold nappali.jpeg",
    "felhold-etkezo": "félhold konyha.jpeg",
    "felhold-halo": "félhold hálo.jpeg",
    "holdfeny-nappali": "holdfény nappali.jpeg",
    "holdfeny-konyha": "holdfény konyha.jpeg",
    "holdfeny-halo1": "holdfény háló 2.jpeg",
    "holdfeny-halo2": "holdfény háló 1.jpeg",
    "kert": "udvar.jpeg",
    "kert-napozo": "udvar 2.jpeg",
    "terasz-pergola": "terasz asztal székek 2.jpeg",
    "terasz-etkezo": "terasz asztal székek.jpeg",
    "terasz-grill": "terasz.jpeg",
    "terasz-este": "Napfényes pergolás virágos udvar.png",
}

for name, f in MAP.items():
    p = DESK / f
    if not p.exists():
        print("HIÁNYZIK:", f); continue
    im = Image.open(p).convert("RGB")
    assert abs(im.width / im.height - 0.75) < 0.01, (f, im.size)
    shutil.copy(p, SRC / f"{name}-allo{p.suffix.lower()}")
    for w in (480, 800, 1600):
        w = min(w, im.width)
        out = OUT / f"{name}-allo-{ {480:480, 800:800, 1600:1600}[ [k for k in (480,800,1600) if min(k, im.width)==w][-1] ] }.webp"
        im.resize((w, round(w * 4 / 3)), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
    print("ok", name, im.size)
