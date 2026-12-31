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

from build_strand import de as STRAND_DE, html as STRAND
from build_programok import html as PROGRAMOK

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "src" / "_kornyek-tartalom.html"
DATA = json.loads((ROOT / "tools" / "kornyek.json").read_text(encoding="utf-8"))
DE_PATH = ROOT / "tools" / "de-strings.json"
ORIGIN = "47.612856,20.761123"  # a ház előtti pont az Igari úton
HOME = (47.612856, 20.761123)
MAP = json.loads((ROOT / "tools" / "map-data.json").read_text(encoding="utf-8"))

ICONS = {  # 16x16-os vonalas ikonok csoportonként (a csoport magyar neve szerint)
    "Bevásárlás": "M3.5 5.5h9l-.8 8.5H4.3z M6 5.5V4.5a2 2 0 0 1 4 0v1",
    "Pékség, piac, patika": "M2.5 8a5.5 4 0 0 1 11 0v4h-11z M5.6 6.4v1.6 M8 5.7v2.3 M10.4 6.4v1.6",
    "Éttermek": "M4.5 2v12 M3 2v3.5a1.5 1.5 0 0 0 3 0V2 M11.5 14V2c-1.8 1-2.8 3.2-2.8 6h2.8",
    "Cukrászda, fagyi": "M4.3 6.2a3.7 3.7 0 0 1 7.4 0z M4.6 6.2 8 13.6l3.4-7.4",
    "Strand, fürdő, bicikli": "M1.5 6.2c1.6-1.4 3.2-1.4 4.8 0s3.2 1.4 4.8 0 2.6-1.3 3.4-.5 M1.5 10.8c1.6-1.4 3.2-1.4 4.8 0s3.2 1.4 4.8 0 2.6-1.3 3.4-.5",
    "Látnivalók": "M2 6.2 8 2.5l6 3.7z M3.8 6.2v6 M6.6 6.2v6 M9.4 6.2v6 M12.2 6.2v6 M2 13.6h12",
    "Közlekedés": "M3.5 2.5h9v9h-9z M3.5 8h9 M5 14v-2.5 M11 14v-2.5 M5.5 5h5",
}


def icon(gname, cls="nm-ic"):
    return f'<svg class="{cls}" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="{ICONS[gname]}"/></svg>'


de_pairs = dict(STRAND_DE)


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
            f'<span class="near__no g{gi}" aria-hidden="true">{icon(g["hu"])}</span>'
            f'<span class="near__name">{name}</span>'
            f'<span class="near__addr">{addr}</span>'
            f'<span class="near__d">{dist(it["m"])}</span></a></li>'
        )
    groups.append(
        f'        <div class="near__group" data-g="{gi}">\n'
        f'          <h2>{bi(g["hu"], g["en"], g["de"])}</h2>\n'
        '          <ul class="near__list">\n' + "\n".join(rows) + "\n          </ul>\n        </div>"
    )

PLACES = [  # helynév-feliratok a térképen: (szöveg, lat, lon, osztály, igazítás)
    ("Tiszafüred", 47.6225, 20.7720, "nm-town", "middle"),
    ("Tiszaörvény", 47.6000, 20.7160, "nm-town", "middle"),
    ("← Poroszló", 47.6400, 20.6790, "nm-town", "start"),
    ("Tisza-tó", 47.6205, 20.7185, "nm-water-label", "middle"),
    ("Tisza", 47.6458, 20.7450, "nm-water-label", "middle"),
]


