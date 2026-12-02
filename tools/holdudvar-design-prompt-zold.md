# Holdudvar Vendégház: design-prompt (Warm Editorial × Swiss Precision, zöld akcentussal)

> Másold be egy új Claude Code munkamenetbe a Holdudvar weboldal mappájában. A rendszer a tamasgaborvarga.github.io 2026-12-02-i designja, a terrakotta helyett elegáns fenyőzölddel.

---

## Feladat

Tervezd újra a Holdudvar Vendégház (Tiszafüred, Tisza-tó) weboldalát az alábbi design-rendszer szerint. A meglévő tartalomból dolgozz: szövegek, apartmanok, árak, GYIK, kapcsolat, valós fotók. **Ne találj ki semmit:** véleményt, értékelést, csillagot, díjat, számot, szolgáltatást vagy felszereltséget sem. Ami hiányzik, azt jelöld `<!-- HIÁNYZIK: … -->` kommenttel, és sorold fel a végén. Az eredeti oldalt ne írd felül: új mappában dolgozz, ellenőrizd, és állj meg.

## Hangulat

Meleg, szerkesztett, nyugodt, mint egy jól tördelt utazási magazin és egy svájci nyomtatvány keveréke. Prémium, de nem hivalkodó. A fotók beszélnek, a felület visszafogott. Semmi olyat ne tartalmazzon, ami „AI-generált sablon” hatást kelt:
- dekoratív pöttyök, négyzetek vagy vonalak a címek előtt,
- 01/02/03 vagy A/B/C számozás,
- nagybetűs, ritkított kis címkék (eyebrow) minden szekció fölött,
- gradiens, üvegeffekt (glassmorphism), textúra, zaj,
- ikonrács hárommal-néggyel, minden kártyán ikonnal,
- túl sok animáció, parallax, felugró elemek.

## Színek

| Token | Világos | Sötét | Szerep |
|---|---|---|---|
| `--bg` | `#F5F3EE` (ivory) | `#121312` | oldalháttér |
| `--surface` | `#E9E6DF` (meleg szürke) | `#1B1C1A` | váltakozó szekciósáv, kártyaháttér |
| `--ink` | `#202321` (szénszürke) | `#ECE9E2` | címek, fő szöveg |
| `--ink-2` | `#3D403C` | `#CFCCC4` | folyó szöveg |
| `--muted` | `#5E6058` | `#A2A39A` | másodlagos szöveg (AA-t teljesít mindkét felületen) |
| `--line` | `#DAD6CD` | `#2A2B28` | elválasztók, képkeret |
| `--line-2` | `#C6C2B8` | `#3B3C38` | gombkeret, címkekeret |
| `--accent` | `#3F5E4B` (fenyőzöld) | `#8DB39A` (zsályazöld) | csak állapot |
| `--shadow` | `rgba(32,35,33,.26)` | `rgba(0,0,0,.5)` | képárnyék |

Kontraszt: `#3F5E4B` 6,5:1 az ivoryn, 5,8:1 a meleg szürkén; `#8DB39A` 8:1 a sötét háttéren.

**A zöld szabálya:** a zöld állapotot jelez, nem díszít. Csak ezeken jelenik meg:
- aktív menüpont (szövegszín, aláhúzó csík nélkül),
- linkek hover állapota (szöveg + megjelenő aláhúzás),
- fókuszkeret (`:focus-visible`),
- legfeljebb egyetlen elsődleges CTA, például a „Foglalási érdeklődés” gomb kitöltése. Ezt döntsd el egyszer, és következetesen tartsd.

Nem lehet zöld háttérsáv, zöld ikon, zöld cím vagy zöld díszvonal. Az elsődleges gomb alapból szénszürke (`--ink`) háttérrel és ivory szöveggel készül.

## Tipográfia

- Címek: **Inter Tight 600**, negatív betűköz (`-0.03em` a nagy címeknél, `-0.02em` a kisebbeknél), `line-height` 1–1,1.
- Minden más: **Inter 400/500**. A gombok 500-as súlyúak.
- Skála (fluid, ahol jelölt): 13 · 14 · 16 · 18 · 24 · 32 · 56 · 80 px.
  - `--fs-18: clamp(17px, 1.3vw, 18px)`
  - `--fs-24: clamp(21px, 1.9vw, 24px)`
  - `--fs-32: clamp(26px, 2.6vw, 32px)`
  - `--fs-56: clamp(36px, 4.4vw, 56px)`
  - `--fs-80: clamp(44px, 5.6vw, 80px)`
- Folyó szöveg 18 px, `line-height` 1,6, legfeljebb 60–65 karakter széles.
- **Dőlt betű sehol** (`font-synthesis: none`). Szövegen belül nincs félkövér kiemelés: a hierarchiát a méret, a súly és az elhelyezés adja, a kiemelés külön elembe kerül.
- Nincs csupa nagybetű.
- Ne törjön szót, telefonszámot, e-mail-címet vagy címet sor közben: `white-space: nowrap` vagy `&nbsp;`.
- Ha magyar ékezetes nagy cím nem fér ki, a betűméret csökkenjen, ne a szó törjön.

## Rács, tér, formák

- **12 oszlopos rács.**
  - `--max: 1280px`
  - `--gut: clamp(20px, 4vw, 56px)`
  - `--gap: clamp(16px, 2.2vw, 32px)`
