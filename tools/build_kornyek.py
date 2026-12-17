# -*- coding: utf-8 -*-
"""Környék aloldal: a tools/kornyek.json-ból írja a tools/src/_kornyek-tartalom.html-t
(ebből a tools/build_pages.py készíti a kornyek.html-t).

A német szövegpárokat (angol -> német) a tools/de-strings.json-ba is felveszi.
Futtatás a build elején: py tools/build_kornyek.py
"""
import html
import json
import math
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "src" / "_kornyek-tartalom.html"
DATA = json.loads((ROOT / "tools" / "kornyek.json").read_text(encoding="utf-8"))
DE_PATH = ROOT / "tools" / "de-strings.json"
ORIGIN = "47.612856,20.761123"  # a ház előtti pont az Igari úton
HOME = (47.612856, 20.761123)
MAP = json.loads((ROOT / "tools" / "map-data.json").read_text(encoding="utf-8"))

de_pairs = {}


def bi(hu, en, de):
    """Kétnyelvű span-pár; a német a build_lang-ban az angolból készül."""
    if hu == en:
        return html.escape(hu)
    de_pairs[en] = de
    return f'<span lang="hu">{html.escape(hu)}</span><span lang="en">{html.escape(en)}</span>'


def dist(m):
    if m < 1000:
        return f"{round(m / 10) * 10}&nbsp;m"
    km = f"{m / 1000:.1f}"
    hu = km.replace(".", ",")
    de_pairs[f"{km}&nbsp;km"] = f"{hu}&nbsp;km"
    return f'<span lang="hu">{hu}&nbsp;km</span><span lang="en">{km}&nbsp;km</span>'


def route_url(it):
    town = it.get("town", "Tiszafüred")
    dest = it.get("q") or f'{it["name"]}, {it["addr"]}, {town}'
    q = urllib.parse.urlencode({"api": 1, "origin": ORIGIN, "destination": dest})
    return "https://www.google.com/maps/dir/?" + html.escape(q)


groups = []
pins = []  # (szám, csoport-index, elem)
n = 0
for gi, g in enumerate(DATA["groups"], 1):
    rows = []
    for it in sorted(g["items"], key=lambda x: x["m"]):
        n += 1
        pins.append((n, gi, it))
        name = bi(it["name"], it.get("en", it["name"]), it.get("de", it.get("en", it["name"])))
        addr = html.escape(it["addr"])
        if "town" in it:
            addr = f'{html.escape(it["town"])}, {addr}'
        rows.append(
            f'            <li data-n="{n}"><a href="{route_url(it)}" target="_blank" rel="noopener">'
            f'<span class="near__no g{gi}" aria-hidden="true">{n}</span>'
            f'<span class="near__name">{name}</span>'
            f'<span class="near__addr">{addr}</span>'
            f'<span class="near__d">{dist(it["m"])}</span></a></li>'
        )
    groups.append(
        '        <div class="near__group">\n'
        f'          <h2>{bi(g["hu"], g["en"], g["de"])}</h2>\n'
        '          <ul class="near__list">\n' + "\n".join(rows) + "\n          </ul>\n        </div>"
    )