def build_map():
    lon0, lat0, lon1, lat1 = MAP["bbox"]
    W, H = MAP["w"], MAP["h"]

    def proj(ll):
        return ((ll[1] - lon0) / (lon1 - lon0) * W, (lat1 - ll[0]) / (lat1 - lat0) * H)

    f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    hx, hy = proj(HOME)
    PAD = 22
    mk, xs, ys = [], [hx], [hy]
    for num, gi, it in pins:
        x, y = proj(it["ll"])
        arrow = ""
        if not (PAD <= x <= W - PAD and PAD <= y <= H - PAD):  # a kivágaton kívül: a szélre, a ház felőli irányba
            dx, dy = x - hx, y - hy
            t = min(((W - PAD - hx) / dx) if dx > 0 else ((PAD - hx) / dx) if dx < 0 else 9e9,
                    ((H - PAD - hy) / dy) if dy > 0 else ((PAD - hy) / dy) if dy < 0 else 9e9)
            ang = math.degrees(math.atan2(dy, dx))
            x, y = hx + dx * t, hy + dy * t
            arrow = f'<path class="nm-arrow" transform="rotate({f(ang)})" d="M12 -5L19 0L12 5Z"/>'
        elif it["m"] < 3500:
            xs.append(x)
            ys.append(y)
        mk.append(f'<a class="nm-pin g{gi}" data-g="{gi}" data-n="{num}" data-x="{f(x)}" data-y="{f(y)}" '
                  f'href="{route_url(it)}" target="_blank" rel="noopener" tabindex="-1" transform="translate({f(x)} {f(y)})">'
                  f'<g class="nm-s">{arrow}<circle r="11"/><path class="nm-glyph" transform="translate(-6.5 -6.5) scale(.8125)" d="{ICONS[DATA["groups"][gi - 1]["hu"]]}"/></g></a>')
    m0 = 40  # a kezdő nézet: a város helyei, kis ráhagyással
    ib = (max(min(xs) - m0, 0), max(min(ys) - m0, 0), min(max(xs) + m0, W), min(max(ys) + m0, H))
    labels = []
    for text, la, lo, cls, anchor in PLACES:
        x, y = proj((la, lo))
        labels.append(f'<g transform="translate({f(x)} {f(y)})"><text class="nm-s {cls}" text-anchor="{anchor}">{html.escape(text)}</text></g>')
    # távolságkörök a ház körül (légvonalban)
    upm = W / ((lon1 - lon0) * 111320 * math.cos(math.radians((lat0 + lat1) / 2)))  # térképegység / méter
    rings = []
    for meters, label in ((500, "500 m"), (1000, "1 km"), (2000, "2 km")):
        rr = meters * upm
        rings.append(f'<circle cx="{f(hx)}" cy="{f(hy)}" r="{f(rr)}"/>'
                     f'<g transform="translate({f(hx)} {f(hy - rr)})"><text class="nm-s nm-ring-label" dy=".35em">{label}</text></g>')
    m = MAP
    chips = [f'<button type="button" class="nm-chip" data-g="0" aria-pressed="true">{bi("Mind", "All", "Alle")}</button>']
    for gi, g in enumerate(DATA["groups"], 1):
        chips.append(f'<button type="button" class="nm-chip g{gi}" data-g="{gi}" aria-pressed="false">{icon(g["hu"])}{bi(g["hu"], g["en"], g["de"])}</button>')
    de_pairs["Filter the map"] = "Karte filtern"
    de_pairs["Zoom in"] = "Vergrößern"
    de_pairs["Zoom out"] = "Verkleinern"
    de_pairs["Show the whole town"] = "Ganze Stadt anzeigen"
    de_pairs["Close"] = "Schließen"
    de_pairs["Route in Google Maps"] = "Route in Google Maps"
    de_pairs["Zoom with the scroll wheel, the + button or a double click. Drag to move. The circles show straight-line distance."] = \
        "Vergrößern mit dem Mausrad, der Taste + oder per Doppelklick. Zum Verschieben ziehen. Die Kreise zeigen die Luftlinie."
    return f'''      <figure class="near-map">
        <div class="nm-chips" role="group" aria-label="Szűrés a térképen" data-en-aria="Filter the map">{"".join(chips)}</div>
        <div class="nm-frame">
          <svg viewBox="{" ".join(f(v) for v in (ib[0], ib[1], ib[2] - ib[0], ib[3] - ib[1]))}" data-full="0 0 {W} {H}" data-ib="{" ".join(f(v) for v in ib)}" data-home="{f(hx)} {f(hy)}" aria-hidden="true" focusable="false">
            <rect class="nm-bg" x="-2000" y="-2000" width="{W + 4000}" height="{H + 4000}"/>
            <path class="nm-green" d="{m["green"]}"/>
            <path class="nm-water" d="{m["water"]}"/>
            <path class="nm-canal" d="{m["canal"]}"/>
            <path class="nm-minor" d="{m["minor"]}"/>
            <path class="nm-major" d="{m["major"]}"/>
            <path class="nm-rail" d="{m["rail"]}"/>
            <g class="nm-rings">{"".join(rings)}</g>
            <g class="nm-labels">{"".join(labels)}</g>
            <g class="nm-leaders"></g>
            <g class="nm-home" transform="translate({f(hx)} {f(hy)})"><g class="nm-s"><circle r="13"/><circle class="nm-moon" r="6.5"/><circle class="nm-cut" r="5.5" cx="3" cy="-2.5"/><text x="18" dy=".35em">Holdudvar</text></g></g>
            <g class="nm-pins">{"".join(mk)}</g>
            <g class="nm-tip" hidden><g class="nm-s"><rect rx="6" height="28"/><text x="10" y="19"></text></g></g>
          </svg>
          <div class="nm-card" hidden>
            <button type="button" class="nm-card__x" aria-label="Bezárás" data-en-aria="Close">×</button>
            <p class="nm-card__name"></p>
            <p class="nm-card__addr"><span class="nm-card__a"></span> · <span class="nm-card__d"></span></p>
            <a class="nm-card__go" href="#" target="_blank" rel="noopener"><span lang="hu">Útvonal a Google Térképen</span><span lang="en">Route in Google Maps</span></a>
          </div>
          <div class="nm-ctl">
            <button type="button" data-z="in" aria-label="Nagyítás" data-en-aria="Zoom in">+</button>
            <button type="button" data-z="out" aria-label="Kicsinyítés" data-en-aria="Zoom out">−</button>
            <button type="button" data-z="reset" aria-label="Az egész város" data-en-aria="Show the whole town"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg></button>
          </div>
        </div>
        <figcaption><span class="nm-help-mouse"><span lang="hu">Nagyítás görgővel, a + gombbal vagy dupla kattintással. Húzással mozgatható.</span><span lang="en">Zoom with the scroll wheel, the + button or a double click. Drag to move.</span></span><span class="nm-help-touch"><span lang="hu">Nagyítás két ujjal vagy a + gombbal. Nagyítva húzással mozgatható.</span><span lang="en">Zoom with two fingers or the + button. When zoomed in, drag to move.</span></span> <span lang="hu">A körök légvonalban mutatják a távolságot.</span><span lang="en">The circles show straight-line distance.</span> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></figcaption>
      </figure>'''


