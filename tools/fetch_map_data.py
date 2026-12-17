# -*- coding: utf-8 -*-
"""A Környék-térkép alaprajza (tó, zöld, utak, vasút) OpenStreetMap-adatokból.

Egyszer kell futtatni (vagy ha frissíteni akarjuk a térképet); hálózatot használ:
    py tools/fetch_map_data.py [gyorsítótár-mappa]
Kimenet: tools/map-data.json (SVG-útvonalak a térkép saját koordinátáiban).
A tools/build_kornyek.py ebből és a tools/kornyek.json-ból rajzolja a térképet.
Adatok: © OpenStreetMap-közreműködők, ODbL.
"""
import json
import math
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely.geometry import LineString, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "map-data.json"
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "tools" / ".osm-cache"

# a térkép kivágata (lon0, lat0, lon1, lat1) és szélessége a viewBox-ban
BBOX = (20.676, 47.596, 20.800, 47.648)
W = 1400
LAT0 = (BBOX[1] + BBOX[3]) / 2
KX = math.cos(math.radians(LAT0))
H = round(W * (BBOX[3] - BBOX[1]) / ((BBOX[2] - BBOX[0]) * KX))
# letöltés: kicsit nagyobb a kivágatnál, négy darabban (az OSM API korlátja miatt)
TILES = ["20.722,47.596,20.750,47.616", "20.750,47.596,20.780,47.616",
         "20.722,47.616,20.750,47.638", "20.750,47.616,20.780,47.638",
         "20.698,47.594,20.722,47.622", "20.698,47.622,20.722,47.650",
         "20.722,47.638,20.752,47.650", "20.752,47.638,20.784,47.650",
         "20.780,47.594,20.784,47.638", "20.722,47.594,20.780,47.596",
         "20.676,47.594,20.698,47.622", "20.676,47.622,20.698,47.650",
         "20.784,47.594,20.800,47.622", "20.784,47.622,20.800,47.650"]
UA = {"User-Agent": "holdudvar-map-build/1.0"}


def get(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read())
    return ET.parse(path).getroot()


N, Wy, R = {}, {}, {}


def load(root):
    for e in root:
        t = {k.get("k"): k.get("v") for k in e.findall("tag")}
        if e.tag == "node":
            N[e.get("id")] = (float(e.get("lon")), float(e.get("lat")))
        elif e.tag == "way":
            Wy[e.get("id")] = ([n.get("ref") for n in e.findall("nd")], t)
        elif e.tag == "relation":
            R[e.get("id")] = ([(m.get("type"), m.get("ref"), m.get("role")) for m in e.findall("member")], t)


for i, bb in enumerate(TILES):
    load(get(f"https://api.openstreetmap.org/api/0.6/map?bbox={bb}", CACHE / ("map_" + bb.replace(",", "_") + ".osm")))


def is_water(t):
    return t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") == "reservoir"


def is_green(t):
    return t.get("natural") in ("wood", "wetland") or t.get("landuse") == "forest" or t.get("leisure") == "park"


# a vízfelületek többrészes alakzatai: a teljes alakot külön kérjük le
for rid, (m, t) in list(R.items()):
    if t.get("type") == "multipolygon" and is_water(t):
        load(get(f"https://api.openstreetmap.org/api/0.6/relation/{rid}/full", CACHE / f"r{rid}.osm"))


def proj(c):
    lon, lat = c
    return ((lon - BBOX[0]) / (BBOX[2] - BBOX[0]) * W, (BBOX[3] - lat) / (BBOX[3] - BBOX[1]) * H)


def coords(nd):
    return [proj(N[n]) for n in nd if n in N]


VIEW = box(0, 0, W, H)


def mp_from_relation(m):
    outer, inner = [], []
    for ty, ref, role in m:
        if ty == "way" and ref in Wy:
            c = coords(Wy[ref][0])
            if len(c) > 1:
                (inner if role == "inner" else outer).append(LineString(c))
    o = list(polygonize(linemerge(outer))) if outer else []
    i = list(polygonize(linemerge(inner))) if inner else []
    if not o:
        return None
    g = unary_union(o)
    if i:
        g = g.difference(unary_union(i))
    return g


water, green, canal, major, minor, rail = [], [], [], [], [], []
for rid, (m, t) in R.items():
    if t.get("type") == "multipolygon" and (is_water(t) or is_green(t)):
        g = mp_from_relation(m)
        if g is not None and not g.is_empty:
            (water if is_water(t) else green).append(g)
for wid, (nd, t) in Wy.items():
    c = coords(nd)
    if len(c) < 2:
        continue
    closed = nd[0] == nd[-1] and len(c) > 3
    if closed and is_water(t):
        water.append(Polygon(c).buffer(0))
    elif closed and is_green(t):
        green.append(Polygon(c).buffer(0))
    elif t.get("waterway") in ("canal", "river"):
        canal.append(LineString(c))
    elif t.get("highway") in ("primary", "secondary", "tertiary", "trunk"):
        major.append(LineString(c))
    elif t.get("highway") in ("residential", "unclassified", "living_street", "pedestrian"):
        minor.append(LineString(c))
    elif t.get("railway") == "rail" and t.get("service") is None:
        rail.append(LineString(c))


def fmt(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


def ring(cs):
    pts = list(cs)
    return "M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in pts[:-1]) + "Z"


def area_d(geoms, tol=0.35):
    g = unary_union(geoms).intersection(VIEW).simplify(tol)
    polys = getattr(g, "geoms", [g])
    out = []
    for p in polys:
        if p.geom_type != "Polygon" or p.area < 6:
            continue
        out.append(ring(p.exterior.coords) + "".join(ring(r.coords) for r in p.interiors))
    return "".join(out)


def line_d(geoms, tol=0.3):
    g = unary_union(geoms).intersection(VIEW)
    g = linemerge(g) if g.geom_type == "MultiLineString" else g
    g = g.simplify(tol)
    out = []
    for ls in getattr(g, "geoms", [g]):
        if ls.geom_type != "LineString" or ls.length < 3:
            continue
        out.append("M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in ls.coords))
    return "".join(out)


data = {
    "_forras": "© OpenStreetMap-közreműködők (ODbL). Készítette: tools/fetch_map_data.py",
    "bbox": BBOX, "w": W, "h": H,
    "water": area_d(water), "green": area_d(green, 0.6), "canal": line_d(canal),
    "major": line_d(major), "minor": line_d(minor), "rail": line_d(rail),
}
OUT.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
print(f"térkép-alap: {W}x{H}, {OUT.stat().st_size // 1024} KB")
