"""Apartmanonkénti 3 kép + galéria-válogatás + nagyító (dialog) az index forrásába,
a teljes galéria pedig a tools/src/_galeria-tartalom.html-be (ebből lesz a galeria.html: tools/build_pages.py).

Idempotens: a <!-- GALERIA:START/END --> és <!-- NAGYITO:START/END --> jelölők közti részt cseréli.
Futtatás:  py tools/build_gallery.py
"""
import unicodedata
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"

# név: (magyar alt, angol alt)
P = {
    "telihold-terasz": ("A Telihold kisház fedett terasza kerti bútorokkal", "The covered terrace of the Telihold cottage with garden furniture"),
    "telihold-nappali": ("A Telihold nappalija, mögötte a konyha és az étkező", "The Telihold living room, with the kitchen and dining area behind"),
    "telihold-nappali2": ("A Telihold nappalija szürke ülőgarnitúrával", "The Telihold living room with a grey sofa"),
    "telihold-konyha": ("Megterített asztal a Telihold étkezőjében", "A laid table in the Telihold dining area"),
    "telihold-halo": ("A Telihold hálószobája franciaággyal", "The Telihold bedroom with a double bed"),
    "telihold-furdo": ("A Telihold zuhanyzós fürdőszobája", "The Telihold shower bathroom"),
    "felhold-nappali": ("A Félhold nappalija sarokkanapéval", "The Félhold living room with a corner sofa"),
    "felhold-etkezo": ("A Félhold konyhája és étkezőasztala", "The Félhold kitchen and dining table"),
    "felhold-halo": ("A Félhold hálószobája franciaággyal", "The Félhold bedroom with a double bed"),
    "felhold-eloszoba": ("A Félhold előszobája fa ajtóval", "The Félhold hallway with a wooden door"),
    "holdfeny-nappali2": ("A Holdfény nappalija sötét kanapéval", "The Holdfény living room with a dark sofa"),
    "holdfeny-nappali": ("A Holdfény nappalija festett szekrénnyel", "The Holdfény living room with a painted cabinet"),
    "holdfeny-konyha": ("A Holdfény konyhája és étkezőasztala", "The Holdfény kitchen and dining table"),
    "holdfeny-halo1": ("A Holdfény egyik hálószobája két ággyal", "A Holdfény bedroom with two beds"),
    "holdfeny-halo2": ("Hálószoba a Holdfényben, két ággyal", "Bedroom in Holdfény, with two beds"),
    "kert": ("A kert és a főépület tornáca esti fényben", "The garden and the main house's porch in evening light"),
    "udvar": ("A főépület fa oszlopos tornáca és a pázsitos udvar", "The main house's timber-pillared porch and the lawned courtyard"),
    "kert-napozo": ("Napozóágyak és kerti hinta a pázsiton", "Sun loungers and a garden swing on the lawn"),
    "terasz-pergola": ("Üvegasztal és székek a fedett teraszon", "A glass table and chairs on the covered terrace"),
    "terasz-etkezo": ("Hosszú étkezőasztal a fedett teraszon", "A long dining table on the covered terrace"),
    "terasz-grill": ("A fedett terasz virágládákkal", "The covered terrace with flower boxes"),
    "terasz-este": ("Fedett faszerkezetes terasz virágokkal és hordókkal", "A covered timber terrace with flowers and barrels"),
}

GROUPS = [
    ("Telihold", "Telihold", ["telihold-terasz", "telihold-nappali", "telihold-nappali2", "telihold-konyha", "telihold-halo"]),
    ("Félhold", "Félhold", ["felhold-nappali", "felhold-etkezo", "felhold-halo"]),
    ("Holdfény", "Holdfény", ["holdfeny-nappali", "holdfeny-konyha", "holdfeny-halo1", "holdfeny-halo2"]),
    ("Kert és terasz", "Garden and terrace", ["terasz-etkezo", "kert", "kert-napozo", "terasz-pergola", "terasz-grill", "terasz-este"]),
]

# a kezdőlapi válogatás (6 kép: 1 nagy + 5 kicsi), a többi a galeria.html-en
TEASER = ["kert-napozo", "kert", "telihold-nappali2", "telihold-konyha", "terasz-pergola", "holdfeny-halo2"]

APT = {"Telihold": ["telihold-terasz", "telihold-nappali", "telihold-halo"],
       "Félhold": ["felhold-nappali", "felhold-etkezo", "felhold-halo"],
       "Holdfény": ["holdfeny-nappali", "holdfeny-konyha", "holdfeny-halo1"]}


def dims(name):
    big = Image.open(IMG / f"{name}-1600.webp").size
    return big


# A galéria- és ízelítő-bélyegek fekvők; az álló (3:4) változat csak a nagyítóban nyílik meg telefonon (user, 12-11).
# True-ra állítva a bélyegek is állók lennének telefonon (g-allo / gal--p, CSS a styles.css végén).
GALLERY_PORTRAIT = False


