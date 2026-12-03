"""Képek WebP-be (480 + 800 + eredeti/max 1600 px) és ikonok (SVG, ICO, apple-touch-icon).

Futtatás a Holdudvar-zold mappából:  py tools/build_assets.py <inter-tight-variable.ttf>
Forrás: a v2 („Holdudvar vendeghaz claude design”) valós fotói — az eredetit nem módosítja.
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "forras" / "img"  # a v2 eredeti fotói, átmásolva
OUT = ROOT / "assets" / "img"
ICONS = ROOT / "assets" / "icons"

PHOTOS = [
    "kert", "udvar", "kert-napozo", "terasz-pergola", "terasz-este", "terasz-grill", "terasz-etkezo",
    "telihold-terasz", "telihold-nappali", "telihold-nappali2", "telihold-konyha", "telihold-halo", "telihold-furdo",
    "felhold-nappali", "felhold-etkezo", "felhold-halo", "felhold-eloszoba",
    "holdfeny-nappali2", "holdfeny-nappali", "holdfeny-konyha", "holdfeny-halo1", "holdfeny-halo2",
]

INK, IVORY = "#202321", "#F5F3EE"
ICON_BG, ICON_FG = "#0A3834", "#F4F1EA"  # favikon: petrol alap, törtfehér H (user, 2026-12-03)


def photos():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in PHOTOS:
        im = Image.open(SRC / f"{name}.jpg").convert("RGB")
        w, h = im.size
        for target in (480, 800, 1600):
            tw = min(target, w)
            th = round(h * tw / w)
            im.resize((tw, th), Image.LANCZOS).save(OUT / f"{name}-{target}.webp", "WEBP", quality=80, method=6)
        print(name, (w, h))
    og = Image.open(SRC / "og-image.jpg").convert("RGB")
    og.save(OUT / "og-image.jpg", quality=85)


def h_path(ttf):
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.boundsPen import BoundsPen
    font = instantiateVariableFont(TTFont(ttf), {"wght": 800})
    gs = font.getGlyphSet()
    gname = font.getBestCmap()[ord("H")]
    bp = BoundsPen(gs); gs[gname].draw(bp)
    xmin, ymin, xmax, ymax = bp.bounds
    pen = SVGPathPen(gs); gs[gname].draw(pen)
    return pen.getCommands(), (xmin, ymin, xmax, ymax)


def icons(ttf):
    ICONS.mkdir(parents=True, exist_ok=True)
    d, (x0, y0, x1, y1) = h_path(ttf)
    gw, gh = x1 - x0, y1 - y0
    s = 17 / gh  # 32-es vásznon 17 egység magas betű
    tx = (32 - gw * s) / 2 - x0 * s
    ty = (32 + gh * s) / 2 + y0 * s
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
           f'<rect width="32" height="32" rx="6" fill="{ICON_BG}"/>'
           f'<path fill="{ICON_FG}" transform="translate({tx:.3f} {ty:.3f}) scale({s:.5f} {-s:.5f})" d="{d}"/></svg>')
    (ROOT / "favicon.svg").write_text(svg, encoding="utf-8")

    # raszter: ugyanaz a körvonal Pillow-poligonként (a H csak egyenes szakaszokból áll)
    from fontTools.pens.recordingPen import RecordingPen
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    font = instantiateVariableFont(TTFont(ttf), {"wght": 800})
    gs = font.getGlyphSet(); rec = RecordingPen(); gs[font.getBestCmap()[ord("H")]].draw(rec)
    contours, cur = [], []
    for op, pts in rec.value:
        assert op in ("moveTo", "lineTo", "closePath", "endPath"), op
        if op in ("moveTo", "lineTo"): cur.append(pts[0])
        else: contours.append(cur); cur = []
    def raster(size, radius):
        from PIL import ImageDraw
        k = 4; px = size * k
        big = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        dr = ImageDraw.Draw(big)
        dr.rounded_rectangle([0, 0, px - 1, px - 1], radius=radius * k, fill=ICON_BG)
        f = px / 32
        for c in contours:
            dr.polygon([((tx + x * s) * f, (ty - y * s) * f) for x, y in c], fill=ICON_FG)
        return big.resize((size, size), Image.LANCZOS)
    raster(180, 0).convert("RGB").save(ICONS / "apple-touch-icon.png")
    r48 = raster(48, 9)
    r48.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("ikonok kész")


if __name__ == "__main__":
    if "--no-photos" not in sys.argv: photos()
    icons(sys.argv[1])
