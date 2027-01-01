"""Külön oldal egy apartmannak (telihold.html). A tools/build_pages.py hívja, önállóan nem kell futtatni.

Csak a főoldalon, a GYIK-ban és a CRM-ben már szereplő adatokból épül. Az ártáblát a build a kezdőlap
price-fallback adatából tölti ki, élőben a site.js a CRM áraival frissíti (table[data-apt-prices]).
"""
import json
import re

from build_gallery import P, GROUPS, img, link

APTS = {
    "telihold": {
        "name": "Telihold", "m2": 40, "cap": "2–4", "guests": [2, 3, 4],
        "lead": ("Önálló kisház privát bejárattal és saját, fedett terasszal, a porta csendes sarkában.",
                 "A standalone cottage with a private entrance and its own covered terrace, in the quiet corner of the estate."),
        "ideal": ("pároknak, legfeljebb 4 fős családoknak", "couples or families of up to four"),
        "sleep": ("160&nbsp;cm széles franciaágy és kihúzható ülőgarnitúra", "double bed (160&nbsp;cm wide) and a pull-out sofa"),
        "tv": ("ingyenes wifi, TV a nappaliban", "free Wi-Fi, TV in the living room"),
        "extra": [("roof", ("Terasz", "Terrace"), ("saját, fedett, kerti bútorokkal", "private and covered, with garden furniture"))],
    },
    "felhold": {
        "name": "Félhold", "m2": 38, "cap": "2–4", "guests": [2, 3, 4],
        "lead": ("Önálló apartman a főépületben, saját teraszrésszel.",
                 "A self-contained apartment in the main house with its own terrace area."),
        "ideal": ("pároknak, legfeljebb 4 fős családoknak", "couples or families of up to four"),
        "sleep": ("160&nbsp;cm széles franciaágy és 2&nbsp;különálló heverő", "double bed (160&nbsp;cm wide) and two separate single beds"),
        "tv": ("ingyenes wifi, TV", "free Wi-Fi, TV"),
        "extra": [("roof", ("Terasz", "Terrace"), ("saját teraszrész", "own terrace area"))],
    },
    # alapterület és a Holdfény ágybeosztása: Szállás.hu-adatlap, 2027-01-01; franciaágyak szélessége: tulajdonos
    "holdfeny": {
        "name": "Holdfény", "m2": 52, "cap": "2–6", "guests": [2, 3, 4, 5, 6],
        "lead": ("Két külön hálószoba és tágas, otthonos nappali, legfeljebb 6 főnek.",
                 "Two separate bedrooms and a spacious, homely living room, for up to 6 guests."),
        "ideal": ("családoknak, nagyobb baráti társaságoknak", "families and larger groups of friends"),
        "sleep": ("szobánként két összetolható ágy, a&nbsp;nappaliban kihúzható ülőgarnitúra és még egy ágy", "two beds in each bedroom (can be pushed together), plus a pull-out sofa and another bed in the living room"),
        "tv": ("ingyenes wifi, TV", "free Wi-Fi, TV"),
        "extra": [("wash", ("Mosógép", "Washing machine"), ("az apartmanban, a vendégek használhatják", "in the apartment, for guests to use"))],
    },
}
OTHERS = {
    "Telihold": ("telihold.html", "telihold-terasz", "2–4", ("Önálló kisház, privát terasszal.", "A standalone cottage, with private terrace.")),
    "Félhold": ("felhold.html", "felhold-nappali", "2–4", ("Önálló apartman a főépületben.", "A self-contained apartment in the main house.")),
    "Holdfény": ("holdfeny.html", "holdfeny-nappali", "2–6", ("Két hálószoba, tágas nappali.", "Two bedrooms, a spacious living room.")),
}
MONTHS = {4: ("április", "April"), 5: ("május", "May"), 6: ("június", "June"), 7: ("július", "July"),
          8: ("augusztus", "August"), 9: ("szeptember", "September"), 10: ("október", "October")}


def bi(hu, en):
    return f'<span lang="hu">{hu}</span><span lang="en">{en}</span>'


def fact(icon, dt, dd):
    return (f'            <div><dt class="dt-ic"><svg class="ic" aria-hidden="true"><use href="#i-{icon}"/></svg>{bi(*dt)}</dt>'
            f'<dd>{bi(*dd)}</dd></div>')


SHORT = {4: ("ápr.", "Apr"), 5: ("máj.", "May"), 6: ("jún.", "Jun"), 7: ("júl.", "Jul"), 8: ("aug.", "Aug"), 9: ("szept.", "Sep"), 10: ("okt.", "Oct")}