def allo(name):
    """(w, h) ha van álló (3:4) mobil-változat (tools/build_allo.py), különben None."""
    f = IMG / f"{name}-allo-1600.webp"
    return Image.open(f).size if f.exists() else None


def img(name, sizes, lazy=True, portrait=False):
    w, h = dims(name)
    hu, en = P[name]
    tag = (f'<img src="assets/img/{name}-800.webp" srcset="assets/img/{name}-480.webp 480w, assets/img/{name}-800.webp 800w, assets/img/{name}-1600.webp {w}w" '
           f'sizes="{sizes}" width="{w}" height="{h}"{" loading=\"lazy\"" if lazy else ""} '
           f'alt="{hu}" data-en-alt="{en}">')
    a = allo(name) if portrait else None
    if not a:
        return tag
    pw, ph = a
    return (f'<picture><source media="(max-width: 600px)" srcset="assets/img/{name}-allo-480.webp 480w, assets/img/{name}-allo-800.webp 800w, assets/img/{name}-allo-1600.webp {pw}w" '
            f'sizes="(max-width: 600px) 100vw" width="{pw}" height="{ph}">{tag}</picture>')


def solo_allo(names, big_first):
    """Mobilon (2 oszlop) az álló fotók párban állnak; a párját vesztett álló kép teljes sort kap (g-solo),
    különben lyuk marad mellette. A nem álló kép és a nagy kép mindig teljes sor."""
    solo, pend = set(), None
    for i, n in enumerate(names):
        full = (i == 0 and big_first) or not allo(n)
        if full:
            if pend is not None: solo.add(pend)
            pend = None
        elif pend is None: pend = i
        else: pend = None
    if pend is not None: solo.add(pend)
    return solo


def link(name, inner, cls="ph"):
    hu, en = P[name]
    la = f' data-lb-allo="assets/img/{name}-allo-1600.webp"' if allo(name) else ""
    return (f'<a class="{cls}" href="assets/img/{name}-1600.webp" data-lb="{name}"{la} '
            f'aria-label="Nagyítás: {hu}" data-en-aria="Enlarge: {en}">{inner}</a>')


def apt_media(apt):
    """Apartmankártya-kollázs: MINDIG fekvő képek (user döntése), telefonon is."""
    main, a, b = APT[apt]
    return ('<div class="apt-media">'
            + link(main, img(main, "(max-width: 960px) 100vw, 56vw"), "ph ph--32 apt-media__main")
            + link(a, img(a, "(max-width: 960px) 50vw, 28vw"), "ph ph--32")
            + link(b, img(b, "(max-width: 960px) 50vw, 28vw"), "ph ph--32")
            + "</div>")


def gallery():
    """A galeria.html tartalma: cím, kategória-navigáció, a 4 csoport bento-rácsban."""
    N = sum(len(g[2]) for g in GROUPS)
    out = ['  <section class="section page-top" id="galeria" aria-labelledby="gal-title">',
           '    <div class="wrap">',
           '      <div class="section__head reveal">',
           '        <h1 id="gal-title"><span lang="hu">Galéria</span><span lang="en">Gallery</span></h1>',
           f'        <p><span lang="hu">{N} fotó az apartmanokról, a kertről és a teraszról.</span><span lang="en">{N} photos of the apartments, the garden and the terrace.</span></p>',
           '      </div>']
    # kategória-navigáció: ugrás a csoportokra (a meglévő csoportnevekkel)
    slug = lambda t: "gal-" + "".join(c for c in unicodedata.normalize("NFD", t.lower()) if c.isalnum() and ord(c) < 128)
    nav = ['      <nav class="gal-nav reveal" aria-label="Galéria kategóriák" data-en-aria="Gallery categories"><ul class="gal-nav__list">']
    for hu, en, names in GROUPS:
        lab = f'<span lang="hu">{hu}</span><span lang="en">{en}</span>' if hu != en else hu
        nav.append(f'        <li><a href="#{slug(hu)}">{lab} <span class="gal-count">{len(names)}</span></a></li>')
    nav.append('      </ul></nav>')
    out += nav
    for gi, (hu, en, names) in enumerate(GROUPS):
        out.append(f'      <div class="gal-group{" gal-group--flip" if gi % 2 else ""} reveal" id="{slug(hu)}">')
        out.append(f'        <h2><span lang="hu">{hu}</span><span lang="en">{en}</span> <span class="gal-count">{len(names)}</span></h2>' if hu != en
                   else f'        <h2>{hu} <span class="gal-count">{len(names)}</span></h2>')
        out.append(f'        <ul class="gal gal--{len(names)}{" gal--p" if GALLERY_PORTRAIT else ""}">')
        SOLO = solo_allo(names, len(names) not in (3, 4))
        for i, n in enumerate(names):
            # bento, a fotók 3:2-es arányában (alig vág): 5 kép = nagy + 4 kicsi (4 oszlop),
            # 6 kép = nagy + 5 kicsi (3 oszlop), 4 kép = 2×2 egyforma
            size = "big" if i == 0 and len(names) not in (3, 4) else "sm"
            sizes = "(max-width: 960px) 100vw, 50vw" if size != "sm" else "(max-width: 960px) 50vw, 25vw"
            out.append(f'          <li class="g-{size}{" g-allo" if GALLERY_PORTRAIT and allo(n) else ""}{" g-solo" if GALLERY_PORTRAIT and i in SOLO else ""}">' + link(n, img(n, sizes, portrait=GALLERY_PORTRAIT), "ph") + '</li>')
        out.append('        </ul>')
        out.append('      </div>')
    out += ['      <p class="page-cta reveal"><a class="btn btn--primary" href="index.html#kalkulator"><span lang="hu">Ajánlatkérés</span><span lang="en">Request a quote</span></a></p>',
            '    </div>', '  </section>']
    return "\n".join(out)