head_hu = "Távolság a háztól. Egy helyre kattintva a Google Térkép megmutatja az útvonalat."
head_en = "Distance from the house. Tap a place to see the route in Google Maps."
head_de = "Entfernung vom Haus. Tippen Sie auf einen Ort, um die Route in Google Maps zu sehen."
de_pairs[head_en] = head_de
de_pairs["The area"] = "Umgebung"
de_pairs["Things to see and do in Tiszafüred"] = "Sehenswertes und Aktivitäten in Tiszafüred"
de_pairs["Zoom with two fingers or the + button. When zoomed in, drag to move."] = "Vergrößern mit zwei Fingern oder der Taste +. Vergrößert zum Verschieben ziehen."
de_pairs["The circles show straight-line distance."] = "Die Kreise zeigen die Luftlinie."
de_pairs["Zoom with the scroll wheel, the + button or a double click. Drag to move."] = "Vergrößern mit dem Mausrad, der Taste + oder per Doppelklick. Zum Verschieben ziehen."
de_pairs["5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026."] = \
    "5350 Tiszafüred, Igari út 21. Gemessen auf Basis von OpenStreetMap-Daten, Dezember 2026."

# Tavasszal és ősszel – források (2026-12-17):
#  tiszavirágzás: HNP természetőr, infostart.hu 2018-06-08 (a Tisza-tónál jellemzően június 15. körül; évente változik, pár hétig tart)
#  kerékpáros kör: Tisza-tavi Ökocentrum biciklis kalandtérkép (kis kör 65 km, aszfaltozott gáton); infostart.hu 2020-06-20 (67 km-es kerékpárút körbeért)
#  madárvonulás: programturizmus.hu (madárvonulás szept. 1 – okt. 31, madárrezervátum szakvezetéssel, csónakkal); origo.hu 2020-09 (őszi daruvonulás)
SEASONS = [
    ("Tiszavirágzás", "Mayfly swarming",
     "A tiszavirág rajzása a Tisza-tó környékén általában június közepén van, és csak pár hétig tart. A pontos időpont évről évre változik.",
     "The Tisza mayfly swarms around Lake Tisza usually in mid-June and lasts only a few weeks. The exact dates vary from year to year.",
     "Tisza-Blüte", "Die Tisza-Eintagsfliege schwärmt am Theiß-See meist Mitte Juni, nur wenige Wochen lang. Der genaue Zeitpunkt ändert sich von Jahr zu Jahr."),
    ("Kerékpárral a tó körül", "Cycling around the lake",
     "A Tisza-tavat kb. 65 km-es kerékpáros kör kerüli meg, nagyrészt aszfaltozott gáton és kerékpárúton. Tavasszal és ősszel, a nyári hőség nélkül a legkellemesebb.",
     "A cycle loop of about 65 km goes around Lake Tisza, mostly on paved dykes and cycle paths. It is most pleasant in spring and autumn, without the summer heat.",
     "Mit dem Rad um den See", "Ein etwa 65 km langer Radrundweg führt um den Theiß-See, größtenteils auf asphaltierten Dämmen und Radwegen. Am angenehmsten ist er im Frühling und Herbst, ohne die Sommerhitze."),
    ("Madárvonulás", "Bird migration",
     "Szeptemberben és októberben a Tisza-tónál a vonuló madarak, köztük a darvak is megfigyelhetők. A tó madárrezervátuma szigorúan védett, csónakkal, szakvezetéssel látogatható.",
     "In September and October you can watch migrating birds at Lake Tisza, cranes among them. The lake’s bird reserve is strictly protected and can be visited by boat with a guide.",
     "Vogelzug", "Im September und Oktober lassen sich am Theiß-See Zugvögel beobachten, darunter Kraniche. Das Vogelschutzgebiet des Sees ist streng geschützt und nur per Boot mit Führung zu besuchen."),
]
season_items = []
for hu_h, en_h, hu_p, en_p, de_h, de_p in SEASONS:
    de_pairs[en_h] = de_h; de_pairs[en_p] = de_p
    season_items.append(f'''          <li><h3><span lang="hu">{hu_h}</span><span lang="en">{en_h}</span></h3><p><span lang="hu">{hu_p}</span><span lang="en">{en_p}</span></p></li>''')