def price_table(index, apt, guests):
    """Sorok = szezonok, oszlopok = létszám; 3-nál több létszámnál fordítva, hogy telefonon is elférjen."""
    data = json.loads(re.search(r'id="price-fallback">(.*?)</script>', index, flags=re.S).group(1))
    occ = data["rules"]["occ"]["privat"][apt]
    by_month = {}
    for r in data["rates"]:
        if r["apartment"] == apt and r["channel"] == "privat":
            for m in range(int(r["from"][5:7]), int(r["to"][5:7]) + 1):
                base = int(r["price"])
                by_month[m] = [base] + occ[str(base)]
    groups = []
    for m in sorted(by_month):
        if groups and by_month[groups[-1][0]] == by_month[m]:
            groups[-1].append(m)
        else:
            groups.append([m])

    def season(g, names):
        a, b = names[g[0]], names[g[-1]]
        return (a[0].capitalize(), a[1]) if len(g) == 1 else (f"{a[0].capitalize()}–{b[0]}", f"{a[1]}–{b[1]}")

    def cell(g, i):
        v = f"{by_month[g[0]][i]:,}"
        return f'<td role="cell" data-m="{",".join(map(str, g))}" data-g="{guests[i]}">{bi(v.replace(",", "&nbsp;"), v)}</td>'

    def head(x):
        return f'<th scope="col" role="columnheader">{x}</th>'

    def row(label, cells):
        return f'              <tr role="row"><th scope="row" role="rowheader">{label}</th>{cells}</tr>'

    ppl = [bi(f"{n}&nbsp;fő", f"{n}&nbsp;guests") for n in guests]
    if len(guests) <= 3:
        heads, corner = "".join(map(head, ppl)), ("Szezon", "Season")
        rows = [row(bi(*season(g, MONTHS)), "".join(cell(g, i) for i in range(len(guests)))) for g in groups]
    else:
        heads, corner = "".join(head(bi(*season(g, SHORT))) for g in groups), ("Létszám", "Guests")
        rows = [row(ppl[i], "".join(cell(g, i) for g in groups)) for i in range(len(guests))]
    return (f'''          <table class="ptable" role="table" data-apt-prices="{apt}">
            <caption class="ptable__cap">{bi("Ft / éj, a teljes apartmanra", "HUF / night, for the whole apartment")}</caption>
            <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="sr-only">{bi(*corner)}</span></th>{heads}</tr></thead>
            <tbody role="rowgroup">
''' + "\n".join(rows) + "\n            </tbody>\n          </table>")


