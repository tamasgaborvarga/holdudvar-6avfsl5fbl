# -*- coding: utf-8 -*-
"""A Környék oldal strand-része (szabadstrand, termálfürdő, kutyás strand). A tools/build_kornyek.py importálja,
külön futtatni nem kell. html = a blokk, de = angol -> német szövegpárok.

Források (2026-12-26-án ellenőrizve), SZEZON ELŐTT ÚJRA MEG KELL NÉZNI:
  szabadstrand: strand.hu/strand/tiszafuredi-szabadvizi-strand-458 (szezon, nyitvatartás, belépő, szolgáltatások);
                infostart.hu 2026-06-07 (június 12-i nyitás, bérlés, pályák, kutyastrand ingyenes)
  termálfürdő:  thermal-camping.hu, az üzemeltető oldala (ZÁRVA, tervezett nyitás 2027. március; telefonszám)
A vízmélységről a források ellentmondanak, ezért nem szerepel. Távolságok: tools/kornyek.json.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLACES = {i["name"]: i for g in json.loads((ROOT / "tools" / "kornyek.json").read_text(encoding="utf-8"))["groups"] for i in g["items"]}
de = {}


def bi(hu, en, de_):
    de[en] = de_
    return f'<span lang="hu">{hu}</span><span lang="en">{en}</span>'


def km(name):
    v = f'{PLACES[name]["m"] / 1000:.1f}'
    return v.replace(".", ","), v


def facts(rows):
    return '<dl class="facts">' + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in rows) + "</dl>"


def dist(name):
    hu, en = km(name)
    return (bi("Távolság", "Distance", "Entfernung"),
            bi(f"{hu}&nbsp;km a&nbsp;háztól, {PLACES[name]['addr']}", f"{en}&nbsp;km from the&nbsp;house, {PLACES[name]['addr']}", f"{hu}&nbsp;km vom Haus, {PLACES[name]['addr']}"))


def block(id_, h, p, rows):
    return f'''        <div class="strand__b" id="{id_}">
          <h2>{h}</h2>
        <p class="seasons__lead">{p}</p>
        {facts(rows)}
        </div>'''


beach = block("szabadstrand", bi("Tiszafüredi Szabadvízi Strand", "Tiszafüred lake beach", "Seestrand Tiszafüred"),
    bi("Füves, homokos part a&nbsp;Tisza-tónál, stégekkel, játszótérrel és büfékkel. A&nbsp;szezonban belépődíjas.",
       "A grassy, sandy shore on Lake Tisza with piers, a&nbsp;playground and snack bars. There is an entrance fee in&nbsp;season.",
       "Wiesen- und Sandufer am Theiß-See mit Stegen, Spielplatz und Imbissständen. In der Saison kostet der Strand Eintritt."),
    [dist("Tiszafüredi Szabadvízi Strand"),
     (bi("Szezon, 2026", "2026 season", "Saison 2026"),
      bi("június 12. – szeptember 13., naponta 8:00–20:00", "12 June – 13 September, daily 8:00–20:00", "12. Juni – 13. September, täglich 8:00–20:00")),
     (bi("Belépő, 2026", "2026 entrance fee", "Eintritt 2026"),
      bi("felnőtt 1&nbsp;800&nbsp;Ft, diák és nyugdíjas 1&nbsp;300&nbsp;Ft", "adults HUF&nbsp;1,800, students and pensioners HUF&nbsp;1,300", "Erwachsene 1.800&nbsp;HUF, Schüler, Studenten und Rentner 1.300&nbsp;HUF")),
     (bi("Parkolás", "Parking", "Parken"),
      bi("a Kikötő körúton, a&nbsp;bejárat előtt, díjköteles", "on Kikötő körút in front of the&nbsp;entrance, paid", "am Kikötő körút vor dem Eingang, gebührenpflichtig")),
     (bi("A strandon", "At the beach", "Am Strand"),
      bi("öltöző, zuhanyzó, családi mosdó, <span class=\"nowrap\">baba-mama</span> szoba, értékmegőrző, akadálymentes épület", "changing rooms, showers, family washroom, baby care room, lockers, step-free building", "Umkleiden, Duschen, Familienwaschraum, Wickelraum, Schließfächer, barrierefreies Gebäude")),
     (bi("Sport és bérlés", "Sports and rental", "Sport und Verleih"),
      bi("tenisz- és streetballpálya; SUP, kajak, kenu és vízibicikli bérelhető", "tennis and streetball courts; SUP boards, kayaks, canoes and pedal boats for hire", "Tennis- und Streetballplätze; SUP, Kajak, Kanu und Tretboot zu mieten"))])

spa = block("termalfurdo", bi("Termálfürdő", "Thermal spa", "Thermalbad"),
    bi("A tiszafüredi Thermal Strand és Gyógyfürdő jelenleg zárva van. Az&nbsp;üzemeltető 2027&nbsp;márciusára tervezi a&nbsp;nyitást.",
       "The Tiszafüred thermal baths are currently closed. The&nbsp;operator plans to open in&nbsp;March 2027.",
       "Das Thermalbad in Tiszafüred ist derzeit geschlossen. Der Betreiber plant die Öffnung für März 2027."),
    [dist("Termálfürdő"),
     (bi("Érdeklődés", "Enquiries", "Auskunft"),
      bi('Indulás előtt érdemes rákérdezni a nyitásra: <a class="inline-link nowrap" href="tel:+36202679144">+36 20 267 9144</a>', 'Please check whether it is open before you go: <a class="inline-link nowrap" href="tel:+36202679144">+36 20 267 9144</a>', 'Bitte erkundigen Sie sich vorab, ob das Bad geöffnet ist: <a class="inline-link nowrap" href="tel:+36202679144">+36 20 267 9144</a>'))])

dog = block("kutyas-strand", bi("Kutyás strand", "Dog beach", "Hundestrand"),
    bi("A Mancsos Pancsoló a&nbsp;Szabadvízi Strand közelében van. 2026-ban ingyenes volt.",
       "Mancsos Pancsoló is close to the&nbsp;lake beach. It was free of charge in&nbsp;2026.",
       "Der Mancsos Pancsoló liegt in der Nähe des Seestrands. 2026 war der Eintritt frei."),
    [dist("Mancsos Pancsoló kutyás strand"),
     (bi("Nálunk", "At our house", "Bei uns"),
      bi("háziállat előzetes egyeztetéssel hozható, 3&nbsp;000&nbsp;Ft/éj", "pets are welcome by prior arrangement, HUF&nbsp;3,000 per night", "Haustiere nach vorheriger Absprache, 3.000&nbsp;HUF pro Nacht"))])

html = f'''      <div class="seasons strand reveal" id="strand">
{beach}
        <div class="strand__side">
{spa}
{dog}
        </div>
        <p class="near__note strand__note">{bi("Az adatokat 2026. december 26-án ellenőriztük. A&nbsp;2027-es árak és nyitvatartás eltérhetnek. Források: strand.hu, infostart.hu, <span class=\"nowrap\">thermal-camping.hu</span>.",
               "Checked on 26 December 2026. Prices and opening times for 2027 may differ. Sources: strand.hu, infostart.hu, <span class=\"nowrap\">thermal-camping.hu</span>.",
               "Stand: 26. Dezember 2026. Preise und Öffnungszeiten für 2027 können abweichen. Quellen: strand.hu, infostart.hu, <span class=\"nowrap\">thermal-camping.hu</span>.")}</p>
      </div>'''
