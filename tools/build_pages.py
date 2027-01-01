"""Külön aloldalak: galeria.html és gyik.html (kétnyelvű forrás a tools/src-be),
valamint a kezdőlapi GYIK-válogatás.

- Galéria: a tartalmat a tools/build_gallery.py írja a tools/src/_galeria-tartalom.html-be.
- GYIK: a teljes kérdéslista forrása tools/src/_gyik-kerdesek.html (ezt szerkeszd!);
  a <details data-kiemelt> kérdések a kezdőlapra is kikerülnek, alattuk link a gyik.html-re.
- A fejlécet, láblécet és a <head>-et a kezdőlap forrásából veszi, mint a tools/build_legal.py.

Futtatás (a sorrend számít):
  py tools/build_gallery.py && py tools/build_pages.py && py tools/build_legal.py && py tools/build_lang.py
"""
import re
from pathlib import Path

from build_apartman import APTS, apartment_page

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src"


def shell(index, page, title_hu, title_en, keep_lightbox):
    head = index[:index.index('<script type="application/ld+json">')]
    head = re.sub(r'<link rel="preload"[^>]*>\n', "", head)
    head = head.replace("Holdudvar Vendégház — Tiszafüred, Tisza-tó</title>", f"{title_hu}</title>", 1)
    head = re.sub(r'<meta name="title-hu" content="[^"]*">', f'<meta name="title-hu" content="{title_hu}">', head)
    head = re.sub(r'<meta name="title-en" content="[^"]*">', f'<meta name="title-en" content="{title_en}">', head)
    header = index[index.index('<a class="skip"'):index.index("<main")]
    header = header.replace('href="#top" aria-label', 'href="index.html" aria-label')
    header = header.replace('id="nav-szabad" hidden', 'id="nav-szabad"')  # aloldalon a menüpont mindig látszik (az indexre visz)
    header = re.sub(r'href="#([a-z-]+)"', r'href="index.html#\1"', header)
    # a menüben az aktuális oldal jelölése
    header = header.replace(f'<li><a href="{page}.html">', f'<li><a href="{page}.html" aria-current="page">', 1)
    footer = index[index.index("<footer"):]
    footer = footer.replace('<a class="logo" href="#top">', '<a class="logo" href="index.html">')
    footer = re.sub(r'href="#top"', 'href="#top"', footer)
    if not keep_lightbox:
        footer = re.sub(r"<!-- NAGYITO:START -->.*?<!-- NAGYITO:END -->\s*", "", footer, flags=re.S)
    return head, header, footer


def faq_page(groups):
    return f'''  <section class="section section--surface page-top" id="gyik" aria-labelledby="faq-title">
    <div class="wrap grid faq">
      <div class="faq__head reveal">
        <h1 id="faq-title"><span lang="hu">Gyakori kérdések</span><span lang="en">Frequently asked questions</span></h1>
        <p>
          <span lang="hu">Nem találja a választ? Írjon vagy hívjon, szívesen segítünk.</span>
          <span lang="en">Didn't find your answer? Write or call us, we're happy to help.</span>
        </p>
      </div>
      <div class="faq__list reveal">
{groups}
      </div>
    </div>
  </section>'''


def main():
    ip = SRC / "index.html"
    index = ip.read_text(encoding="utf-8")
    qs = (SRC / "_gyik-kerdesek.html").read_text(encoding="utf-8")
    qs = re.sub(r"^<!--.*?-->\s*", "", qs, count=1, flags=re.S)
    total = qs.count("<details")

    # kezdőlap: a kiemelt kérdések + link az összeshez
    picked = re.findall(r"<details data-kiemelt[^>]*>.*?</details>", qs, flags=re.S)
    picked = [p.replace("<details data-kiemelt", "<details", 1) for p in picked]
    teaser = ("<!-- GYIK-KIEMELT:START -->\n        <div class=\"faq__group\">\n          "
              + "\n          ".join(picked)
              + "\n        </div>\n"
              + f'        <p class="more-link"><a class="btn btn--secondary" href="gyik.html"><span lang="hu">Az összes kérdés ({total})</span><span lang="en">All questions ({total})</span></a></p>\n'
              + "<!-- GYIK-KIEMELT:END -->")
    index = re.sub(r"<!-- GYIK-KIEMELT:START -->.*?<!-- GYIK-KIEMELT:END -->", lambda m: teaser, index, flags=re.S)
    ip.write_text(index, encoding="utf-8")

    pages = {
        "galeria": ("Galéria — Holdudvar Vendégház", "Gallery — Holdudvar Guesthouse", True,
                    (SRC / "_galeria-tartalom.html").read_text(encoding="utf-8").split("\n", 1)[1]),
        "gyik": ("Gyakori kérdések — Holdudvar Vendégház", "FAQ — Holdudvar Guesthouse", False,
                 faq_page(re.sub(r"<(/?)h3>", lambda m: "<" + m.group(1) + "h2>", qs.replace("<details data-kiemelt", "<details")).rstrip())),
    }
    pages["kornyek"] = ("Környék — Holdudvar Vendégház", "The area — Holdudvar Guesthouse", False,
                        (SRC / "_kornyek-tartalom.html").read_text(encoding="utf-8").split("\n", 1)[1])
    pages["naptar"] = ("Szabad időpontok — Holdudvar Vendégház", "Availability — Holdudvar Guesthouse", False,
                       (ROOT / "tools" / "_naptar_body.html").read_text(encoding="utf-8"))
    for slug, a in APTS.items():
        pages[slug] = (f"{a['name']} apartman — Holdudvar Vendégház", f"{a['name']} apartment — Holdudvar Guesthouse", True,
                       apartment_page(slug, index, pages["naptar"][3]))
    for slug, (thu, ten, lb, body) in pages.items():
        head, header, footer = shell(index, slug, thu, ten, lb)
        page = (head + '</head>\n<body id="top">\n' + header
                + '<main id="main">\n' + body.rstrip() + "\n</main>\n\n" + footer)
        (SRC / f"{slug}.html").write_text(page, encoding="utf-8")
        print(f"{slug}.html  {len(page)} B  data-lb: {page.count('data-lb=')}  details: {page.count('<details')}")
    print(f"kezdőlap: {len(picked)} kiemelt kérdés / {total}")


if __name__ == "__main__":
    main()