def apartment_page(slug, index, naptar):
    A = APTS[slug]
    name = A["name"]
    photos = next(g[2] for g in GROUPS if g[0] == name)
    gal = []
    for i, n in enumerate(photos):
        big = i == 0 and len(photos) not in (3, 4)   # mint a galériában
        sizes = "(max-width: 960px) 100vw, 50vw" if big or len(photos) in (3, 4) else "(max-width: 960px) 50vw, 25vw"
        gal.append(f'          <li class="g-{"big" if big else "sm"}">{link(n, img(n, sizes, lazy=i > 0))}</li>')
    # a naptár ugyanaz, mint a naptar.html-en, egy apartmanra szűkítve
    panel = naptar[naptar.index('<div class="avail__panel'):naptar.rindex("</div>\n  </section>")].rstrip()
    panel = panel.replace("data-avail>", f'data-avail data-avail-only="{name}">', 1)
    quote = f"index.html?apt={name}#kalkulator"
    others = []
    for o, (href, photo, cap, tag) in OTHERS.items():
        if o == name:
            continue
        others.append(f'''        <li><a class="apt-next__a" href="{href}">
          <span class="ph ph--32">{re.sub(r' alt="[^"]*" data-en-alt="[^"]*"', ' alt=""', img(photo, "(max-width: 600px) 100vw, 50vw"))}</span>
          <span class="apt-next__h">{o} <span class="apt-next__c">{bi(f"{cap} fő", f"{cap} guests")}</span></span>
          <span class="apt-next__t">{bi(*tag)}</span></a></li>''')
    NL = "\n"
    return f'''  <section class="section page-top" aria-labelledby="apt-h">
    <div class="wrap">
      <div class="section__head apt-page__head reveal">
        <div class="apt-head"><h1 id="apt-h">{name}</h1><span class="apt-cap"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>{bi(f"{A['cap']} fő", f"{A['cap']} guests")}</span></div>
        <p>{bi(*A["lead"])}</p>
        <div class="btns"><a class="btn btn--primary btn--solid" href="{quote}">{bi("Ajánlatkérés erre az apartmanra", "Request a quote for this apartment")}</a><a class="btn btn--secondary" href="#szabad">{bi("Árak és szabad időpontok", "Prices and availability")}</a></div>
      </div>
      <div class="gal-group reveal">
        <ul class="gal gal--apt gal--{len(photos)}">
{NL.join(gal)}
        </ul>
      </div>
    </div>
  </section>

  <section class="section section--surface" aria-labelledby="apt-in">
    <div class="wrap">
      <div class="apt-cols">
        <div class="reveal">
          <h2 id="apt-in">{bi("Az apartmanban", "In the apartment")}</h2>
          <dl class="facts">
{fact("users", ("Ideális", "Ideal for"), A["ideal"])}
{fact("home", ("Alapterület", "Size"), (f"{A['m2']}&nbsp;m²", f"{A['m2']}&nbsp;m²"))}
{fact("bed", ("Alvás", "Sleeping"), A["sleep"])}
{fact("pot", ("Konyha", "Kitchen"), ("mikrohullámú sütő, főzőlap, kávéfőző, vízforraló, kenyérpirító, edények, evőeszközök és poharak", "microwave, hob, coffee maker, kettle, toaster, pots, cutlery and glassware"))}
{fact("shower", ("Fürdőszoba", "Bathroom"), ("zuhanyzó, törölközők, hajszárító, alapvető tisztálkodószerek", "shower, towels, hairdryer, basic toiletries"))}
{fact("snow", ("Klíma", "AC"), ("hűtő-fűtő", "cooling and heating"))}
{fact("wifi", ("Wifi, TV", "Wi-Fi, TV"), A["tv"])}
{NL.join(fact(*e) for e in A["extra"])}
          </dl>
        </div>
        <div class="reveal">
          <h2>{bi("A közös udvarban", "In the shared yard")}</h2>
          <dl class="facts">
{fact("tree", ("Kert", "Garden"), ("gondozott pázsit, napozóágyak, kerti zuhany", "tended lawn, sun loungers, garden shower"))}
{fact("roof", ("Terasz", "Terrace"), ("fedett terasz, közös társalgó", "covered terrace, shared lounge"))}
{fact("flame", ("Főzés kint", "Cooking out"), ("grill és bogrács, tűzifával, faszénnel, gyújtóssal", "grill and cauldron, with firewood, charcoal and kindling"))}
{fact("parking", ("Parkolás", "Parking"), ("ingyenes, kamerával figyelt", "free, camera-monitored"))}
          </dl>
        </div>
      </div>
    </div>
  </section>

  <section class="section avail" id="szabad" aria-labelledby="apt-price">
    <div class="wrap">
      <div class="apt-cols apt-cols--cal">
        <div class="reveal">
          <h2 id="apt-price">{bi("Árak", "Prices")}</h2>
{price_table(index, name, A["guests"])}
          <dl class="facts">
{fact("cal", ("Legalább", "Minimum"), ("2 éjszaka", "2 nights"))}
{fact("star", ("Korai foglalás", "Early booking"), ("legalább 60&nbsp;nappal előre foglalva 5% kedvezmény", "5% off when you book at least 60&nbsp;days ahead"))}
{fact("users", ("Gyermekek", "Children"), ("2&nbsp;éves korig ingyen, 3&nbsp;és&nbsp;5&nbsp;év között a&nbsp;további felnőtt felárának fele", "free up to age&nbsp;2; ages 3&nbsp;to&nbsp;5 pay half the&nbsp;extra-adult supplement"))}
{fact("key", ("Érkezés", "Arrival"), ("15:00-tól, távozás 10:00-ig", "from 15:00, departure by 10:00"))}
{fact("card", ("Az áron felül", "Not included"), ("idegenforgalmi adó 500&nbsp;Ft/fő/éj 18&nbsp;év felett, kisállat 3&nbsp;000&nbsp;Ft/éj, előzetes egyeztetéssel", "tourist tax HUF&nbsp;500 per person per night over&nbsp;18; pets HUF&nbsp;3,000 per night, by prior arrangement"))}
          </dl>
          <p class="page-cta"><a class="btn btn--primary" href="{quote}">{bi("Pontos ár és ajánlatkérés", "Exact price and quote")}</a></p>
        </div>
        <div>
          <h2>{bi("Szabad időpontok", "Availability")}</h2>
          {panel}
        </div>
      </div>
    </div>
  </section>

  <section class="section section--surface" aria-labelledby="apt-next">
    <div class="wrap">
      <h2 id="apt-next">{bi("A másik két apartman", "The other two apartments")}</h2>
      <ul class="apt-next reveal">
{NL.join(others)}
      </ul>
    </div>
  </section>
'''
