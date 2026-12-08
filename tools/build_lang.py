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
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src"
CFG = json.loads((ROOT / "tools" / "site.json").read_text(encoding="utf-8"))
BASE = CFG["base"].rstrip("/") + "/"
INDEXABLE = bool(CFG["indexable"])

PAGES = {
    "index": {
        "title": {"hu": "Holdudvar Vendégház – szállás Tiszafüreden, a Tisza-tónál",
                  "en": "Holdudvar Guesthouse – accommodation in Tiszafüred, Lake Tisza"},
        "desc": {"hu": "Három önálló apartman 2–6 főre Tiszafüreden, a Tisza-tó közelében. Gondozott kert, fedett terasz, ingyenes parkolás. Árak, árkalkulátor, közvetlen ajánlatkérés.",
                 "en": "Three self-contained apartments for 2–6 guests in Tiszafüred, near Lake Tisza. Tended garden, covered terrace, free parking. Prices, calculator, direct quote requests."},
        "sitemap": True,
    },
    "galeria": {
        "title": {"hu": "Galéria – Holdudvar Vendégház, Tiszafüred",
                  "en": "Gallery – Holdudvar Guesthouse, Tiszafüred"},
        "desc": {"hu": "Fotók a Holdudvar Vendégház három apartmanjáról (Telihold, Félhold, Holdfény), a gondozott kertről és a fedett teraszról Tiszafüreden.",
                 "en": "Photos of the three apartments of Holdudvar Guesthouse (Telihold, Félhold, Holdfény), the tended garden and the covered terrace in Tiszafüred."},
        "sitemap": True,
    },
    "gyik": {
        "title": {"hu": "Gyakori kérdések – Holdudvar Vendégház, Tiszafüred",
                  "en": "FAQ – Holdudvar Guesthouse, Tiszafüred"},
        "desc": {"hu": "Érkezés és távozás, fizetés és lemondás, felszereltség, házirend és programok a környéken: válaszok a Holdudvar Vendégház vendégeinek.",
                 "en": "Arrival and departure, payment and cancellation, amenities, house rules and things to do nearby: answers for guests of Holdudvar Guesthouse."},
        "sitemap": True,
    },
    "impresszum": {
        "title": {"hu": "Impresszum – Holdudvar Vendégház", "en": "Imprint – Holdudvar Guesthouse"},
        "desc": {"hu": "A Holdudvar Vendégház (Tiszafüred) üzemeltetőjének adatai.", "en": "Operator details of Holdudvar Guesthouse, Tiszafüred."},
        "sitemap": False,
    },
    "adatkezeles": {
        "title": {"hu": "Adatkezelési tájékoztató – Holdudvar Vendégház", "en": "Privacy notice – Holdudvar Guesthouse"},
        "desc": {"hu": "Hogyan kezeli a Holdudvar Vendégház az érdeklődők személyes adatait.", "en": "How Holdudvar Guesthouse handles the personal data of enquirers."},
        "sitemap": False,
    },
}
OTHER = {"hu": "en", "en": "hu"}


def url(page, lang, base=BASE):
    path = "" if page == "index" else f"{page}.html"
    return base + ("en/" if lang == "en" else "") + path


def split_lang(html, keep):
    """A másik nyelv <span lang> elemeit (tartalmukkal együtt) törli, a megtartott nyelvűeket kibontja."""
    drop = OTHER[keep]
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
        lm = re.search(r'\slang="(hu|en)"', attrs)
        if not lm:
            stack.append("keep"); out.append(m.group(0)); continue
        if lm.group(1) == drop:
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
    if lang == "en":
        def up(v):
            return ", ".join(("../" + p.strip()) if re.match(r"(assets/|favicon)", p.strip()) else p.strip() for p in v.split(","))
        html = re.sub(r'\b(src|href|srcset|imagesrcset)="([^"]*)"', lambda m: f'{m.group(1)}="{up(m.group(2))}"', html)
    return html


def lang_link(page, lang):
    other = OTHER[lang]
    href = ("en/" if other == "en" else "../") + ("" if page == "index" else f"{page}.html")
    label = {"en": ("EN – English version", "EN"), "hu": ("HU – magyar változat", "HU")}[other]
    return f'<a class="lang-btn" href="{href}" hreflang="{other}" aria-label="{label[0]}">{label[1]}</a>'