def build_map():
    lon0, lat0, lon1, lat1 = MAP["bbox"]
    W, H = MAP["w"], MAP["h"]

    def proj(ll):
        return ((ll[1] - lon0) / (lon1 - lon0) * W, (lat1 - ll[0]) / (lat1 - lat0) * H)

    hx, hy = proj(HOME)
    R, PAD = 10, 26
    pts = []
    for num, gi, it in pins:
        x, y = proj(it["ll"])
        far = not (PAD <= x <= W - PAD and PAD <= y <= H - PAD)
        if far:  # a kivágaton kívüli hely: a szélre, a ház felőli irányba
            dx, dy = x - hx, y - hy
            t = min(((W - PAD - hx) / dx) if dx > 0 else ((PAD - hx) / dx) if dx < 0 else 9e9,
                    ((H - PAD - hy) / dy) if dy > 0 else ((PAD - hy) / dy) if dy < 0 else 9e9)
            x, y = hx + dx * t, hy + dy * t
        pts.append({"n": num, "g": gi, "it": it, "x0": x, "y0": y, "x": x, "y": y, "far": far,
                    "ang": math.degrees(math.atan2(y - hy, x - hx))})
    # egymásra csúszó pöttyök szétrendezése (a ház helye fix)
    MIN = 2 * R + 1.5
    for _ in range(500):
        moved = False
        for i, a in enumerate(pts):
            dx, dy = a["x"] - hx, a["y"] - hy  # a ház jelölője fix akadály
            d = math.hypot(dx, dy) or 0.01
            if d < R + 15:
                a["x"] += dx / d * (R + 15 - d)
                a["y"] += dy / d * (R + 15 - d)
                moved = True
            for b in pts[i + 1:]:
                dx, dy = b["x"] - a["x"], b["y"] - a["y"]
                d = math.hypot(dx, dy)
                if d < MIN:
                    if d < 0.01:
                        dx, dy, d = 0.6, 0.8, 1.0
                    push = (MIN - d) / 2 + 0.05
                    a["x"] -= dx / d * push
                    a["y"] -= dy / d * push
                    b["x"] += dx / d * push
                    b["y"] += dy / d * push
                    moved = True
        for a in pts:
            a["x"] = min(max(a["x"], R + 2), W - R - 2)
            a["y"] = min(max(a["y"], R + 2), H - R - 2)
        if not moved:
            break
    f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    lead, mk = [], []
    for p in pts:
        if not p["far"] and math.hypot(p["x"] - p["x0"], p["y"] - p["y0"]) > 3:
            lead.append(f'<g class="g{p["g"]}" data-g="{p["g"]}"><path d="M{f(p["x0"])} {f(p["y0"])}L{f(p["x"])} {f(p["y"])}"/><circle cx="{f(p["x0"])}" cy="{f(p["y0"])}" r="2"/></g>')
        arrow = ""
        if p["far"]:
            arrow = f'<path class="nm-arrow" transform="rotate({f(p["ang"])})" d="M12 -5L19 0L12 5Z"/>'
        mk.append(f'<a class="nm-pin g{p["g"]}" data-g="{p["g"]}" data-n="{p["n"]}" href="{route_url(p["it"])}" target="_blank" rel="noopener" tabindex="-1" '
                  f'transform="translate({f(p["x"])} {f(p["y"])})">{arrow}<circle r="{R}"/><text dy=".35em">{p["n"]}</text></a>')
    m = MAP
    chips = [f'<button type="button" class="nm-chip" data-g="0" aria-pressed="true">{bi("Mind", "All", "Alle")}</button>']
    for gi, g in enumerate(DATA["groups"], 1):
        chips.append(f'<button type="button" class="nm-chip g{gi}" data-g="{gi}" aria-pressed="false"><i aria-hidden="true"></i>{bi(g["hu"], g["en"], g["de"])}</button>')
    return f'''      <figure class="near-map">
        <div class="nm-chips" role="group" aria-label="Szűrés a térképen" data-en-aria="Filter the map">{"".join(chips)}</div>
        <svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
          <rect class="nm-bg" width="{W}" height="{H}"/>
          <path class="nm-green" d="{m["green"]}"/>
          <path class="nm-water" d="{m["water"]}"/>
          <path class="nm-canal" d="{m["canal"]}"/>
          <path class="nm-minor" d="{m["minor"]}"/>
          <path class="nm-major" d="{m["major"]}"/>
          <path class="nm-rail" d="{m["rail"]}"/>
          <text class="nm-label" x="40" y="90">Tisza-tó</text>
          <g class="nm-leaders">{"".join(lead)}</g>
          <g class="nm-home" transform="translate({f(hx)} {f(hy)})"><circle r="13"/><circle class="nm-moon" r="6.5"/><circle r="5.5" cx="3" cy="-2.5"/><text x="18" dy=".35em">Holdudvar</text></g>
          <g class="nm-pins">{"".join(mk)}</g>
          <g class="nm-tip" hidden><rect rx="6" height="28"/><text y="19"></text></g>
        </svg>
        <figcaption>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" tabindex="-1">OpenStreetMap</a></figcaption>
      </figure>'''


head_hu = "Távolság a háztól. Egy helyre kattintva a Google Térkép megmutatja az útvonalat."
head_en = "Distance from the house. Tap a place to see the route in Google Maps."
head_de = "Entfernung vom Haus. Tippen Sie auf einen Ort, um die Route in Google Maps zu sehen."
de_pairs[head_en] = head_de
de_pairs["The area"] = "Umgebung"
de_pairs["5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026."] = \
    "5350 Tiszafüred, Igari út 21. Gemessen auf Basis von OpenStreetMap-Daten, Dezember 2026."

section = f'''<!-- generálja: tools/build_kornyek.py a tools/kornyek.json-ból, kézzel ne szerkeszd -->
  <section class="section page-top" id="kornyek" aria-labelledby="near-title">
    <div class="wrap">
      <div class="section__head reveal">
        <h1 id="near-title"><span lang="hu">Környék</span><span lang="en">The area</span></h1>
        <p><span lang="hu">{head_hu}</span><span lang="en">{head_en}</span></p>
      </div>
      <div class="near-wrap">
      <div class="near reveal">
{chr(10).join(groups)}
      </div>
{build_map()}
      </div>
      <p class="near__note"><span lang="hu">5350 Tiszafüred, Igari út 21. OpenStreetMap-adatok alapján mérve, 2026. december.</span><span lang="en">5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026.</span></p>
      <p class="page-cta reveal"><a class="btn btn--primary" href="index.html#kalkulator"><span lang="hu">Ajánlatkérés</span><span lang="en">Request a quote</span></a></p>
    </div>
  </section>
'''

OUT.write_text(section, encoding="utf-8")

de = json.loads(DE_PATH.read_text(encoding="utf-8"))
added = {k: v for k, v in de_pairs.items() if de.get(k) != v}
if added:
    de.update(added)
    DE_PATH.write_text(json.dumps(de, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"Környék: {sum(len(g['items']) for g in DATA['groups'])} hely, {len(added)} új német szövegpár")