de_pairs["Outside high season"] = "Außerhalb der Hauptsaison"
de_pairs["We are open from April to October. There is plenty to come for outside the summer months too."] = "Wir haben von April bis Oktober geöffnet. Auch außerhalb der Sommermonate gibt es viel zu entdecken."
seasons_html = f'''      <div class="seasons reveal" id="evszakok">
        <h2><span lang="hu">Főszezonon kívül</span><span lang="en">Outside high season</span></h2>
        <p class="seasons__lead"><span lang="hu">Áprilistól októberig vagyunk nyitva. A nyári hónapokon kívül is van miért jönni.</span><span lang="en">We are open from April to October. There is plenty to come for outside the summer months too.</span></p>
        <ul class="seasons__list">
{chr(10).join(season_items)}
        </ul>
      </div>'''

section = f'''<!-- generálja: tools/build_kornyek.py a tools/kornyek.json-ból, kézzel ne szerkeszd -->
  <section class="section page-top" id="kornyek" aria-labelledby="near-title">
    <div class="wrap">
      <div class="section__head reveal">
        <h1 id="near-title"><span lang="hu">Tiszafüredi látnivalók és programok</span><span lang="en">Things to see and do in Tiszafüred</span></h1>
        <p><span lang="hu">{head_hu}</span><span lang="en">{head_en}</span></p>
      </div>
{build_map()}
      <div class="near reveal">
{chr(10).join(groups)}
      </div>
      <p class="near__note"><span lang="hu">5350 Tiszafüred, Igari út 21. OpenStreetMap-adatok alapján mérve, 2026. december.</span><span lang="en">5350 Tiszafüred, Igari út 21. Measured on OpenStreetMap data, December 2026.</span></p>
{STRAND}
{PROGRAMOK}
{seasons_html}
      <p class="page-cta reveal"><a class="btn btn--primary" href="index.html#kalkulator"><span lang="hu">Ajánlatkérés</span><span lang="en">Request a quote</span></a></p>
    </div>
  </section>
'''

OUT.write_text(section, encoding="utf-8")

de = json.loads(DE_PATH.read_text(encoding="utf-8"))
added = {k: v for k, v in de_pairs.items() if de.get(k) != v}
if added:
    de.update(added)
    DE_PATH.write_text(json.dumps(de, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Környék: {sum(len(g['items']) for g in DATA['groups'])} hely, {len(added)} új német szövegpár")
