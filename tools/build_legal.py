"""Impresszum + adatkezelési tájékoztató: a v2 szövegét átveszi az új keretbe.

A v2 inline stílusait, osztályait és a szövegen belüli félkövért eltávolítja; a
data-lang-hu/en spanokat lang="hu"/"en"-re cseréli. Az üzemeltető nevét a régi
egyoldalas változat impresszumából (Bertalan-Varga Réka E.V.) tölti ki; a többi
[KITÖLTENDŐ] mező marad.   Futtatás:  py tools/build_legal.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V2 = ROOT / "tools" / "forras"  # a v2 jogi oldalai, átmásolva
SRC = ROOT / "tools" / "src"  # kétnyelvű forrás; a nyilvános oldalakat tools/build_lang.py készíti
INDEX = (SRC / "index.html").read_text(encoding="utf-8")

head_end = INDEX.index("<script type=\"application/ld+json\">")
HEAD = INDEX[:head_end]
HEAD = re.sub(r'<link rel="preload"[^>]*>\n', "", HEAD)
header = INDEX[INDEX.index('<a class="skip"'):INDEX.index("<main")]
header = header.replace('href="#top" aria-label', 'href="index.html" aria-label')
header = header.replace('id="nav-szabad" hidden', 'id="nav-szabad"')  # aloldalon a menüpont mindig látszik
for frag in ("apartmanok", "arak", "szabad", "a-haz", "galeria", "gyik", "kapcsolat"):
    header = header.replace(f'href="#{frag}"', f'href="index.html#{frag}"')
footer = INDEX[INDEX.index('<footer'):]
footer = footer.replace('<a class="logo" href="#top">', '<a class="logo" href="index.html">')
footer = re.sub(r"<!-- NAGYITO:START -->.*?<!-- NAGYITO:END -->\s*", "", footer, flags=re.S)

PAGES = {
    "impresszum": ("Impresszum", "Imprint", "Impresszum — Holdudvar Vendégház", "Imprint — Holdudvar Guesthouse"),
    "adatkezeles": ("Adatkezelési tájékoztató", "Privacy notice", "Adatkezelési tájékoztató — Holdudvar Vendégház", "Privacy notice — Holdudvar Guesthouse"),
}


def clean(html):
    html = re.sub(r'<span data-lang-hu>', '<span lang="hu">', html)
    html = re.sub(r'<span data-lang-en>', '<span lang="en">', html)
    html = re.sub(r'\s(style|class)="[^"]*"', "", html)
    html = re.sub(r"</?(strong|b|em|i)>", "", html)
    html = re.sub(r"<div>\s*<div>", "<div>", html)
    html = html.replace("[KITÖLTENDŐ – üzemeltető teljes neve]", "Bertalan-Varga Réka E.V.")
    html = re.sub(r"\[KITÖLTENDŐ[^\]]*\]", lambda m: m.group(0) + "<!-- HIÁNYZIK -->", html)
    html = re.sub(r'<a href="(\w+)\.html">', r'<a href="\1.html">', html)
    return html


for slug, (hu, en, thu, ten) in PAGES.items():
    src = (V2 / f"{slug}.forras.txt").read_text(encoding="utf-8")
    main = src[src.index("<main"):src.index("</main>")]
    h1 = main.index("</h1>") + len("</h1>")
    body = main[h1:]
    body = body[: body.rindex("</div>")]  # a v2 keret-div lezárása
    body = clean(body)
    head = HEAD.replace("Holdudvar Vendégház — Tiszafüred, Tisza-tó</title>", f"{thu}</title>", 1)
    head = re.sub(r'<meta name="title-hu" content="[^"]*">', f'<meta name="title-hu" content="{thu}">', head)
    head = re.sub(r'<meta name="title-en" content="[^"]*">', f'<meta name="title-en" content="{ten}">', head)
    page = (
        head
        + '</head>\n<body id="top">\n'
        + header
        + '<main id="main">\n<div class="legal"><div class="wrap">\n'
        + f'<h1><span lang="hu">{hu}</span><span lang="en">{en}</span></h1>\n'
        + '<div class="legal__body">\n' + body.strip() + "\n</div>\n</div></div>\n</main>\n\n"
        + footer
    )
    (SRC / f"{slug}.html").write_text(page, encoding="utf-8")
    print(slug, len(page), "KITÖLTENDŐ:", page.count("KITÖLTENDŐ"))
