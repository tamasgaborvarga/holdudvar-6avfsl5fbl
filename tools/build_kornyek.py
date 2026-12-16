# -*- coding: utf-8 -*-
"""Környék szakasz: a tools/kornyek.json-ból írja a tools/src/index.html KORNYEK-jelölői közé.

A német szövegpárokat (angol -> német) a tools/de-strings.json-ba is felveszi.
Futtatás a build elején: py tools/build_kornyek.py
"""
import html
import json
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src" / "index.html"
DATA = json.loads((ROOT / "tools" / "kornyek.json").read_text(encoding="utf-8"))
DE_PATH = ROOT / "tools" / "de-strings.json"
ORIGIN = "47.612856,20.761123"  # a ház előtti pont az Igari úton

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
    q = urllib.parse.urlencode({"api": 1, "origin": ORIGIN, "destination": dest, "travelmode": "walking"})
    return "https://www.google.com/maps/dir/?" + html.escape(q)


groups = []
for g in DATA["groups"]:
    rows = []
    for it in sorted(g["items"], key=lambda x: x["m"]):
        name = bi(it["name"], it.get("en", it["name"]), it.get("de", it.get("en", it["name"])))
        addr = html.escape(it["addr"])
        if "town" in it:
            addr = f'{html.escape(it["town"])}, {addr}'
        rows.append(
            f'            <li><a href="{route_url(it)}" target="_blank" rel="noopener">'
            f'<span class="near__name">{name}</span>'
            f'<span class="near__addr">{addr}</span>'
            f'<span class="near__d">{dist(it["m"])}</span></a></li>'
        )
    groups.append(
        '        <div class="near__group">\n'
        f'          <h3>{bi(g["hu"], g["en"], g["de"])}</h3>\n'
        '          <ul class="near__list">\n' + "\n".join(rows) + "\n          </ul>\n        </div>"
    )

head_hu = "Minden távolság gyalogos útvonalon mérve, a ház kapujától. A helyre kattintva a Google Térkép megmutatja az útvonalat."
head_en = "All distances are walking routes from our gate. Tap a place to see the route in Google Maps."
head_de = "Alle Entfernungen sind Fußwege ab unserem Tor. Tippen Sie auf einen Ort, um die Route in Google Maps zu sehen."
de_pairs[head_en] = head_de
de_pairs["The area"] = "Umgebung"
de_pairs["5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026."] = \
    "5350 Tiszafüred, Igari út 21. Gemessen auf Basis von OpenStreetMap-Daten, Dezember 2026."

section = f'''<!-- KORNYEK:START (generálja: tools/build_kornyek.py a tools/kornyek.json-ból) -->
  <section class="section" id="kornyek" aria-labelledby="near-title">
    <div class="wrap">
      <div class="section__head reveal">
        <h2 id="near-title"><span lang="hu">Környék</span><span lang="en">The area</span></h2>
        <p><span lang="hu">{head_hu}</span><span lang="en">{head_en}</span></p>
      </div>
      <div class="near reveal">
{chr(10).join(groups)}
      </div>
      <p class="near__note"><span lang="hu">5350 Tiszafüred, Igari út 21. OpenStreetMap-adatok alapján mérve, 2026. december.</span><span lang="en">5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026.</span></p>
    </div>
  </section>
  <!-- KORNYEK:END -->'''

src = SRC.read_text(encoding="utf-8")
new, n = re.subn(r"<!-- KORNYEK:START.*?<!-- KORNYEK:END -->", lambda _: section, src, flags=re.S)
if n != 1:
    raise SystemExit("Nincs KORNYEK:START/END jelölő a tools/src/index.html-ben")
SRC.write_text(new, encoding="utf-8")

de = json.loads(DE_PATH.read_text(encoding="utf-8"))
added = {k: v for k, v in de_pairs.items() if de.get(k) != v}
if added:
    de.update(added)
    DE_PATH.write_text(json.dumps(de, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"Környék: {sum(len(g['items']) for g in DATA['groups'])} hely, {len(added)} új német szövegpár")
