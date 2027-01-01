"""Nyelvi oldalak: a kétnyelvű forrásból (tools/src/*.html) külön magyar (/) és angol (/en/) oldal.

Minden oldalra: csak az adott nyelv szövege, saját <title> és description, canonical,
kölcsönös hreflang (hu, en, x-default), Open Graph / Twitter, JSON-LD (a főoldalon),
a nyelvváltó link a másik nyelvi URL-re. Ezen felül sitemap.xml és robots.txt.

Az éles cím és az indexelhetőség a tools/site.json-ban van:
  "base": a végleges domain (canonical, hreflang, sitemap, JSON-LD erre mutat)
  "indexable": false = előnézet (noindex + robots.txt: Disallow), true = éles
Futtatás (a sorrend számít):  py tools/build_gallery.py && py tools/build_pages.py && py tools/build_legal.py && py tools/build_lang.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src"
CFG = json.loads((ROOT / "tools" / "site.json").read_text(encoding="utf-8"))
BASE = CFG["base"].rstrip("/") + "/"
INDEXABLE = bool(CFG["indexable"])

LANGS = ("hu", "en", "de")
LANG_DIR = {"hu": "", "en": "en/", "de": "de/"}
NAMES = {"hu": ("HU", "Magyar"), "en": ("EN", "English"), "de": ("DE", "Deutsch")}
GROUP_LABEL = {"hu": "Nyelv", "en": "Language", "de": "Sprache"}
# A német változat az angol szövegekből készül: tools/de-strings.json = {angol szöveg: német szöveg}
sys.path.insert(0, str(Path(__file__).resolve().parent))
from de_table import EXTRA as DE_EXTRA  # noqa: E402
from build_gallery import GROUPS, P as PHOTO  # noqa: E402
DE = json.loads((ROOT / "tools" / "de-strings.json").read_text(encoding="utf-8"))
DE["Language"] = "Sprache"
MISSING = set()


def tr_de(en_text):
    t = DE.get(en_text)
    if t is None:
        MISSING.add(en_text)
        return en_text
    return t


def to_de(html):
    """A <span lang="en"> tartalmát a német táblából cseréli, a jelölést lang="de"-re."""
    out, pos = [], 0
    for m in re.finditer(r"<span(?=[\s>])([^>]*)>", html):
        if m.start() < pos or 'lang="en"' not in m.group(1):
            continue
        depth, p, inner, end = 1, m.end(), None, None
        for t in re.finditer(r"<span(?=[\s>])[^>]*>|</span>", html[p:]):
            depth += -1 if t.group(0) == "</span>" else 1
            if depth == 0:
                inner, end = html[p:p + t.start()], p + t.end()
                break
        out.append(html[pos:m.start()])
        out.append("<span" + m.group(1).replace('lang="en"', 'lang="de"') + ">" + tr_de(inner) + "</span>")
        pos = end
    out.append(html[pos:])
    return "".join(out)


def de_attrs(html):
    return re.sub(r'(data-en-(?:alt|aria|title|text)=")([^"]*)(")', lambda m: m.group(1) + tr_de(m.group(2)) + m.group(3), html)

PAGES = {
    "index": {
        "title": {"hu": "Holdudvar Vendégház – szállás Tiszafüreden, a Tisza-tónál",
                  "en": "Holdudvar Guesthouse – accommodation in Tiszafüred at Lake Tisza",
                  "de": "Holdudvar Gästehaus – Unterkunft in Tiszafüred am Theiß-See"},
        "desc": {"hu": "Három önálló apartman pároknak, családoknak és baráti társaságoknak Tiszafüreden, a Tisza-tónál. Gondozott kert, fedett terasz, ingyenes parkolás. Közvetlen ajánlatkérés.",
                 "en": "Three self-contained apartments for couples, families and groups of friends in Tiszafüred at Lake Tisza. Tended garden, covered terrace, free parking. Direct quote requests.",
                 "de": "Drei abgeschlossene Apartments für Paare, Familien und Freundesgruppen in Tiszafüred am Theiß-See. Gepflegter Garten, überdachte Terrasse, kostenloses Parken. Direkte Angebotsanfrage."},
        "sitemap": True,
    },
    "telihold": {
        "title": {"hu": "Telihold apartman 2–4 főre, Tiszafüred – Holdudvar Vendégház",
                  "en": "Telihold apartment for 2–4, Tiszafüred – Holdudvar Guesthouse",
                  "de": "Apartment Telihold für 2–4 Personen, Tiszafüred – Holdudvar"},
        "desc": {"hu": "Önálló kisház Tiszafüreden, a Tisza-tónál, 2–4 főre: privát bejárat, saját fedett terasz, felszerelt konyha, klíma. Fotók, árak és szabad időpontok.",
                 "en": "A standalone cottage in Tiszafüred at Lake Tisza for 2–4 guests: private entrance, own covered terrace, equipped kitchen, AC. Photos, prices and availability.",
                 "de": "Freistehendes Häuschen in Tiszafüred am Theiß-See für 2–4 Personen: eigener Eingang, überdachte Terrasse, ausgestattete Küche, Klimaanlage. Fotos, Preise, freie Termine."},
        "sitemap": True,
    },
    "felhold": {
        "title": {"hu": "Félhold apartman 2–4 főre, Tiszafüred – Holdudvar Vendégház",
                  "en": "Félhold apartment for 2–4, Tiszafüred – Holdudvar Guesthouse",
                  "de": "Apartment Félhold für 2–4 Personen, Tiszafüred – Holdudvar"},
        "desc": {"hu": "Önálló apartman Tiszafüreden, a Tisza-tónál, 2–4 főre: franciaágy és 2 heverő, saját teraszrész, felszerelt konyha, klíma. Fotók, árak és szabad időpontok.",
                 "en": "A self-contained apartment in Tiszafüred at Lake Tisza for 2–4 guests: double bed and two single beds, own terrace area, equipped kitchen, AC. Photos, prices, availability.",
                 "de": "Abgeschlossenes Apartment in Tiszafüred am Theiß-See für 2–4 Personen: Doppelbett und zwei Einzelbetten, eigener Terrassenbereich, Küche, Klimaanlage. Fotos, Preise, freie Termine."},
        "sitemap": True,
    },
    "holdfeny": {
        "title": {"hu": "Holdfény apartman 2–6 főre, Tiszafüred – Holdudvar Vendégház",
                  "en": "Holdfény apartment for 2–6, Tiszafüred – Holdudvar Guesthouse",
                  "de": "Apartment Holdfény für 2–6 Personen, Tiszafüred – Holdudvar"},
        "desc": {"hu": "Apartman családoknak és baráti társaságoknak Tiszafüreden, a Tisza-tónál, 2–6 főre: két külön hálószoba, tágas nappali, konyha, klíma, mosógép. Fotók, árak, szabad időpontok.",
                 "en": "An apartment for families and groups in Tiszafüred at Lake Tisza, for 2–6 guests: two bedrooms, spacious living room, kitchen, AC, washing machine. Photos, prices, availability.",
                 "de": "Apartment für Familien und Freundesgruppen in Tiszafüred am Theiß-See, 2–6 Personen: zwei Schlafzimmer, großes Wohnzimmer, Küche, Klimaanlage, Waschmaschine. Fotos, Preise, freie Termine."},
        "sitemap": True,
    },
    "galeria": {
        "title": {"hu": "Galéria – Holdudvar Vendégház, Tiszafüred",
                  "en": "Gallery – Holdudvar Guesthouse, Tiszafüred",
                  "de": "Galerie – Holdudvar Gästehaus, Tiszafüred"},
        "desc": {"hu": "Fotók a Holdudvar Vendégház három apartmanjáról (Telihold, Félhold, Holdfény), a gondozott kertről és a fedett teraszról Tiszafüreden.",
                 "en": "Photos of the three apartments of Holdudvar Guesthouse (Telihold, Félhold, Holdfény), the tended garden and the covered terrace in Tiszafüred.",
                 "de": "Fotos der drei Apartments des Holdudvar Gästehauses (Telihold, Félhold, Holdfény), des gepflegten Gartens und der überdachten Terrasse in Tiszafüred."},
        "sitemap": True,
    },
    "naptar": {
        "title": {"hu": "Szabad időpontok – Holdudvar Vendégház, Tiszafüred",
                  "en": "Availability – Holdudvar Guesthouse, Tiszafüred",
                  "de": "Freie Termine – Holdudvar Gästehaus, Tiszafüred"},
        "desc": {"hu": "A Holdudvar Vendégház három apartmanjának szabad és foglalt napjai egy naptárban, Tiszafüreden.",
                 "en": "Free and booked days of the three Holdudvar Guesthouse apartments in one calendar, Tiszafüred.",
                 "de": "Freie und belegte Tage der drei Apartments des Holdudvar Gästehauses in einem Kalender, Tiszafüred."},
        "sitemap": True,
    },
    "gyik": {
        "title": {"hu": "Gyakori kérdések – Holdudvar Vendégház, Tiszafüred",
                  "en": "FAQ – Holdudvar Guesthouse, Tiszafüred",
                  "de": "Häufige Fragen – Holdudvar Gästehaus, Tiszafüred"},
        "desc": {"hu": "Érkezés és távozás, fizetés és lemondás, felszereltség, házirend és programok a környéken: válaszok a Holdudvar Vendégház vendégeinek.",
                 "en": "Arrival and departure, payment and cancellation, amenities, house rules and things to do nearby: answers for guests of Holdudvar Guesthouse.",
                 "de": "An- und Abreise, Zahlung und Stornierung, Ausstattung, Hausordnung und Ausflugsziele in der Umgebung: Antworten für die Gäste des Holdudvar Gästehauses."},
        "sitemap": True,
    },
    "kornyek": {
        "title": {"hu": "Tiszafüred látnivalók, éttermek, strand – Holdudvar Vendégház",
                  "en": "Tiszafüred: sights, restaurants, beach – Holdudvar Guesthouse",
                  "de": "Tiszafüred: Sehenswertes, Restaurants, Strand – Holdudvar Gästehaus"},
        "desc": {"hu": "Tiszafüredi Szabadvízi Strand (belépő, nyitvatartás), csónaktúra, horgászat, éttermek és látnivalók térképen, távolsággal a Holdudvar Vendégháztól.",
                 "en": "Tiszafüred lake beach (fees, opening times), boat tours, fishing, restaurants and sights on a map, with distances from Holdudvar Guesthouse.",
                 "de": "Seestrand Tiszafüred (Eintritt, Öffnungszeiten), Bootstouren, Angeln, Restaurants und Sehenswertes auf der Karte, mit Entfernungen vom Holdudvar Gästehaus."},
        "sitemap": True,
    },
    "impresszum": {
        "title": {"hu": "Impresszum – Holdudvar Vendégház", "en": "Imprint – Holdudvar Guesthouse", "de": "Impressum – Holdudvar Gästehaus"},
        "desc": {"hu": "A Holdudvar Vendégház (Tiszafüred) üzemeltetőjének adatai.", "en": "Operator details of Holdudvar Guesthouse, Tiszafüred.", "de": "Angaben zum Betreiber des Holdudvar Gästehauses in Tiszafüred."},
        "sitemap": False,
    },
    "adatkezeles": {
        "title": {"hu": "Adatkezelési tájékoztató – Holdudvar Vendégház", "en": "Privacy notice – Holdudvar Guesthouse", "de": "Datenschutzerklärung – Holdudvar Gästehaus"},
        "desc": {"hu": "Hogyan kezeli a Holdudvar Vendégház az érdeklődők személyes adatait.", "en": "How Holdudvar Guesthouse handles the personal data of enquirers.", "de": "Wie das Holdudvar Gästehaus die personenbezogenen Daten von Interessenten behandelt."},
        "sitemap": False,
    },
}


def url(page, lang, base=BASE):
    path = "" if page == "index" else f"{page}.html"
    return base + LANG_DIR[lang] + path


def split_lang(html, keep):
    """A másik nyelv <span lang> elemeit (tartalmukkal együtt) törli, a megtartott nyelvűeket kibontja."""
    out, stack, pos, dropping = [], [], 0, 0
    for m in re.finditer(r"<span(?=[\s>])([^>]*)>|</span>", html):
        if not dropping:
            out.append(html[pos:m.start()])
        pos = m.end()
        if m.group(0) == "</span>":
            act = stack.pop()
            if act == "drop":
                dropping -= 1
            elif not dropping and act == "keep":
                out.append("</span>")
            continue
        if dropping:
            stack.append("inner"); continue
        attrs = m.group(1)
        lm = re.search(r'\slang="(hu|en|de)"', attrs)
        if not lm:
            stack.append("keep"); out.append(m.group(0)); continue
        if lm.group(1) != keep:
            stack.append("drop"); dropping += 1; continue
        rest = (attrs[:lm.start()] + attrs[lm.end():]).strip()
        if rest:
            stack.append("keep"); out.append(f"<span {rest}>")
        else:
            stack.append("unwrap")
    out.append(html[pos:])
    return "".join(out)


def apply_en_attrs(html):
    """data-en-alt/aria/title → a valódi attribútum angol értéke; a data-en-* attribútumok törlése."""
    def fix(m):
        tag = m.group(0)
        for a in ("alt", "aria-label", "title"):
            en = re.search(rf'\sdata-en-{a.split("-")[0] if a != "aria-label" else "aria"}="([^"]*)"', tag)
            if en:
                if re.search(rf'\s{a}="[^"]*"', tag):
                    tag = re.sub(rf'(\s{a}=")[^"]*(")', lambda x: x.group(1) + en.group(1) + x.group(2), tag, count=1)
                else:
                    tag = tag[:-1] + f' {a}="{en.group(1)}">'
        return tag
    html = re.sub(r"<[a-z][^>]*\sdata-en-[a-z]+=\"[^\"]*\"[^>]*>", fix, html)
    return html


def strip_en_attrs(html):
    return re.sub(r'\sdata-en-[a-z]+="[^"]*"', "", html)


def relink(html, lang):
    # belső linkek: index.html → ./ ; angol oldalon az assets/favicon útvonalak egy szinttel feljebb
    # SVG-ikonok: a sprite minden oldalon beágyazva van, külső hivatkozás nem működik
    html = re.sub(r'<use href="index\.html(#[^"]*)"', lambda m: f'<use href="{m.group(1)}"', html)
    html = re.sub(r'href="index\.html(#[^"]*)?"', lambda m: f'href="./{m.group(1) or ""}"', html)
    if lang != "hu":
        def up(v):
            return ", ".join(("../" + p.strip()) if re.match(r"(assets/|favicon)", p.strip()) else p.strip() for p in v.split(","))
        html = re.sub(r'\b(src|href|srcset|imagesrcset)="([^"]*)"', lambda m: f'{m.group(1)}="{up(m.group(2))}"', html)
    return html


def href_to(page, frm, to):
    f = "" if page == "index" else f"{page}.html"
    return ("" if frm == "hu" else "../") + LANG_DIR[to] + f


def lang_switch(page, lang):
    """Asztali nyelvváltó: legördülő menü (details), a fejlécben az aktuális nyelv kódja."""
    items = []
    for code in LANGS:
        n = NAMES[code]
        if code == lang:
            items.append(f'<li><span class="lang-dd__opt" lang="{code}" aria-current="true"><b>{n[0]}</b>{n[1]}</span></li>')
        else:
            items.append(f'<li><a class="lang-dd__opt" href="{href_to(page, lang, code)}" hreflang="{code}" lang="{code}"><b>{n[0]}</b>{n[1]}</a></li>')
    chev = '<svg class="lang-dd__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
    return (f'<details class="lang-dd"><summary aria-label="{GROUP_LABEL[lang]}: {NAMES[lang][1]}">{NAMES[lang][0]}{chev}</summary>'
            f'<ul class="lang-dd__list">{"".join(items)}</ul></details>')


def lang_row(page, lang):
    """Mobil menü: „Nyelv” sor, jobbra HU | EN | DE kapcsoló (az aktuális kiemelve)."""
    opts = []
    for code in LANGS:
        n = NAMES[code]
        if code == lang:
            opts.append(f'<span class="lang-row__opt" aria-current="true">{n[0]}</span>')
        else:
            opts.append(f'<a class="lang-row__opt" href="{href_to(page, lang, code)}" hreflang="{code}" lang="{code}" aria-label="{n[1]}">{n[0]}</a>')
    lbl = '<span lang="hu">Nyelv</span><span lang="en">Language</span>'
    return f'<div class="lang-row"><span class="lang-row__lbl">{lbl}</span><span class="lang-seg">{"".join(opts)}</span></div>'


M2 = {"Telihold": 40, "Félhold": 38, "Holdfény": 52}


def jsonld(lang):
    T = lambda hu, en_, de_: de_ if lang == "de" else (en_ if lang == "en" else hu)
    en = lang == "en"
    de = lang == "de"
    home = url("index", lang)
    apts = [
        ("Telihold", "apt-telihold", 4,
         "Önálló kisház privát terasszal, a porta csendes sarkában; franciaágy és kihúzható ülőgarnitúra, teljesen felszerelt konyha. Pároknak, legfeljebb 4 fős családoknak.",
         "A standalone cottage with a private terrace in the quiet corner of the estate; double bed and a pull-out sofa, fully equipped kitchen. For couples or families of up to four.",
         "Freistehendes Häuschen mit privater Terrasse in der ruhigen Ecke des Grundstücks; Doppelbett und ausziehbares Sofa, voll ausgestattete Küche. Für Paare oder Familien mit bis zu vier Personen."),
        ("Félhold", "apt-felhold", 4,
         "Önálló apartman a főépületben, saját teraszrésszel; franciaágy és 2 különálló heverő, teljesen felszerelt konyha. Pároknak és 4 fős családoknak.",
         "A self-contained apartment in the main house with its own terrace area; double bed and two separate single beds, fully equipped kitchen. For couples and families of four.",
         "Abgeschlossenes Apartment im Haupthaus mit eigenem Terrassenbereich; Doppelbett und zwei getrennte Einzelbetten, voll ausgestattete Küche. Für Paare und vierköpfige Familien."),
        ("Holdfény", "apt-holdfeny", 6,
         "Két külön hálószoba és tágas, otthonos nappali, saját, jól felszerelt konyha. Családoknak, nagyobb baráti társaságoknak.",
         "Two separate bedrooms and a spacious, homely living room, own well-equipped kitchen. For families and larger groups of friends.",
         "Zwei getrennte Schlafzimmer und ein geräumiges, gemütliches Wohnzimmer, eigene, gut ausgestattete Küche. Für Familien und größere Freundesgruppen."),
    ]
    am = [("Wifi", "Wi-Fi", "WLAN"), ("Klíma", "Air conditioning", "Klimaanlage"),
          ("Ingyenes, kamerával figyelt parkolás", "Free, camera-monitored parking", "Kostenloser, kameraüberwachter Parkplatz"),
          ("Gondozott kert napozóágyakkal és kerti zuhannyal", "Tended garden with sun loungers and garden shower", "Gepflegter Garten mit Sonnenliegen und Gartendusche"),
          ("Fedett terasz, közös társalgó", "Covered terrace, shared lounge", "Überdachte Terrasse, gemeinsamer Aufenthaltsraum"),
          ("Grillezés és bográcsozás", "Grill and cauldron cooking", "Grillen und Kochen im Kessel")]
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "LodgingBusiness",
                "@id": BASE + "#lodging",
                "name": "Holdudvar Vendégház",
                "alternateName": T("Holdudvar Guesthouse", "Holdudvar Guesthouse", "Holdudvar Gästehaus"),
                "description": T("Három önálló apartman 2–6 főre egy felújított, százéves házban, gondozott kerttel Tiszafüreden, a Tisza-tó közelében.",
                                 "Three self-contained apartments for 2–6 guests in a renovated century-old house with a tended garden in Tiszafüred, near Lake Tisza.",
                                 "Drei abgeschlossene Apartments für 2–6 Gäste in einem renovierten, hundertjährigen Haus mit gepflegtem Garten in Tiszafüred, nahe dem Theiß-See."),
                "url": home,
                "image": [BASE + "assets/img/og-image.jpg", BASE + "assets/img/homlokzat-1600.webp", BASE + "assets/img/kert-1600.webp"],
                "telephone": ["+36202589544"],
                "email": "holdudvartiszato@gmail.com",
                "address": {"@type": "PostalAddress", "streetAddress": "Igari út 21.", "postalCode": "5350",
                            "addressLocality": "Tiszafüred", "addressRegion": "Jász-Nagykun-Szolnok", "addressCountry": "HU"},
                "hasMap": "https://www.google.com/maps?cid=471041154290204105",
                "geo": {"@type": "GeoCoordinates", "latitude": 47.612856, "longitude": 20.761123},
                "priceRange": T("25 000 Ft/éjtől", "from HUF 25,000 per night", "ab 25.000 HUF pro Nacht"),
                "checkinTime": "15:00",
                "checkoutTime": "10:00",
                "petsAllowed": True,
                "numberOfRooms": 3,
                "currenciesAccepted": "HUF",
                "paymentAccepted": T("készpénz, átutalás, OTP SZÉP-kártya", "cash, bank transfer, OTP SZÉP card", "Bargeld, Überweisung, OTP SZÉP-Karte"),
                "identifier": {"@type": "PropertyValue", "propertyID": "NTAK", "value": "MA20015846"},
                "amenityFeature": [{"@type": "LocationFeatureSpecification", "name": T(h, e, g), "value": True} for h, e, g in am],
                "containsPlace": [
                    {"@type": "Apartment", "name": n, "url": url(frag[4:], lang) if frag[4:] in PAGES else f"{home}#{frag}", "description": T(hu, en_, de_),
                     "floorSize": {"@type": "QuantitativeValue", "value": M2[n], "unitCode": "MTK"},
                     "occupancy": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": mx}}
                    for n, frag, mx, hu, en_, de_ in apts
                ],
                "sameAs": ["https://www.facebook.com/holdudvarvendeghaz", "https://www.instagram.com/holdudvarvendeghaz",
                           "https://www.google.com/maps?cid=471041154290204105", "https://szallas.hu/holdudvar-vendeghaz-tiszafured"],
            },
            {
                "@type": "WebSite",
                "@id": BASE + "#website",
                "url": BASE,
                "name": "Holdudvar Vendégház",
                "inLanguage": ["hu", "en", "de"],
                "publisher": {"@id": BASE + "#lodging"},
            },
        ],
    }
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>"


def faq_jsonld(html):
    """FAQPage a már egynyelvű GYIK-oldal kérdéseiből (a látható szöveggel egyezően)."""
    def text(frag):
        frag = re.sub(r"<[^>]+>", " ", frag)
        return re.sub(r"\s+", " ", frag).strip()
    qa = []
    for d in re.findall(r"<details(?: [^>]*)?>(.*?)</details>", html, flags=re.S):
        q = re.search(r"<summary>(.*?)</summary>", d, flags=re.S)
        a = re.search(r'<div class="faq__a">(.*)', d, flags=re.S)
        if q and a:
            qa.append({"@type": "Question", "name": text(q.group(1)),
                       "acceptedAnswer": {"@type": "Answer", "text": text(re.sub(r"<table.*?</table>", "", a.group(1), flags=re.S))}})
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa}
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>"


def apt_jsonld(page, lang):
    """Apartman-oldal: a főoldali Apartment-elem saját címmel, képekkel, a vendégházhoz kötve."""
    name = P_NAME[page]
    graph = json.loads(re.search(r">\n(.*)\n<", jsonld(lang), flags=re.S).group(1))["@graph"]
    a = next(x for x in graph[0]["containsPlace"] if x["name"] == name)
    imgs = [n + "-1600.webp" for g in GROUPS if g[0] == name for n in g[2]]
    data = {"@context": "https://schema.org", **a, "@id": url(page, "hu") + "#apartment", "url": url(page, lang),
            "image": [BASE + "assets/img/" + i for i in imgs], "address": graph[0]["address"], "petsAllowed": True,
            "containedInPlace": {"@type": "LodgingBusiness", "@id": BASE + "#lodging", "name": "Holdudvar Vendégház", "url": url("index", lang)}}
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>"


P_NAME = {"telihold": "Telihold", "felhold": "Félhold", "holdfeny": "Holdfény"}
LOCALE = {"hu": "hu_HU", "en": "en_GB", "de": "de_DE"}
OG_ALT = {"hu": "A Holdudvar Vendégház fehér homlokzata Tiszafüreden",
          "en": "The white front of Holdudvar Guesthouse in Tiszafüred",
          "de": "Die weiße Fassade des Holdudvar Gästehauses in Tiszafüred"}


def head_meta(page, lang):
    P = PAGES[page]
    robots = "index, follow" if (INDEXABLE and P["sitemap"]) else ("noindex, follow" if INDEXABLE else "noindex, nofollow")
    og_img, og_alt = BASE + "assets/img/og-image.jpg", OG_ALT[lang]
    if page in P_NAME:   # megosztáskor az adott apartman fotója látszik (1200×630, a galéria első képéből)
        first = next(g[2][0] for g in GROUPS if g[0] == P_NAME[page])
        og_img, og_alt = BASE + f"assets/img/og-{page}.jpg", {"hu": PHOTO[first][0], "en": PHOTO[first][1], "de": DE.get(PHOTO[first][1], PHOTO[first][1])}[lang]
    lines = [
        f'<meta name="robots" content="{robots}">',
        f'<link rel="canonical" href="{url(page, lang)}">',
        *[f'<link rel="alternate" hreflang="{l}" href="{url(page, l)}">' for l in LANGS],
        f'<link rel="alternate" hreflang="x-default" href="{url(page, "hu")}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Holdudvar Vendégház">',
        f'<meta property="og:title" content="{P["title"][lang]}">',
        f'<meta property="og:description" content="{P["desc"][lang]}">',
        f'<meta property="og:url" content="{url(page, lang)}">',
        f'<meta property="og:locale" content="{LOCALE[lang]}">',
        *[f'<meta property="og:locale:alternate" content="{LOCALE[l]}">' for l in LANGS if l != lang],
        f'<meta property="og:image" content="{og_img}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{og_alt}">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    return "\n".join(lines)


def build(page, lang):
    src = (SRC / f"{page}.html").read_text(encoding="utf-8")
    P = PAGES[page]
    h = src
    h = re.sub(r'<html lang="[a-z]+" data-lang="[a-z]+">', f'<html lang="{lang}" data-lang="{lang}">', h, count=1)
    h = re.sub(r"<title>.*?</title>", f"<title>{P['title'][lang]}</title>", h, count=1, flags=re.S)
    h = re.sub(r'<meta name="title-(hu|en|de)" content="[^"]*">\n', "", h)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{P["desc"][lang]}">', h, count=1)
    h = re.sub(r'<meta (property|name)="(og|twitter):[^"]*" content="[^"]*">\n', "", h)
    h = re.sub(r'<link rel="(canonical|alternate)"[^>]*>\n', "", h)
    h = re.sub(r'<meta name="robots" content="[^"]*">', head_meta(page, lang), h, count=1)
    # nincs nyelvi tárolás/átirányítás: a nyelvet az URL dönti el
    h = re.sub(r"try\{var l=localStorage\.getItem\('holdudvar_lang'\);[^\n]*\}catch\(e\)\{\}", "", h)
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: jsonld(lang) if page == "index" else "", h, count=1, flags=re.S)
    h = re.sub(r'<button type="button" class="lang-btn" data-lang-toggle[^>]*>.*?</button>', lambda m: lang_switch(page, lang), h, flags=re.S)
    h = h.replace('<div class="lang-row" data-lang-row></div>', lang_row(page, lang))
    # csak az angol oldalra szánt blokkok (data-only="en")
    if lang == "hu":
        h = re.sub(r'<details class="review__orig" data-only="en">.*?</details>\s*', "", h, flags=re.S)
    else:
        h = h.replace(' data-only="en"', "")
    if lang == "de":
        for k, v in DE_EXTRA.items():
            h = h.replace(f">{k}</span>", f">{v}</span>")
        h = to_de(h)
        h = de_attrs(h)
    h = split_lang(h, lang)
    h = apply_en_attrs(h) if lang in ("en", "de") else h
    h = strip_en_attrs(h)
    h = relink(h, lang)
    if page == "gyik":
        h = h.replace("</head>", faq_jsonld(h) + "\n</head>", 1)
    if page in P_NAME:
        h = h.replace("</head>", apt_jsonld(page, lang) + "\n</head>", 1)
    out = ROOT / (LANG_DIR[lang] + f"{page}.html")
    out.parent.mkdir(exist_ok=True)
    out.write_text(h, encoding="utf-8")
    return out, h


def main():
    for page in PAGES:
        for lang in LANGS:
            out, h = build(page, lang)
            left = len(re.findall(r'<span lang="(hu|en|de)"', h))
            print(f"{out.relative_to(ROOT)}  {len(h)} B  maradék nyelvi span: {left}")
    # sitemap: csak az indexelhető oldalak, hreflang-párokkal
    urls = []
    for page, P in PAGES.items():
        if not P["sitemap"]:
            continue
        for lang in LANGS:
            alts = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{url(page, l)}"/>' for l in LANGS)
            alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url(page, "hu")}"/>'
            urls.append(f"  <url>\n    <loc>{url(page, lang)}</loc>{alts}\n  </url>")
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
                                      + "\n".join(urls) + "\n</urlset>\n", encoding="utf-8")
    robots = ("User-agent: *\nDisallow: /tools/\n\nSitemap: " + BASE + "sitemap.xml\n") if INDEXABLE else "User-agent: *\nDisallow: /\n"
    (ROOT / "robots.txt").write_text(robots, encoding="utf-8")
    if MISSING:
        print("HIÁNYZÓ NÉMET FORDÍTÁS:", len(MISSING))
        for k in sorted(MISSING):
            print("  -", k[:120])
        raise SystemExit(1)
    print("sitemap.xml, robots.txt  (indexable =", INDEXABLE, ", base =", BASE + ")")


if __name__ == "__main__":
    main()
