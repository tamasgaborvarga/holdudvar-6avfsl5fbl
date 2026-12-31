# -*- coding: utf-8 -*-
"""A Környék oldal csónaktúra-, horgászat- és esős nap része. A tools/build_kornyek.py importálja, külön futtatni nem kell.

Források (2026-12-31-én ellenőrizve), SZEZON ELŐTT ÚJRA MEG KELL NÉZNI:
  Albatrosz: albatroszkikoto.hu/szolgaltatasok és /oko-es-viziturak (bérlés, igazolvány, mellény, csónakméretek, telefon);
             albatroszcsonaktura.hu (a kikötő túraszervezője, 1-3 órás túrák, kutyabarát, telefon)
             A két oldal túraárai eltérnek és nincs rajtuk évszám, ezért ár nem szerepel.
  horgászat: sporthorgasz.eu/jegyvaltas (MOHOSZ Tisza-tavi Kirendeltség: okmányok, 2026-os területi jegyárak)
  turista állami jegy: vasivizeken.hu (90 nap, évente egyszer, egybotos, online tudáspróba), rdhsz.hu
  Ökocentrum: tiszataviokocentrum.hu (Alap csomag, 2026)
  Kiss Pál Múzeum, Fazekas Tájház: kisspalmuzeum.hu/kapcsolat. A Tariczky régészeti kiállítás felújítás miatt
  zárva volt ("nyitás 2026 tavaszán", megerősítés nincs), ezért itt nem szerepel.
"""
from build_strand import bi, block, dist, km, de  # közös német szótár

ALB = "Albatrosz kikötő – csónaktúra, kajak, kenu"


def tel(n, show):
    return f'<a class="inline-link nowrap" href="tel:{n}">{show}</a>'


def web(url, show):
    return f'<a class="inline-link nowrap" href="{url}" target="_blank" rel="noopener">{show}</a>'


T1, T2 = tel("+36307409204", "+36 30 740 9204"), tel("+36302345108", "+36 30 234 5108")
W1, W2 = web("https://albatroszcsonaktura.hu/", "albatroszcsonaktura.hu"), web("https://albatroszkikoto.hu/", "albatroszkikoto.hu")
W4 = web("https://horgaszjegy.hu/", "horgaszjegy.hu")
W3 = web("https://sporthorgasz.eu/jegyvaltas/", "sporthorgasz.eu")

boat = block("csonaktura", bi("Csónaktúra, kajak, kenu", "Boat tours, kayaks and canoes", "Bootstouren, Kajak und Kanu"),
    bi("Az Albatrosz kikötőből vezetett csónaktúrák indulnak a&nbsp;Tisza-tóra, és saját túrához is bérelhető kajak, kenu vagy csónak.",
       "Guided boat tours of Lake Tisza leave from the&nbsp;Albatrosz marina, and you can also hire a&nbsp;kayak, canoe or boat to explore on your own.",
       "Vom Albatrosz-Hafen starten geführte Bootstouren auf dem Theiß-See. Für eigene Touren kann man dort Kajaks, Kanus und Boote mieten."),
    [dist(ALB),
     (bi("Vezetett túra", "Guided tours", "Geführte Touren"),
      bi("1–3 órás, legfeljebb 5&nbsp;fős csónakkal, nagyobb csapatnak egyeztetéssel; kutyával is", "1–3 hours, in boats for up to 5&nbsp;people, larger groups by arrangement; dogs welcome", "1–3 Stunden, Boote für bis zu 5&nbsp;Personen, größere Gruppen nach Absprache; auch mit Hund")),
     (bi("Bérlés", "Rental", "Verleih"),
      bi("<span class=\"nowrap\">1–2 személyes</span> kajak, <span class=\"nowrap\">3–4 személyes</span> kenu, evezős csónak; motorcsónak vezetői engedély nélkül", "kayaks for <span class=\"nowrap\">1–2,</span> canoes for <span class=\"nowrap\">3–4,</span> rowing boats; motorboats without a&nbsp;licence", "Kajaks für <span class=\"nowrap\">1–2,</span> Kanus für <span class=\"nowrap\">3–4 Personen</span>, Ruderboote; Motorboote ohne Führerschein")),
     (bi("Tudnivaló", "Good to know", "Gut zu wissen"),
      bi("bérléshez fényképes igazolvány kell, mentőmellényt adnak, 14&nbsp;év alatt kötelező", "photo ID is needed to hire; life jackets are provided and compulsory under&nbsp;14", "Zum Mieten ist ein Lichtbildausweis nötig; Schwimmwesten werden gestellt und sind unter 14 Jahren Pflicht")),
     (bi("Túrafoglalás", "Tour booking", "Tourbuchung"), bi(f"{T1}, {W1}", f"{T1}, {W1}", f"{T1}, {W1}")),
     (bi("Kikötő, bérlés", "Marina, rental", "Hafen, Verleih"), bi(f"{T2}, {W2}", f"{T2}, {W2}", f"{T2}, {W2}"))])