- **8 pontos térköz:**
  - 8 · 16 · 24 · 32 · 48 · 64,
  - `--s7: clamp(64px, 7vw, 96px)`,
  - `--s8: clamp(80px, 9vw, 128px)` (szekciók közt).
- **Lekerekítés:**
  - képek és gombok: 6 px,
  - címkék és chipek: teljesen kerek (999 px).
  - Semmi más nem kerek.
- **Képek:** 6 px lekerekítés, 1 px `--line` körvonal (`box-shadow: 0 0 0 1px var(--line)`) és egy halk alsó árnyék (`0 24px 48px -28px var(--shadow)`). Nincs külső tálca vagy dupla keret. A fotó kitölti a keretet.
- **Igazítás:** minden szekciócím és szövegblokk balra zárt. Középre igazítás csak kivételesen lehet.
- **Szekciócím:** a h2 egyedül áll, fölötte nincs vonal és nincs címke. Ha kell egy rövid bevezető, az alatta álló `--muted` színű mondat.

## Komponensek

- **Fejléc:**
  - balra a „Holdudvar” szöveges logó Inter Tight 600-zal,
  - jobbra 3–4 menüpont 14 px-en, `--muted` színnel; az aktív menüpont zöld,
  - HU/EN váltó, valamint világos/sötét kapcsoló ikonnal.
  - Görgetéskor vékony alsó vonal jelenik meg. Nincs hamburger, ha a menüpontok kiférnek.
- **Gombok:**
  - 48 px magas, 6 px lekerekítés, 15 px / 500,
  - elsődleges: `--ink` háttér,
  - másodlagos: átlátszó, `--line-2` kerettel.
  - A hover színváltás 0,2 s.
- **Szöveges link** („Részletek →”): alapból aláhúzás nélküli. Hoverre zöld lesz, megjelenik az 1 px-es aláhúzás (5 px offset), és a nyíl 3 px-et mozdul. A nyíl nem aláhúzott (külön span).
- **Címke/chip:** teljesen kerek, 1 px `--line-2` keret, 13–14 px, `--muted` szín. Felszereltséghez, például „Klíma”, „Wifi”, „Mosógép”, csak ha valós.
- **Tényblokk** (`dl`): balra a rövid kulcs `--muted` színnel (pl. „Férőhely”, „Méret”), mellette az érték; a sorok között 1 px `--line` választóvonal. Apartmanoknál és házirendnél ez helyettesíti az ikonrácsot.
- **Apartman-blokk** (a portfólió „split” projektblokkja):
  - a fotó 7 oszlop, a szöveg 4, köztük egy üres oszlop, függőlegesen középre igazítva,
  - a második apartmannál tükrözve (szöveg balra, kép jobbra),
  - mobilon a kép kerül felülre.
  - Tartalom: név (h3, 24–32 px), egysoros jellemzés `--muted` színnel, tényblokk, link.
- **Váltakozó sáv:** egy-két szekció (pl. „A házról”, GYIK) `--surface` háttérre kerül, teljes szélességben. Ennél több ne.
- **GYIK:** `details`/`summary` lista, a kérdések közt 1 px vonal. A jelölő vékony „+”, amely nyitáskor „–” lesz. Nincs kártya, nincs árnyék.
- **Érdeklődő űrlap:**
  - címke mindig a mező fölött, mezők 48 px magasak, 6 px lekerekítés, 1 px `--line-2` keret,
  - fókuszban zöld keret,
  - hibaüzenet szövegesen, nem csak színnel.
- **Lábléc:** kicsi, `--muted` színű; benne a cég, a cím, az NTAK-szám, a kapcsolat és a „Vissza a tetejére ↑” link.

## Mozgás

- A szekciók belépéskor finoman jelennek meg: `opacity` 0→1 és 12 px felfelé, 0,6 s, `cubic-bezier(.2,.7,.2,1)`, IntersectionObserverrel, egyszer.
- A képek hoverre legfeljebb 1,02-szeresre nagyodnak.
- `prefers-reduced-motion: reduce` esetén minden mozgás kikapcsol.
- Nincs parallax, nincs automatikus karusszel, nincs szöveganimáció.

## Sötét mód

- `data-theme` attribútum a `html`-en, a választás `localStorage`-ben marad.
- Alapból világos; a sötét csak a kapcsolóval aktiválódik.
- A fotók sötét módban se legyenek szűrve.

## Akadálymentesség és technika

- Szemantikus HTML: `header`, `nav`, `main`, `section` + h2, `footer`; „Ugrás a tartalomra” link.
- WCAG AA kontraszt mindkét módban; mérd le, ne becsüld.
- Látható fókuszkeret: 2 px zöld, 3 px offset.
- Minden kép `width`/`height`, `loading="lazy"` (a hero kivételével), WebP, értelmes `alt` szöveg.
- Statikus HTML/CSS/JS, keretrendszer nélkül. A betűk Google Fontsból jönnek: Inter 400/500, Inter Tight 600.
- Favicon: SVG, „H” vagy „HV” körvonalazott Inter Tight 800-zal, szénszürke alapon ivory betűvel; mellé `.ico` (16/32/48) és 180 px-es `apple-touch-icon`.

## Ellenőrzés átadás előtt

1. Képernyőkép 1440, 390 és 320 px szélességen, világos és sötét módban.
2. Nincs vízszintes görgetés egyik szélességen sem.
3. Minden kép betölt, nincs konzolhiba.
4. Kontrasztmérés mindkét módban.
5. Lista a `HIÁNYZIK` pontokról és arról, amiben bizonytalan voltál.