def lang_row(page, lang):
    """Mobil menü: „Nyelv” sor, jobbra HU | EN kapcsoló (az aktuális kiemelve)."""
    other = OTHER[lang]
    href = ("en/" if other == "en" else "../") + ("" if page == "index" else f"{page}.html")
    names = {"hu": ("HU", "Magyar"), "en": ("EN", "English")}
    opts = []
    for code in ("hu", "en"):
        if code == lang:
            opts.append(f'<span class="lang-row__opt" aria-current="true">{names[code][0]}</span>')
        else:
            opts.append(f'<a class="lang-row__opt" href="{href}" hreflang="{code}" lang="{code}" aria-label="{names[code][1]}">{names[code][0]}</a>')
    lbl = '<span lang="hu">Nyelv</span><span lang="en">Language</span>'
    return f'<div class="lang-row"><span class="lang-row__lbl">{lbl}</span><span class="lang-seg">{"".join(opts)}</span></div>'


def jsonld(lang):
    en = lang == "en"
    home = url("index", lang)
    apts = [
        ("Telihold", "apt-telihold", 4,
         "Önálló kisház privát terasszal, a porta csendes sarkában; franciaágy és kihúzható ülőgarnitúra, teljesen felszerelt konyha. Pároknak, legfeljebb 4 fős családoknak.",
         "A standalone cottage with a private terrace in the quiet corner of the estate; double bed and a pull-out sofa, fully equipped kitchen. For couples or families of up to four."),
        ("Félhold", "apt-felhold", 4,
         "Önálló apartman a főépületben, saját teraszrésszel; franciaágy és 2 különálló heverő, teljesen felszerelt konyha. Pároknak és 4 fős családoknak.",
         "A self-contained apartment in the main house with its own terrace area; double bed and two separate single beds, fully equipped kitchen. For couples and families of four."),
        ("Holdfény", "apt-holdfeny", 6,
         "Két külön hálószoba és tágas, otthonos nappali, saját, jól felszerelt konyha. Családoknak, nagyobb baráti társaságoknak.",
         "Two separate bedrooms and a spacious, homely living room, own well-equipped kitchen. For families and larger groups of friends."),
    ]
    am = [("Wifi", "Wi-Fi"), ("Klíma", "Air conditioning"), ("Ingyenes, kamerával figyelt parkolás", "Free, camera-monitored parking"),
          ("Gondozott kert napozóágyakkal és kerti zuhannyal", "Tended garden with sun loungers and garden shower"),
          ("Fedett terasz, közös társalgó", "Covered terrace, shared lounge"), ("Grillezés és bográcsozás", "Grill and cauldron cooking")]
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "LodgingBusiness",
                "@id": BASE + "#lodging",
                "name": "Holdudvar Vendégház",
                "alternateName": "Holdudvar Guesthouse",
                "description": ("Three self-contained apartments for 2–6 guests in a renovated century-old house with a tended garden in Tiszafüred, near Lake Tisza."
                                if en else "Három önálló apartman 2–6 főre egy felújított, százéves házban, gondozott kerttel Tiszafüreden, a Tisza-tó közelében."),
                "url": home,
                "image": [BASE + "assets/img/og-image.jpg", BASE + "assets/img/homlokzat-1600.webp", BASE + "assets/img/kert-1600.webp"],
                "telephone": ["+36202589544"],
                "email": "holdudvartiszato@gmail.com",
                "address": {"@type": "PostalAddress", "streetAddress": "Igari út 21.", "postalCode": "5350",
                            "addressLocality": "Tiszafüred", "addressRegion": "Jász-Nagykun-Szolnok", "addressCountry": "HU"},
                "hasMap": "https://www.google.com/maps/search/?api=1&query=Holdudvar+Vend%C3%A9gh%C3%A1z+Tiszaf%C3%BCred+Igari+%C3%BAt+21",
                "checkinTime": "15:00",
                "checkoutTime": "10:00",
                "petsAllowed": True,
                "numberOfRooms": 3,
                "currenciesAccepted": "HUF",
                "paymentAccepted": "cash, bank transfer, OTP SZÉP card" if en else "készpénz, átutalás, OTP SZÉP-kártya",
                "identifier": {"@type": "PropertyValue", "propertyID": "NTAK", "value": "MA20015846"},
                "amenityFeature": [{"@type": "LocationFeatureSpecification", "name": e if en else h, "value": True} for h, e in am],
                "containsPlace": [
                    {"@type": "Apartment", "name": n, "url": f"{home}#{frag}", "description": de if en else hu,
                     "occupancy": {"@type": "QuantitativeValue", "minValue": 2 if mx == 4 else 4, "maxValue": mx}}
                    for n, frag, mx, hu, de in apts
                ],
                "sameAs": ["https://www.facebook.com/holdudvarvendeghaz", "https://www.instagram.com/holdudvarvendeghaz"],
            },
            {
                "@type": "WebSite",
                "@id": BASE + "#website",
                "url": BASE,
                "name": "Holdudvar Vendégház",
                "inLanguage": ["hu", "en"],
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


def head_meta(page, lang):
    P = PAGES[page]
    robots = "index, follow" if (INDEXABLE and P["sitemap"]) else ("noindex, follow" if INDEXABLE else "noindex, nofollow")
    og_img = BASE + "assets/img/og-image.jpg"
    lines = [
        f'<meta name="robots" content="{robots}">',
        f'<link rel="canonical" href="{url(page, lang)}">',
        f'<link rel="alternate" hreflang="hu" href="{url(page, "hu")}">',
        f'<link rel="alternate" hreflang="en" href="{url(page, "en")}">',
        f'<link rel="alternate" hreflang="x-default" href="{url(page, "hu")}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Holdudvar Vendégház">',
        f'<meta property="og:title" content="{P["title"][lang]}">',
        f'<meta property="og:description" content="{P["desc"][lang]}">',
        f'<meta property="og:url" content="{url(page, lang)}">',
        f'<meta property="og:locale" content="{"en_GB" if lang == "en" else "hu_HU"}">',
        f'<meta property="og:locale:alternate" content="{"hu_HU" if lang == "en" else "en_GB"}">',
        f'<meta property="og:image" content="{og_img}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{"The garden and covered porch of Holdudvar Guesthouse in Tiszafüred" if lang == "en" else "A Holdudvar Vendégház kertje és fedett tornáca Tiszafüreden"}">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    return "\n".join(lines)


def build(page, lang):
    src = (SRC / f"{page}.html").read_text(encoding="utf-8")
    P = PAGES[page]
    h = src
    h = re.sub(r'<html lang="[a-z]+" data-lang="[a-z]+">', f'<html lang="{lang}" data-lang="{lang}">', h, count=1)
    h = re.sub(r"<title>.*?</title>", f"<title>{P['title'][lang]}</title>", h, count=1, flags=re.S)
    h = re.sub(r'<meta name="title-(hu|en)" content="[^"]*">\n', "", h)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{P["desc"][lang]}">', h, count=1)
    h = re.sub(r'<meta (property|name)="(og|twitter):[^"]*" content="[^"]*">\n', "", h)
    h = re.sub(r'<link rel="(canonical|alternate)"[^>]*>\n', "", h)
    h = re.sub(r'<meta name="robots" content="[^"]*">', head_meta(page, lang), h, count=1)
    # nincs nyelvi tárolás/átirányítás: a nyelvet az URL dönti el
    h = re.sub(r"try\{var l=localStorage\.getItem\('holdudvar_lang'\);[^\n]*\}catch\(e\)\{\}", "", h)
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: jsonld(lang) if page == "index" else "", h, count=1, flags=re.S)
    h = re.sub(r'<button type="button" class="lang-btn" data-lang-toggle[^>]*>.*?</button>', lambda m: lang_link(page, lang), h, flags=re.S)
    h = h.replace('<div class="lang-row" data-lang-row></div>', lang_row(page, lang))
    # csak az angol oldalra szánt blokkok (data-only="en")
    if lang == "hu":
        h = re.sub(r'<details class="review__orig" data-only="en">.*?</details>\s*', "", h, flags=re.S)
    else:
        h = h.replace(' data-only="en"', "")
    h = split_lang(h, lang)
    h = apply_en_attrs(h) if lang == "en" else h
    h = strip_en_attrs(h)
    h = relink(h, lang)
    if page == "gyik":
        h = h.replace("</head>", faq_jsonld(h) + "\n</head>", 1)
    out = ROOT / (("en/" if lang == "en" else "") + f"{page}.html")
    out.parent.mkdir(exist_ok=True)
    out.write_text(h, encoding="utf-8")
    return out, h


def main():
    for page in PAGES:
        for lang in ("hu", "en"):
            out, h = build(page, lang)
            left = len(re.findall(r'<span lang="(hu|en)"', h))
            print(f"{out.relative_to(ROOT)}  {len(h)} B  maradék nyelvi span: {left}")
    # sitemap: csak az indexelhető oldalak, hreflang-párokkal
    urls = []
    for page, P in PAGES.items():
        if not P["sitemap"]:
            continue
        for lang in ("hu", "en"):
            alts = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{url(page, l)}"/>' for l in ("hu", "en"))
            alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url(page, "hu")}"/>'
            urls.append(f"  <url>\n    <loc>{url(page, lang)}</loc>{alts}\n  </url>")
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
                                      + "\n".join(urls) + "\n</urlset>\n", encoding="utf-8")
    robots = ("User-agent: *\nDisallow: /tools/\n\nSitemap: " + BASE + "sitemap.xml\n") if INDEXABLE else "User-agent: *\nDisallow: /\n"
    (ROOT / "robots.txt").write_text(robots, encoding="utf-8")
    print("sitemap.xml, robots.txt  (indexable =", INDEXABLE, ", base =", BASE + ")")


if __name__ == "__main__":
    main()