fish = block("horgaszat", bi("Horgászat", "Fishing", "Angeln"),
    bi("A Tisza-tavon érvényes okmányokkal és területi jeggyel lehet horgászni. A&nbsp;jegy interneten is megvehető.",
       "You need valid documents and an area permit to fish on Lake Tisza. The&nbsp;permit can also be bought online.",
       "Zum Angeln am Theiß-See braucht man gültige Papiere und eine Gebietskarte. Die Karte gibt es auch online."),
    [(bi("Horgászoknak", "Licensed anglers", "Mit Angelschein"),
      bi("állami horgászjegy fogási naplóval, egyesületi tagság, magyar horgászkártya, területi jegy, személyazonosító okmány", "Hungarian state fishing licence with catch log, club membership, Hungarian angler’s card, area permit, proof of identity", "ungarischer staatlicher Angelschein mit Fangbuch, Vereinsmitgliedschaft, ungarische Anglerkarte, Gebietskarte, Ausweis")),
     (bi("Horgászvizsga nélkül", "Without an angling exam", "Ohne Angelprüfung"),
      bi("turista állami horgászjegy (90&nbsp;napos, évente egyszer, egy bottal; online regisztráció és tudáspróba után) és turista területi jegy", "tourist state licence (90&nbsp;days, once a&nbsp;year, one rod; after online registration and a&nbsp;short test) plus a&nbsp;tourist area permit", "staatlicher Touristen-Angelschein (90&nbsp;Tage, einmal im Jahr, eine Rute; nach Online-Registrierung und kurzem Test) und Touristen-Gebietskarte")),
     (bi("24 órás területi jegy, 2026", "24-hour area permit, 2026", "24-Stunden-Gebietskarte 2026"),
      bi("felnőtt 6&nbsp;000&nbsp;Ft, turista 9&nbsp;000&nbsp;Ft", "adult HUF&nbsp;6,000, tourist HUF&nbsp;9,000", "Erwachsene 6.000&nbsp;HUF, Touristen 9.000&nbsp;HUF")),
     (bi("Szabályok, jegyváltás", "Rules and permits", "Regeln und Karten"), bi(f"{W3}, {W4}", f"{W3}, {W4}", f"{W3}, {W4}"))])


def far(n):
    hu, en = km(n)
    return hu, en


eco, mus, folk = (far(n) for n in ("Tisza-tavi Ökocentrum", "Kiss Pál Múzeum", "Nyúzó Gáspár Fazekas Tájház"))
T3 = tel("+3659352106", "+36 59 352 106")
rain = block("esos-nap", bi("Esős napra, gyerekkel is", "For a rainy day, also with children", "Für Regentage, auch mit Kindern"),
    bi("Fedett helyek a környéken. A&nbsp;nyitvatartást indulás előtt érdemes megnézni.",
       "Indoor places nearby. Please check the&nbsp;opening hours before you go.",
       "Ziele mit Dach in der Umgebung. Bitte prüfen Sie vorab die Öffnungszeiten."),
    [(bi("Tisza-tavi Ökocentrum", "Lake Tisza Ecocentre", "Ökozentrum Theiß-See"),
      bi(f"Poroszló, {eco[0]}&nbsp;km; akvárium, kilátótorony, játszószoba", f"Poroszló, {eco[1]}&nbsp;km; aquarium, lookout tower, playroom", f"Poroszló, {eco[0]}&nbsp;km; Aquarium, Aussichtsturm, Spielzimmer")),
     (bi("Kiss Pál Múzeum", "Kiss Pál Museum", "Kiss-Pál-Museum"),
      bi(f"{mus[0]}&nbsp;km; kedd–péntek 10–16, nyáron szombaton is; {T3}", f"{mus[1]}&nbsp;km; Tue–Fri 10–16, in summer also Sat; {T3}", f"{mus[0]}&nbsp;km; Di–Fr 10–16 Uhr, im Sommer auch Sa; {T3}")),
     (bi("Fazekas Tájház", "Pottery house", "Töpferhaus"),
      bi(f"{folk[0]}&nbsp;km; május–szeptember, csak telefonos bejelentkezéssel: {T3}", f"{folk[1]}&nbsp;km; May–September, only by phone appointment: {T3}", f"{folk[0]}&nbsp;km; Mai–September, nur nach telefonischer Anmeldung: {T3}"))])

html = f'''      <div class="seasons strand reveal" id="programok">
{boat}
        <div class="strand__side">
{fish}
{rain}
        </div>
        <p class="near__note strand__note">{bi("Az adatokat 2026. december 31-én ellenőriztük, 2027-ben változhatnak. Források: albatroszkikoto.hu, albatroszcsonaktura.hu, sporthorgasz.eu, vasivizeken.hu, tiszataviokocentrum.hu, <span class=\"nowrap\">kisspalmuzeum.hu</span>.",
               "Checked on 31 December 2026; details may change in 2027. Sources: albatroszkikoto.hu, albatroszcsonaktura.hu, sporthorgasz.eu, vasivizeken.hu, tiszataviokocentrum.hu, <span class=\"nowrap\">kisspalmuzeum.hu</span>.",
               "Stand: 31. Dezember 2026, Änderungen 2027 möglich. Quellen: albatroszkikoto.hu, albatroszcsonaktura.hu, sporthorgasz.eu, vasivizeken.hu, tiszataviokocentrum.hu, <span class=\"nowrap\">kisspalmuzeum.hu</span>.")}</p>
      </div>'''