def teaser():
    """Kezdőlapi galéria-válogatás: 6 kép (1 nagy + 5 kicsi) + gomb a teljes galériához."""
    N = sum(len(g[2]) for g in GROUPS)
    out = ['<!-- GALERIA:START -->',
           '  <section class="section" id="galeria" aria-labelledby="gal-title">',
           '    <div class="wrap">',
           '      <div class="section__head reveal">',
           '        <h2 id="gal-title"><span lang="hu">Galéria</span><span lang="en">Gallery</span></h2>',
           '        <p><span lang="hu">Egy kis ízelítő a házból és a kertből.</span><span lang="en">A first look at the house and the garden.</span></p>',
           '      </div>',
           '      <div class="gal-group reveal">',
           f'        <ul class="gal gal--{len(TEASER)} gal--teaser{" gal--p" if GALLERY_PORTRAIT else ""}">']
    SOLO = solo_allo(TEASER, True)
    for i, n in enumerate(TEASER):
        size = "big" if i == 0 else "sm"
        sizes = "(max-width: 960px) 100vw, 50vw" if size != "sm" else "(max-width: 960px) 50vw, 25vw"
        out.append(f'          <li class="g-{size}{" g-allo" if GALLERY_PORTRAIT and allo(n) else ""}{" g-solo" if GALLERY_PORTRAIT and i in SOLO else ""}">' + link(n, img(n, sizes, portrait=GALLERY_PORTRAIT), "ph") + '</li>')
    out += ['        </ul>',
            '      </div>',
            f'      <p class="more-link reveal"><a class="btn btn--secondary" href="galeria.html"><span lang="hu">Az összes fotó ({N})</span><span lang="en">All photos ({N})</span></a></p>',
            '    </div>', '  </section>', '  <!-- GALERIA:END -->']
    return "\n".join(out)


LIGHTBOX = '''<!-- NAGYITO:START -->
<dialog class="lb" id="lightbox" aria-label="Fotó nagyítva" data-en-aria="Enlarged photo">
  <figure class="lb__fig">
    <figcaption class="lb__cap"><span class="lb__text"></span> <span class="lb__num"></span></figcaption>
  </figure>
  <button type="button" class="lb__btn lb__close" aria-label="Bezárás" data-en-aria="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <button type="button" class="lb__btn lb__prev" aria-label="Előző fotó" data-en-aria="Previous photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
  <button type="button" class="lb__btn lb__next" aria-label="Következő fotó" data-en-aria="Next photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
</dialog>
<!-- NAGYITO:END -->'''


def main():
    p = ROOT / "tools" / "src" / "index.html"  # kétnyelvű forrás; a nyilvános oldalakat tools/build_lang.py készíti
    s = p.read_text(encoding="utf-8")
    # apartman-képek: a split__media tartalma az apartman <article>-jében
    for apt, aid in (("Telihold", "apt-telihold"), ("Félhold", "apt-felhold"), ("Holdfény", "apt-holdfeny")):
        art = s.index(f'aria-labelledby="{aid}"')
        a = s.index('<div class="split__media">', art) + len('<div class="split__media">')
        b = s.index('<div class="split__body">', a)
        b = s.rindex('</div>', a, b)
        s = s[:a] + "\n            " + apt_media(apt) + "\n          " + s[b:]
    # galéria: válogatás a kezdőlapra, a teljes anyag külön forrásba (galeria.html: tools/build_pages.py)
    s = re.sub(r"<!-- GALERIA:START -->.*?<!-- GALERIA:END -->", lambda m: teaser(), s, flags=re.S)
    (ROOT / "tools" / "src" / "_galeria-tartalom.html").write_text(
        "<!-- generálja: tools/build_gallery.py, kézzel ne szerkeszd -->\n" + gallery() + "\n", encoding="utf-8")
    # nagyító
    if "<!-- NAGYITO:START -->" in s:
        s = re.sub(r"<!-- NAGYITO:START -->.*?<!-- NAGYITO:END -->", lambda m: LIGHTBOX, s, flags=re.S)
    else:
        s = s.replace('<script src="assets/site.js" defer></script>', LIGHTBOX + '\n\n<script src="assets/site.js" defer></script>', 1)
    p.write_text(s, encoding="utf-8")
    print("ok, data-lb:", s.count("data-lb="))


if __name__ == "__main__":
    main()
