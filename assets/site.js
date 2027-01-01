/* Holdudvar — nyelv, fejléc, aktív menüpont, belépő mozgás, érdeklődő űrlap. Keretrendszer nélkül. */
(function () {
  'use strict';
  var root = document.documentElement;
  var EMAIL = 'holdudvartiszato@gmail.com';
  // ajánlatkérő űrlap → Google Apps Script (erdeklodes-urlap/erdeklodes.gs); üresen a régi mailto-út marad
  var FORM_URL = 'https://script.google.com/macros/s/AKfycbxtAiGyqjgZbeSfAwA_nNSponT9itzTFpqNarK9BzLrT0X-8hUNqBeYPwSTffuOdL0f/exec';

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { var l = root.getAttribute('data-lang'); return l === 'en' || l === 'de' ? l : 'hu'; }
  // last minute: ma (teszthez ?lmtoday=ÉÉÉÉ-HH-NN, de csak helyi gépen, az élő oldalon hatástalan), az ablak vége = a jövő hét vasárnapja; júl–aug nincs last minute
  var LM_SKIP = [7, 8];
  var LM_Q = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? /[?&]lmtoday=(\d{4})-(\d\d)-(\d\d)/.exec(location.search) : null;
  function lmToday() {
    var q = LM_Q;
    var t = q ? new Date(+q[1], +q[2] - 1, +q[3]) : new Date(); t.setHours(0, 0, 0, 0); return t;
  }
  function lmEnd(t0) { var e = new Date(t0); e.setDate(e.getDate() + (7 - e.getDay()) % 7 + 7); return e; }

  /* ---- nyelv ---- */
  function applyLang(l) {
    root.setAttribute('data-lang', l);
    root.lang = l;
    // attribútumok és option-szövegek: data-en-* párok
    document.querySelectorAll('[data-en-alt],[data-en-aria],[data-en-text],[data-en-title]').forEach(function (el) {
      [['alt', 'data-en-alt'], ['aria-label', 'data-en-aria'], ['title', 'data-en-title']].forEach(function (p) {
        if (!el.hasAttribute(p[1])) return;
        if (!el.hasAttribute('data-hu-' + p[0])) el.setAttribute('data-hu-' + p[0], el.getAttribute(p[0]) || '');
        el.setAttribute(p[0], l === 'en' ? el.getAttribute(p[1]) : el.getAttribute('data-hu-' + p[0]));
      });
      if (el.hasAttribute('data-en-text')) {
        if (!el.hasAttribute('data-hu-text')) el.setAttribute('data-hu-text', el.textContent);
        el.textContent = l === 'en' ? el.getAttribute('data-en-text') : el.getAttribute('data-hu-text');
      }
    });
    var t = document.querySelector('meta[name="title-' + l + '"]');
    if (t) document.title = t.content;
    clearErrors();
  }
  document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = lang() === 'en' ? 'hu' : 'en';
      store('holdudvar_lang', l);
      applyLang(l);
      if (lb && lb.open) showLb(cur);
      renderCalc();
    });
  });
  applyLang(lang());

  /* ---- nyelvválasztó legördülő: kívülre kattintásra és Esc-re bezár ---- */
  var langDd = document.querySelector('.lang-dd');
  if (langDd) {
    document.addEventListener('click', function (e) { if (langDd.open && !langDd.contains(e.target)) langDd.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && langDd.open) { langDd.open = false; langDd.querySelector('summary').focus(); } });
  }

  /* ---- nagyító ---- */
  var lb = document.getElementById('lightbox');
  // a lapon lévő összes nagyítható kép, oldalsorrendben, ismétlés nélkül (kezdőlap: apartmanok + válogatás; galeria.html: mind)
  var seen = {}, items = Array.prototype.slice.call(document.querySelectorAll('[data-lb]')).filter(function (a) {
    var k = a.getAttribute('data-lb'); if (seen[k]) return false; seen[k] = 1; return true;
  });
  var cur = 0;
  // telefonon (≤600 px) az álló (3:4) változat nyílik meg, ha van
  var lbPortrait = window.matchMedia('(max-width: 600px)');
  function lbSrc(a) { return (lbPortrait.matches && a.getAttribute('data-lb-allo')) || a.getAttribute('href'); }
  // asztalon a nyilak a kép két oldalán függőlegesen középen, a bezárás a jobb oldali oszlopban a kép tetejéhez igazítva — mind 20 px-re a képtől
  var lbWide = window.matchMedia('(min-width: 601px)');
  function placeLb() {
    if (!lb || !lb.open) return;
    var im = lb.querySelector('.lb__img'), bs = ['.lb__prev', '.lb__next', '.lb__close'].map(function (q) { return lb.querySelector(q); });
    if (!im || !lbWide.matches) { bs.forEach(function (b) { b.style.cssText = ''; }); return; }
    var r = im.getBoundingClientRect(), g = 20, w = 48, cy = r.top + r.height / 2 - w / 2;
    bs[0].style.cssText = 'left:' + Math.max(8, r.left - g - w) + 'px;top:' + cy + 'px;transform:none';
    bs[1].style.cssText = 'left:' + Math.min(window.innerWidth - w - 8, r.right + g) + 'px;right:auto;top:' + cy + 'px;transform:none';
    bs[2].style.cssText = 'left:' + Math.min(window.innerWidth - w - 8, r.right + g) + 'px;right:auto;top:' + r.top + 'px';
  }
  window.addEventListener('resize', placeLb);
  var lbReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function showLb(i, dir) {
    cur = (i + items.length) % items.length;
    var a = items[cur], im = a.querySelector('img');
    var big = lb.querySelector('.lb__img');
    if (!big) {
      big = document.createElement('img');
      big.className = 'lb__img';
      lb.querySelector('.lb__fig').insertBefore(big, lb.querySelector('.lb__cap'));
    }
    big.src = lbSrc(a);
    big.alt = im.alt;
    lb.querySelector('.lb__text').textContent = im.alt;
    lb.querySelector('.lb__num').textContent = (cur + 1) + ' / ' + items.length;
    if (dir && !lbReduce.matches && big.animate) big.animate([{ opacity: 0, transform: 'translateX(' + dir * 36 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
    if (big.complete && big.naturalWidth) placeLb(); else big.onload = placeLb;
    [cur - 1, cur + 1].forEach(function (j) { new Image().src = lbSrc(items[(j + items.length) % items.length]); });
  }
  if (lb && items.length && typeof lb.showModal === 'function') {
    var keys = items.map(function (a) { return a.getAttribute('data-lb'); });
    document.querySelectorAll('[data-lb]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var i = keys.indexOf(a.getAttribute('data-lb'));
        if (i < 0) return;
        e.preventDefault();
        showLb(i);
        lb.showModal();
      });
    });
    lb.querySelector('.lb__prev').addEventListener('click', function () { showLb(cur - 1, -1); });
    lb.querySelector('.lb__next').addEventListener('click', function () { showLb(cur + 1, 1); });
    lb.querySelector('.lb__close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    // ujjal lapozás: vízszintes húzás a nagyítóban (függőleges görgetést nem zavar)
    var tx = null, ty = 0, tt = 0, drag = false;
    function lbReset() {
      var im = lb.querySelector('.lb__img');
      if (im) { im.style.transition = 'transform .2s ease, opacity .2s ease'; im.style.transform = ''; im.style.opacity = ''; }
    }
    lb.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tx = null; return; }
      tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now(); drag = false;
    }, { passive: true });
    // a kép követi az ujjat, elengedéskor vagy lapoz, vagy visszaugrik
    lb.addEventListener('touchmove', function (e) {
      if (tx === null) return;
      var t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
      if (!drag && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) drag = true;
      var im = lb.querySelector('.lb__img');
      if (drag && im) { im.style.transition = 'none'; im.style.transform = 'translateX(' + dx * 0.5 + 'px)'; im.style.opacity = String(1 - Math.min(Math.abs(dx) / 400, 0.4)); }
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty, dt = Date.now() - tt;
      tx = null; drag = false; lbReset();
      var horiz = Math.abs(dx) > Math.abs(dy) * 1.3;
      // lassú húzás: 50 px; gyors legyintés: már 25 px is elég
      if (horiz && (Math.abs(dx) > 50 || (Math.abs(dx) > 25 && dt < 300))) showLb(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });
    lb.addEventListener('touchcancel', function () { tx = null; drag = false; lbReset(); }, { passive: true });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showLb(cur - 1, -1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); showLb(cur + 1, 1); }
    });
  }


  /* ---- ragadós alsó sáv (telefon) ----
     Determinisztikus: minden görgetésnél/átméretezésnél a tényleges pozíciókból számolja az állapotot (nincs eseménysorrend-függés).
     Látszik: a hero gombjai (ha van) már kigörgettek, vagy (hero nélküli oldalon) 400 px-nél lejjebb vagyunk.
     Rejtve: apartmanoldal naptára / kalkulátor / kapcsolat / lábléc a képernyőn, megnyitott menü vagy nagyító, alacsony (fekvő) nézet. */
  (function () {
    var bar = document.getElementById('callbar'), header = document.querySelector('.site-header');
    if (!bar) return;
    var mq = window.matchMedia('(max-width: 600px)');
    var heroBtns = document.querySelector('.hero .btns');
    var zones = ['[data-avail-only]', '#kalkulator', '#kapcsolat', '.site-footer'].map(function (q) { return document.querySelector(q); }).filter(Boolean);
    var raf = 0, shown = null;
    function calc() {
      raf = 0;
      var vh = window.innerHeight, on = mq.matches && vh > 480;
      if (on) {
        if (heroBtns) on = heroBtns.getBoundingClientRect().bottom < 0;
        else on = window.scrollY > 400;
      }
      if (on) for (var n = 0; n < zones.length; n++) { var r = zones[n].getBoundingClientRect(); if (r.top < vh && r.bottom > 0) { on = false; break; } }
      if (on && ((lb && lb.open) || (header && header.classList.contains('is-open')))) on = false;
      if (on === shown) return;
      shown = on;
      if (on) { bar.hidden = false; requestAnimationFrame(function () { requestAnimationFrame(function () { if (shown) bar.classList.add('is-on'); }); }); }
      else { bar.classList.remove('is-on'); }
    }
    function sched() { if (!raf) raf = requestAnimationFrame(calc); }
    window.addEventListener('scroll', sched, { passive: true });
    window.addEventListener('resize', sched);
    window.addEventListener('orientationchange', sched);
    window.addEventListener('load', sched);
    window.addEventListener('pageshow', sched);
    if (lb) { lb.addEventListener('close', sched); lb.addEventListener('toggle', sched); lb.addEventListener('cancel', sched); }
    if (header) new MutationObserver(sched).observe(header, { attributes: true, attributeFilter: ['class'] });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', sched);
    sched();
  })();

  /* ---- fejléc vonal ---- */
  var header = document.querySelector('.site-header');
  // a fejléc követi az alatta lévő szakasz hátterét
  var hdrSecs = Array.prototype.slice.call(document.querySelectorAll('main > section, main > div, footer'));
  function bgOf(el) {
    while (el && el !== document.documentElement) {
      var b = getComputedStyle(el).backgroundColor;
      if (b && b !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(b)) return b;
      el = el.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  }
  function syncHeader() {
    if (!header) return;
    var y = header.getBoundingClientRect().bottom + 1, under = null;
    for (var i = 0; i < hdrSecs.length; i++) { var r = hdrSecs[i].getBoundingClientRect(); if (r.top <= y && r.bottom > y) { under = hdrSecs[i]; break; } }
    if (!under) return;
    header.style.setProperty('--hdr-bg', bgOf(under));
    header.classList.toggle('is-dark', under.classList.contains('section--green') || under.tagName === 'FOOTER');
    // ha a szakasz épp a fejléc alatt kezdődik, a vonal elválaszt; egyébként egy színben olvadnak
    header.classList.toggle('is-match', under.getBoundingClientRect().top < y - 2);
  }
  var hdrTick = false;
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (!hdrTick) { hdrTick = true; requestAnimationFrame(function () { hdrTick = false; syncHeader(); }); }
  }
  window.addEventListener('resize', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- hamburgermenü (mobil) ---- */
  var mb = document.querySelector('.menu-btn');
  function setMenu(open) {
    if (!header || !mb) return;
    header.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    mb.setAttribute('aria-expanded', String(open));
  }
  if (mb) {
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    document.querySelectorAll('#nav-list a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); mb.focus(); } });
    window.matchMedia('(min-width: 781px)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---- aktív menüpont ---- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  if ('IntersectionObserver' in window && links.length) {
    var visible = new Map();
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible.set(e.target, e.isIntersecting); });
      var idx = -1;
      targets.forEach(function (t, i) { if (t && visible.get(t) && idx === -1) idx = i; });
      links.forEach(function (a, i) {
        if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    targets.forEach(function (t) { if (t) spy.observe(t); });
  }

  /* ---- belépő mozgás (egyszer) ---- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.style.setProperty('--rd', Math.min(n++, 4) * 0.09 + 's');
          e.target.classList.add('is-in'); io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---- GYIK: sima nyitás / zárás (JS nélkül a böngésző alap működése marad) ---- */
  if (!reduce && Element.prototype.animate) {
    var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    document.querySelectorAll('.faq details').forEach(function (d) {
      var sum = d.querySelector('summary'), body = d.querySelector('.faq__a');
      if (!sum || !body) return;
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        if (d._busy) return;
        d._busy = true;
        var opening = !d.open;
        if (opening) d.open = true;
        var cs = getComputedStyle(body), full = body.offsetHeight, pb = cs.paddingBottom;
        body.style.overflow = 'hidden'; body.style.boxSizing = 'border-box';
        var frames = [{ height: '0px', paddingBottom: '0px', opacity: 0 }, { height: full + 'px', paddingBottom: pb, opacity: 1 }];
        if (!opening) frames.reverse();
        var a = body.animate(frames, { duration: 450, easing: EASE });
        a.onfinish = a.oncancel = function () {
          body.style.overflow = ''; body.style.boxSizing = '';
          if (!opening) d.open = false;
          d._busy = false;
        };
      });
    });
  }

  /* ---- árkalkulátor: a CRM árai és szabályai (Supabase public_prices), ugyanaz a számítás, mint a CRM Árak fülén ----
     Árak: apartmanonkénti ársávok 2 főre (privát csatorna). A további vendégek felára az alapár %-a; gyerekek életkor szerint.
     Végösszeg apartmanonként LEFELÉ 1 000 Ft-ra kerekítve (a vendég javára), így a 20% foglaló is kerek összeg.
     A Szállás.hu-árat (SZLIVE) a „közvetlenül olcsóbb” megtakarításhoz használjuk. */
  var calc = document.getElementById('calc');
  var renderCalc = function () {};
  if (calc && document.getElementById('price-fallback')) {
    var PDATA = JSON.parse(document.getElementById('price-fallback').textContent);
    var PCFG = null; try { PCFG = JSON.parse(document.getElementById('price-config').textContent); } catch (e) {}
    var DEF = { base: 2, adultPct: 50, freeTo: 2, midTo: 5, midPct: 50, highPct: 100, ifa: 500, ifaAge: 18, pet: 3000, e1d: 60, e1p: 5, e2d: 60, e2p: 0, adultApt: { 'Holdfény': 40 } };
    var R = DEF, RATES = [], APTS = [];
    // A Szállás.hu valós ára 2027. április 1. – október 31. között (Ft/éj, IFA nélkül, felnőttek száma szerint),
    // a Szállás.hu adminjában beállítva 2026-12-27. Ha a Szállás.hu-n változik az ár, itt is frissíteni kell.
    // alap = április–június és szeptember–október, nyar = július–augusztus. Egy főt ott sem fogadunk.
    // A gyerekeket nem számoljuk bele (nem ismert, ott hogyan árazzák), így a megtakarítás inkább kevesebb, mint több.
    var SZLIVE = {
      'Telihold': { alap: { 2: 28000, 3: 33000, 4: 40000 }, nyar: { 2: 30000, 3: 36000, 4: 40000 } },
      'Félhold': { alap: { 2: 28000, 3: 33000, 4: 40000 }, nyar: { 2: 30000, 3: 36000, 4: 40000 } },
      'Holdfény': { alap: { 2: 40000, 3: 45000, 4: 48000, 5: 50000, 6: 57000 }, nyar: { 2: 42000, 3: 45000, 4: 48000, 5: 55000, 6: 60000 } }
    };
    var szPrice = function (apt, s, nights) {
      var t = SZLIVE[apt], n = Math.max(2, s.adults), sum = 0;
      if (!t || !t.alap[n]) return { missing: [1], total: NaN };
      for (var i = 0; i < nights.length; i++) {
        var d = nights[i];
        if (d < '2027-04-01' || d > '2027-10-31') return { missing: [d], total: NaN };
        sum += (d >= '2027-07-01' && d <= '2027-08-31' ? t.nyar : t.alap)[n];
      }
      return { missing: [], total: sum };
    };
    var cIn = document.getElementById('c-arrive'), cOut = document.getElementById('c-depart');
    var aptBox = document.getElementById('c-apts'), out = document.getElementById('c-out');
    var nOut = document.getElementById('c-nights'), petOut = document.getElementById('c-pets');
    var Q = { a: {}, pets: 0 };
    var DAY = 864e5;
    var parse = function (v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var fmt = function (n) {
      var L = lang(), t = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, L === 'en' ? ',' : L === 'de' ? '.' : ' ');
      t = (n < 0 ? '−' : '') + t;
      return L === 'en' ? 'HUF ' + t : L === 'de' ? t + ' HUF' : t + ' Ft';
    };
    var CT = {
      hu: { ad: 'Felnőtt', kids: 'Gyerekek', addKid: '+ Gyerek', yrs: ' éves', cap: function (n) { return 'max. ' + n + ' fő'; },
        lessAd: 'Kevesebb felnőtt', moreAd: 'Több felnőtt', delKid: 'Gyerek törlése', kidAge: 'Gyerek életkora',
        price: 'Az Ön ára közvetlen foglalással', night: ' éjszaka', guest: ' vendég',
        base: function (n) { return 'Szállásdíj ' + n + ' főre'; }, xAd: 'további felnőtt', kid: function (a) { return 'gyerek, ' + a + ' éves'; }, free: 'ingyenes',
        early: function (p) { return 'korai foglalási kedvezmény (−' + p + '%)'; }, round: 'kerekítés a javára', nN: function (n) { return n + ' éj'; }, total: 'összesen',
        save: function (p) { return 'Közvetlen foglalással kb. ' + p + '%-kal kevesebbet fizet, mint ugyanerre a Szállás.hu-n.'; },
        earlyB: function (p, d) { return 'Most foglalva ' + p + '% korai foglalási kedvezményt kap (érkezés előtt legalább ' + d + ' nappal).'; },
        direct: 'Közvetlenül velünk egyeztet, közvetítő nélkül.',
        dep: function (v) { return 'Foglaláskor 20% foglaló: ' + v + ', a többit a helyszínen fizeti.'; }, pay: 'Fizethet készpénzzel, átutalással vagy OTP SZÉP-kártyával.',
        onsite: 'Külön, a helyszínen fizetendő', ifa: 'Idegenforgalmi adó', ifaW: function (p, n, v) { return p + ' fő × ' + n + ' éj × ' + v; }, pet: 'Kisállat', petW: function (p, n, v) { return p + ' × ' + n + ' éj × ' + v; },
        loading: 'Árak betöltése…', none: 'Válasszon legalább egy apartmant.', pick: 'Válassza ki az érkezés és a távozás napját.',
        order: 'A távozás az érkezés utáni nap vagy később legyen.', past: 'Az érkezés nem lehet múltbeli nap.',
        min: function (n) { return 'Legalább ' + n + ' éjszakára fogadunk vendégeket.'; }, over: function (a, n, c) { return a + ': ' + n + ' vendég, a férőhely ' + c + ' fő.'; },
        closed: 'Április 1. és október 31. között vagyunk nyitva.', offer: 'Erre az időszakra az árat ajánlatban küldjük el.',
        szWas: 'Szállás.hu-n ugyanez listaáron:', cheaper: function (v) { return 'Ön ' + v + '-ot spórol'; }, direct: 'közvetlenül nálunk', freeN: function (n) { return 'Mintha ' + (n === 1 ? 'egy' : n) + ' éjszakát ingyen kapna'; }, msgSz: 'Szállás.hu-n ugyanez listaáron: ', free: 'szabad', busy: 'erre az időszakra foglalt', earlyC: function (p) { return 'Korai foglalás −' + p + '%'; }, lm: function (p) { return 'last minute kedvezmény (−' + p + '%)'; }, lmC: function (p) { return 'Last minute −' + p + '%'; }, grand: 'Végösszeg', facts: { 'Telihold': 'Saját terasz, privát bejárat', 'Félhold': 'Franciaágy és 2 különálló heverő', 'Holdfény': '2 hálószoba, tágas nappali' }, sum: 'Összesen',
        busyT: function (a, r) { return 'Foglalt ebben az időpontban (' + r + '): ' + a + '.'; }, busyAlt: 'Ugyanerre az időpontra szabad:', busyNo: 'Ekkora létszámra ugyanerre az időpontra nincs másik szabad apartmanunk. Próbáljon másik időpontot.', pickA: function (a) { return a + ' választása'; }, drop: function (a) { return 'Folytatás e nélkül: ' + a; }, cal: 'Szabad napok a naptárban', det: 'Az ár részletei', bar: 'Ajánlatot kérek', barBusy: 'Mi szabad?', tagBusy: 'foglalt', ask: 'Kérem, küldjenek ajánlatot.' },
      en: { ad: 'Adults', kids: 'Children', addKid: '+ Child', yrs: ' yrs', cap: function (n) { return 'up to ' + n + ' guests'; },
        lessAd: 'Fewer adults', moreAd: 'More adults', delKid: 'Remove child', kidAge: 'Age of child',
        price: 'Your price when booking direct', night: ' nights', guest: ' guests',
        base: function (n) { return 'Stay for ' + n + ' guests'; }, xAd: 'extra adult', kid: function (a) { return 'child, aged ' + a; }, free: 'free',
        early: function (p) { return 'early booking discount (−' + p + '%)'; }, round: 'rounded down in your favour', nN: function (n) { return n + (n === 1 ? ' night' : ' nights'); }, total: 'total',
        save: function (p) { return 'Booking direct, you pay about ' + p + '% less than for the same stay on Szállás.hu.'; },
        earlyB: function (p, d) { return 'Book now and get ' + p + '% early booking discount (at least ' + d + ' days before arrival).'; },
        direct: 'You arrange everything directly with us, no middleman.',
        dep: function (v) { return '20% deposit when booking: ' + v + ', the rest is paid on site.'; }, pay: 'Pay by cash, bank transfer or OTP SZÉP card.',
        onsite: 'Paid separately on site', ifa: 'Tourist tax', ifaW: function (p, n, v) { return p + ' × ' + n + ' nights × ' + v; }, pet: 'Pets', petW: function (p, n, v) { return p + ' × ' + n + ' nights × ' + v; },
        loading: 'Loading prices…', none: 'Choose at least one apartment.', pick: 'Choose your arrival and departure dates.',
        order: 'Departure must be at least one day after arrival.', past: 'Arrival cannot be in the past.',
        min: function (n) { return 'The minimum stay is ' + n + ' nights.'; }, over: function (a, n, c) { return a + ': ' + n + ' guests, it sleeps ' + c + '.'; },
        closed: 'We are open from 1 April to 31 October.', offer: 'For these dates we send the price in an offer.',
        szWas: 'Same stay on Szállás.hu at list price:', cheaper: function (v) { return 'You save ' + v; }, direct: 'booking direct with us', freeN: function (n) { return n === 1 ? 'Like getting one night free' : 'Like getting ' + n + ' nights free'; }, msgSz: 'Same stay on Szállás.hu at list price: ', free: 'available', busy: 'booked on these dates', earlyC: function (p) { return 'Early booking −' + p + '%'; }, lm: function (p) { return 'last minute discount (−' + p + '%)'; }, lmC: function (p) { return 'Last minute −' + p + '%'; }, grand: 'Total price', facts: { 'Telihold': 'Own terrace, private entrance', 'Félhold': 'Double bed and two single beds', 'Holdfény': '2 bedrooms, spacious living room' }, sum: 'Total',
        busyT: function (a, r) { return 'Booked on these dates (' + r + '): ' + a + '.'; }, busyAlt: 'Available on the same dates:', busyNo: 'We have no other apartment free for this many guests on these dates. Please try different dates.', pickA: function (a) { return 'Choose ' + a; }, drop: function (a) { return 'Continue without ' + a; }, cal: 'See free dates in the calendar', det: 'Price details', bar: 'Request a quote', barBusy: 'What is free?', tagBusy: 'booked', ask: 'Please send me an offer.' },
      de: { ad: 'Erwachsene', kids: 'Kinder', addKid: '+ Kind', yrs: ' Jahre', cap: function (n) { return 'max. ' + n + ' Pers.'; },
        lessAd: 'Weniger Erwachsene', moreAd: 'Mehr Erwachsene', delKid: 'Kind entfernen', kidAge: 'Alter des Kindes',
        price: 'Ihr Preis bei Direktbuchung', night: ' Nächte', guest: ' Gäste',
        base: function (n) { return 'Übernachtung für ' + n + ' Personen'; }, xAd: 'weitere/r Erwachsene/r', kid: function (a) { return 'Kind, ' + a + ' Jahre'; }, free: 'kostenlos',
        early: function (p) { return 'Frühbucherrabatt (−' + p + ' %)'; }, round: 'zu Ihren Gunsten abgerundet', nN: function (n) { return n + (n === 1 ? ' Nacht' : ' Nächte'); }, total: 'gesamt',
        save: function (p) { return 'Bei Direktbuchung zahlen Sie etwa ' + p + ' % weniger als für denselben Aufenthalt auf Szállás.hu.'; },
        earlyB: function (p, d) { return 'Jetzt buchen und ' + p + ' % Frühbucherrabatt erhalten (mindestens ' + d + ' Tage vor Anreise).'; },
        direct: 'Sie vereinbaren alles direkt mit uns, ohne Vermittler.',
        dep: function (v) { return '20 % Anzahlung bei Buchung: ' + v + ', der Rest wird vor Ort bezahlt.'; }, pay: 'Zahlung bar, per Überweisung oder mit der OTP SZÉP-Karte.',
        onsite: 'Separat vor Ort zu zahlen', ifa: 'Ortstaxe', ifaW: function (p, n, v) { return p + ' × ' + n + ' Nächte × ' + v; }, pet: 'Haustiere', petW: function (p, n, v) { return p + ' × ' + n + ' Nächte × ' + v; },
        loading: 'Preise werden geladen…', none: 'Bitte wählen Sie mindestens ein Apartment.', pick: 'Bitte wählen Sie An- und Abreisetag.',
        order: 'Die Abreise muss mindestens einen Tag nach der Anreise liegen.', past: 'Die Anreise kann nicht in der Vergangenheit liegen.',
        min: function (n) { return 'Der Mindestaufenthalt beträgt ' + n + ' Nächte.'; }, over: function (a, n, c) { return a + ': ' + n + ' Gäste, Platz für ' + c + '.'; },
        closed: 'Wir haben vom 1. April bis 31. Oktober geöffnet.', offer: 'Für diesen Zeitraum senden wir den Preis in einem Angebot.',
        szWas: 'Derselbe Aufenthalt auf Szállás.hu zum Listenpreis:', cheaper: function (v) { return 'Sie sparen ' + v; }, direct: 'bei Direktbuchung', freeN: function (n) { return n === 1 ? 'Als bekämen Sie eine Nacht geschenkt' : 'Als bekämen Sie ' + n + ' Nächte geschenkt'; }, msgSz: 'Derselbe Aufenthalt auf Szállás.hu zum Listenpreis: ', free: 'frei', busy: 'in diesem Zeitraum belegt', earlyC: function (p) { return 'Frühbucher −' + p + '\u00a0%'; }, lm: function (p) { return 'Last-Minute-Rabatt (−' + p + '\u00a0%)'; }, lmC: function (p) { return 'Last Minute −' + p + '\u00a0%'; }, grand: 'Gesamtpreis', facts: { 'Telihold': 'Eigene Terrasse, privater Eingang', 'Félhold': 'Doppelbett und zwei Einzelbetten', 'Holdfény': '2 Schlafzimmer, großes Wohnzimmer' }, sum: 'Summe',
        busyT: function (a, r) { return 'In diesem Zeitraum belegt (' + r + '): ' + a + '.'; }, busyAlt: 'Im selben Zeitraum frei:', busyNo: 'Für diese Personenzahl ist im selben Zeitraum kein anderes Apartment frei. Bitte versuchen Sie einen anderen Termin.', pickA: function (a) { return a + ' wählen'; }, drop: function (a) { return 'Weiter ohne ' + a; }, cal: 'Freie Tage im Kalender', det: 'Preisdetails', bar: 'Angebot anfragen', barBusy: 'Was ist frei?', tagBusy: 'belegt', ask: 'Bitte senden Sie mir ein Angebot.' }
    };
    var ICK = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>';

    var useData = function (d) {
      var r = (d && d.rules) || {};
      R = {}; for (var k in DEF) R[k] = DEF[k]; for (var k2 in r) if (r[k2] !== null && r[k2] !== undefined) R[k2] = r[k2];
      RATES = (d.rates || []).map(function (x) { return { apt: x.apartment, ch: x.channel, from: String(x.from).slice(0, 10), to: String(x.to).slice(0, 10), price: +x.price, min: +x.minNights || 1 }; });
      var prev = Q.a;
      APTS = (d.apartments && d.apartments.length ? d.apartments : [{ name: 'Telihold', capacity: 4 }, { name: 'Félhold', capacity: 4 }, { name: 'Holdfény', capacity: 6 }]);
      Q.a = {};
      APTS.forEach(function (a) { Q.a[a.name] = prev[a.name] || { on: false, adults: 2, kids: [] }; });
    };
    useData(PDATA);

    var adultPctFor = function (apt) { var v = (R.adultApt || {})[apt]; return isFinite(v) ? +v : R.adultPct; };
    var bandFor = function (apt, ch, d) { for (var i = 0; i < RATES.length; i++) { var b = RATES[i]; if (b.apt === apt && b.ch === ch && b.from <= d && d <= b.to) return b; } return null; };
    var persons = function (s) {
      var l = []; for (var i = 0; i < s.adults; i++) l.push({ k: 'a' });
      s.kids.slice().sort(function (x, y) { return y - x; }).forEach(function (age) { if (age > R.freeTo) l.push({ k: 'c', age: age }); });
      return l;
    };
    // létszámonkénti fix ár: rules.occ[csatorna][apartman][a 2 fős alapár] = [3 fő, 4 fő, …]; null = a százalékos felár él
    var occStep = function (ch, apt, price, i) { var t = (((R.occ || {})[ch] || {})[apt] || {})[price], k = i - R.base; return t && k >= 0 && t[k] > 0 ? t[k] - (k ? t[k - 1] : price) : null; };
    var suppPct = function (p, apt) { var ap = adultPctFor(apt); return p.k === 'a' ? ap / 100 : (p.age <= R.midTo ? R.midPct : R.highPct) / 100 * ap / 100; };
    var nightsOf = function (a, b) { var o = [], d = parse(a), e = parse(b); while (d < e) { o.push(iso(d)); d.setDate(d.getDate() + 1); } return o; };
    // egy apartman díja egy csatornán (a CRM priceApt-jával azonos)
    var priceApt = function (apt, s, ch, nights) {
      var lines = {}, order = [], missing = [], total = 0, minN = 0, ps = persons(s), m = CT[lang()];
      var put = function (key, label, amt) { if (!lines[key]) { lines[key] = { label: label, n: 0, sum: 0 }; order.push(key); } lines[key].n++; lines[key].sum += amt; };
      nights.forEach(function (d) {
        var b = bandFor(apt, ch, d);
        if (!b) { missing.push(d); return; }
        minN = Math.max(minN, b.min);
        put('b', m.base(R.base), b.price); total += b.price;
        ps.forEach(function (p, i) {
          if (i < R.base) return;
          var fix = occStep(ch, apt, b.price, i), part = p.k === 'a' ? 1 : (p.age <= R.midTo ? R.midPct : R.highPct) / 100;
          var amt = fix !== null ? Math.round(fix * part / 100) * 100 : ch === 'privat' ? Math.round(b.price * suppPct(p, apt) / 100) * 100 : Math.round(b.price * suppPct(p, apt)); total += amt; // saját áron kerek százas
          put('x' + i, p.k === 'a' ? m.xAd : m.kid(p.age), amt);
        });
      });
      if (nights.length - missing.length > 0) s.kids.forEach(function (age, i) { if (age <= R.freeTo) { lines['f' + i] = { label: m.kid(age) + ' · ' + m.free, n: nights.length - missing.length, sum: 0 }; order.push('f' + i); } });
      return { lines: lines, order: order, missing: missing, total: total, minN: minN };
    };

    var ageOpts = function (age) { var h = '', m = CT[lang()]; for (var i = 0; i < 18; i++) h += '<option value="' + i + '"' + (i === age ? ' selected' : '') + '>' + i + m.yrs + '</option>'; return h; };
    var renderApts = function () {
      var m = CT[lang()];
      aptBox.innerHTML = APTS.map(function (a) {
        var s = Q.a[a.name], n = s.adults + s.kids.length, id = 'c-on-' + a.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        return '<div class="qapt' + (s.on ? ' is-on' : '') + '" data-apt="' + esc(a.name) + '">' +
          '<label class="qapt__h" for="' + id + '"><input class="qapt__cb" type="checkbox" id="' + id + '" data-act="on"' + (s.on ? ' checked' : '') + '>' +
            '<span class="qapt__t"><span class="qapt__nr"><span class="qapt__n">' + esc(a.name) + '</span><span class="qapt__busy"></span></span><span class="qapt__cap">' + (m.facts[a.name] ? m.facts[a.name] + '\u00a0· ' : '') + '<span class="qapt__nw">' + m.cap(a.capacity) + '</span></span></span>' +
            '<span class="qapt__tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span></label>' +
          (s.on ? '<div class="qapt__b">' +
            '<div class="qapt__r"><span>' + m.ad + '</span><div class="qround"><button type="button" data-act="adm" aria-label="' + m.lessAd + '"' + (s.adults <= 1 || n <= 2 ? ' disabled' : '') + '>−</button><output>' + s.adults + '</output><button type="button" data-act="adp" aria-label="' + m.moreAd + '"' + (n >= a.capacity ? ' disabled' : '') + '>+</button></div></div>' +
            '<div class="qapt__kb"><span>' + m.kids + '</span><div class="qapt__kids">' +
              s.kids.map(function (age, i) { return '<span class="qkid"><select data-act="kage" data-i="' + i + '" aria-label="' + m.kidAge + '">' + ageOpts(age) + '</select><button type="button" class="qkid__x" data-act="kdel" data-i="' + i + '" aria-label="' + m.delKid + '"' + (n <= 2 ? ' disabled' : '') + '>×</button></span>'; }).join('') +
              '<button type="button" class="qadd" data-act="kadd"' + (n >= a.capacity ? ' disabled' : '') + '>' + m.addKid + '</button></div></div>' +
          '</div>' : '') + '</div>';
      }).join('');
    };
    aptBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var box = b.closest('[data-apt]'), apt = box.getAttribute('data-apt'), s = Q.a[apt], act = b.getAttribute('data-act');
      var cap = APTS.filter(function (a) { return a.name === apt; })[0].capacity;
      // legalább 2 vendég apartmanonként (1 főt nem fogadunk)
      if (act === 'adm') { if (s.adults > 1 && s.adults + s.kids.length > 2) s.adults--; }
      else if (act === 'adp' && s.adults + s.kids.length < cap) s.adults++;
      else if (act === 'kadd' && s.adults + s.kids.length < cap) s.kids.push(8);
      else if (act === 'kdel') { if (s.adults + s.kids.length > 2) s.kids.splice(+b.getAttribute('data-i'), 1); }
      else return;
      renderApts(); renderCalc();
      var again = aptBox.querySelector('[data-apt="' + apt + '"] [data-act="' + act + '"]:not([disabled])') || aptBox.querySelector('[data-apt="' + apt + '"] input');
      if (again && act !== 'kdel') again.focus();
    });
    aptBox.addEventListener('change', function (e) {
      var t = e.target, box = t.closest('[data-apt]'); if (!box) return;
      var s = Q.a[box.getAttribute('data-apt')];
      if (t.getAttribute('data-act') === 'on') s.on = t.checked;
      else if (t.getAttribute('data-act') === 'kage') s.kids[+t.getAttribute('data-i')] = +t.value;
      else return;
      if (t.getAttribute('data-act') === 'on') { renderApts(); var f = aptBox.querySelector('[data-apt="' + box.getAttribute('data-apt') + '"] input'); if (f) f.focus(); }
      renderCalc();
    });
    calc.querySelectorAll('[data-pets]').forEach(function (b) {
      b.addEventListener('click', function () { Q.pets = Math.max(0, Math.min(4, Q.pets + +b.getAttribute('data-pets'))); petOut.textContent = Q.pets; renderCalc(); });
    });

    // szabad / foglalt címke a naptár nyilvános adatából (public_availability)
    var BUSY = null;
    var busyFor = function (apt, arr, dep) { return (BUSY || []).some(function (b) { return b.apartment === apt && b.arrival < dep && b.departure > arr; }); };
    var chosen = function () { return APTS.filter(function (a) { return Q.a[a.name].on; }).map(function (a) { var s = Q.a[a.name]; return { name: a.name, cap: a.capacity, ad: s.adults, kids: s.kids.slice() }; }); };
    var last = { total: 0, nights: 0, err: '', block: false, sums: {}, saving: 0, early: 0 };
    var loaded = false;
    var row = function (l, v, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + l + '</td><td>' + v + '</td></tr>'; };
    var narrow = window.matchMedia('(max-width: 600px)'), detOpen = false;   // telefonon az árbontás lenyitható, szélesebb kijelzőn mindig látszik
    out.addEventListener('toggle', function (e) { if (narrow.matches && e.target.classList.contains('qdet')) detOpen = e.target.open; }, true);
    // foglalt apartman: helyette választható szabad apartman (azonos létszámra), több kiválasztottnál elhagyható
    var showBusy = function (taken, list, nights, finalOf) {
      var m = CT[lang()], names = taken.map(function (x) { return x.name; }).join(', '), h = '', used = {};
      taken.forEach(function (x) {
        var n = x.ad + x.kids.length;
        APTS.forEach(function (a) {
          if (used[a.name] || Q.a[a.name].on || a.capacity < n || busyFor(a.name, cIn.value, cOut.value)) return;
          var p = priceApt(a.name, { adults: x.ad, kids: x.kids }, 'privat', nights);
          if (p.missing.length || nights.length < p.minN) return;
          used[a.name] = 1;
          h += '<li><span><b>' + esc(a.name) + '</b><small>' + esc(who(x)) + ' · ' + m.nN(nights.length) + ' · ' + fmt(finalOf(p.total)) + '</small></span>' +
            '<button type="button" class="btn btn--secondary" data-swap="' + esc(x.name) + '" data-to="' + esc(a.name) + '">' + esc(m.pickA(a.name)) + '</button></li>';
        });
      });
      last.err = m.busyT(names, range(cIn.value, cOut.value)); last.block = true; last.busy = names;
      out.innerHTML = '<div class="qbusy"><p class="qbusy__h">' + esc(last.err) + '</p>' +
        (h ? '<p class="qbusy__k">' + m.busyAlt + '</p><ul>' + h + '</ul>' : '<p class="qbusy__k">' + m.busyNo + '</p>') +
        '<div class="qbusy__f">' + (taken.length < list.length ? '<button type="button" class="btn btn--secondary" data-drop>' + esc(m.drop(names)) + '</button>' : '') +
        '<a class="inline-link" href="naptar.html">' + m.cal + '</a></div></div>';
    };
    out.tabIndex = -1;
    out.addEventListener('click', function (e) {
      var b = e.target.closest('[data-swap], [data-drop]'); if (!b) return;
      if (b.hasAttribute('data-drop')) APTS.forEach(function (a) { if (busyFor(a.name, cIn.value, cOut.value)) Q.a[a.name].on = false; });
      else {
        var from = Q.a[b.getAttribute('data-swap')], to = Q.a[b.getAttribute('data-to')];
        to.on = true; to.adults = from.adults; to.kids = from.kids.slice(); from.on = false;
      }
      renderApts(); renderCalc(); out.focus({ preventScroll: true });
      if (out.getBoundingClientRect().top < 80) out.scrollIntoView({ block: 'start' });
    });
    // az apartmankártyán is látszik, ha a választott napokon foglalt
    var markBusy = function () {
      var ok = cIn.value && cOut.value && cOut.value > cIn.value;
      aptBox.querySelectorAll('[data-apt]').forEach(function (el) {
        var b = !!ok && busyFor(el.getAttribute('data-apt'), cIn.value, cOut.value), t = el.querySelector('.qapt__busy');
        el.classList.toggle('is-taken', b); t.textContent = b ? CT[lang()].tagBusy : '';
      });
    };
    // széles kijelzőn összegzés az űrlap mellett
    var sum = document.createElement('div'); sum.className = 'calc__sum'; sum.hidden = true;
    document.querySelector('.calc__contact').appendChild(sum);
    var sumFill = function () {
      var m = CT[lang()], l = chosen();
      sum.hidden = !last.total;
      if (!last.total) { sum.innerHTML = ''; return; }
      sum.innerHTML = '<p class="calc__sum-d">' + esc(range(cIn.value, cOut.value)) + '</p><ul>' +
        l.map(function (x) { return '<li><b>' + esc(x.name) + '</b><span>' + esc(who(x)) + ' · ' + m.nN(last.nights) + '</span></li>'; }).join('') +
        '</ul><p class="calc__sum-t"><span>' + m.grand + '</span><b>' + fmt(last.total) + '</b></p>';
    };
    // telefon: ragadós ársáv, amíg sem az eredmény, sem az űrlap alja nincs a képernyőn
    var bar = document.createElement('div'); bar.className = 'calcbar'; bar.hidden = true;
    bar.innerHTML = '<p><b></b><small></small></p><button type="button" class="btn btn--primary btn--solid"></button>';
    document.body.appendChild(bar);
    var barRaf = 0;
    var barPos = function () {
      barRaf = 0;
      var vh = window.innerHeight, box = document.getElementById('kalkulator').getBoundingClientRect(), o = out.getBoundingClientRect(), c = document.querySelector('.calc__contact').getBoundingClientRect(), hd = document.querySelector('.site-header');
      var on = narrow.matches && vh > 480 && (last.total > 0 || !!last.busy) && box.top < vh * 0.6 && c.top > vh - 72 && o.top > vh - 150 && !(hd && hd.classList.contains('is-open'));
      bar.hidden = !on;
    };
    var barSched = function () { if (!barRaf) barRaf = requestAnimationFrame(barPos); };
    ['scroll', 'resize'].forEach(function (ev) { window.addEventListener(ev, barSched, { passive: true }); });
    var barFill = function () {
      var m = CT[lang()], l = chosen();
      bar.querySelector('b').textContent = last.busy ? last.busy : fmt(last.total);
      bar.querySelector('small').textContent = last.busy ? m.busy : l.map(function (x) { return x.name; }).join(', ') + ' · ' + m.nN(last.nights);
      bar.querySelector('button').textContent = last.busy ? m.barBusy : m.bar;
      barSched();
    };
    bar.querySelector('button').addEventListener('click', function () {
      (last.busy ? out : document.querySelector('.calc__contact')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    if (narrow.addEventListener) narrow.addEventListener('change', function () { renderCalc(); });
    var compute = function () {
      var m = CT[lang()], list = chosen();
      last = { total: 0, nights: 0, err: '', block: false, sums: {}, saving: 0, early: 0 };
      var fail = function (t, block) { last.err = t; last.block = !!block; out.innerHTML = '<p class="calc__msg">' + esc(t) + '</p>'; };
      var nights = cIn.value && cOut.value && cOut.value > cIn.value ? nightsOf(cIn.value, cOut.value) : [];
      nOut.textContent = nights.length || '–';
      if (!loaded && !RATES.length) { out.innerHTML = '<p class="calc__msg">' + m.loading + '</p>'; return; }
      if (!cIn.value || !cOut.value) return fail(m.pick, 1);
      if (cOut.value <= cIn.value) return fail(m.order, 1);
      if (!list.length) return fail(m.none, 1);
      var t0 = lmToday();
      if (parse(cIn.value) < t0) return fail(m.past, 1);
      var over = list.filter(function (x) { return x.ad + x.kids.length > x.cap; });
      if (over.length) return fail(m.over(over[0].name, over[0].ad + over[0].kids.length, over[0].cap), 1);
      last.nights = nights.length;
      var res = list.map(function (x) { var s = { adults: x.ad, kids: x.kids }; return { x: x, p: priceApt(x.name, s, 'privat', nights), sz: szPrice(x.name, s, nights) }; });
      var miss = res.filter(function (r) { return r.p.missing.length; });
      if (miss.length) {
        var closed = miss[0].p.missing.some(function (d) { var mo = +d.slice(5, 7); return mo < 4 || mo > 10; });
        return fail(closed ? m.closed : m.offer, closed);
      }
      var minN = Math.max.apply(null, res.map(function (r) { return r.p.minN; }));
      if (nights.length < minN) return fail(m.min(minN), 1);
      // korai foglalási kedvezmény: a mai naptól az érkezésig eltelt napok alapján (CRM-mel azonos)
      var lead = Math.round((parse(cIn.value) - t0) / DAY);
      var ePct = lead >= R.e1d && R.e1p > 0 ? R.e1p : (lead >= R.e2d && R.e2p > 0 ? R.e2p : 0);
      // last minute: érkezés legkésőbb a jövő hét vasárnapján, júl–aug kivételével (a szabályt az oldal nem írja ki)
      var lmPct = !ePct && R.lmp > 0 && parse(cIn.value) <= lmEnd(t0) && nights.every(function (d) { return LM_SKIP.indexOf(+d.slice(5, 7)) < 0; }) ? +R.lmp : 0;
      var dPct = ePct || lmPct;
      var finalOf = function (sub) { return Math.floor((sub - (dPct ? sub * dPct / 100 : 0)) / 1000) * 1000; };
      // foglalt időpont: ár helyett szabad lehetőségek
      var taken = list.filter(function (x) { return busyFor(x.name, cIn.value, cOut.value); });
      if (taken.length) return showBusy(taken, list, nights, finalOf);
      var total = 0, rawP = 0, rawSz = 0, rows = '', guests = 0;
      res.forEach(function (r) {
        var p = r.p, sub = p.total;
        rawP += p.total; rawSz += r.sz.missing.length ? NaN : r.sz.total;
        guests += r.x.ad + r.x.kids.length;
        rows += '<tr class="qgrp"><th colspan="2">' + esc(r.x.name) + ' <span>' + esc(who(r.x)) + ' · ' + m.nN(nights.length) + '</span></th></tr>';
        p.order.forEach(function (k) { var l = p.lines[k]; rows += row(esc(l.label) + '<small>' + m.nN(l.n) + '</small>', l.sum ? fmt(l.sum) : '0'); });
        // végösszeg lefelé kerek ezresre; korai kedvezménynél a kerekítés a kedvezménybe olvad (egy kerek sor)
        var fin = finalOf(sub);
        if (dPct) rows += row(ePct ? m.early(ePct) : m.lm(lmPct), fmt(fin - sub), 'is-minus');
        else if (sub - fin >= 1) rows += row(m.round, fmt(fin - sub), 'is-minus');
        if (res.length > 1) rows += row(esc(r.x.name) + ' ' + m.total, fmt(fin), 'qsub'); // egy apartmannál a végösszeg ugyanez
        last.sums[r.x.name] = fin; total += fin;
      });
      last.total = total; last.early = ePct;
      // Szállás.hu ugyanerre (a valós Szállás.hu-árból, SZLIVE, kb. ezresre kerekítve); csak ha drágább, mint nálunk
      var szT = isFinite(rawSz) ? Math.round(rawSz * (ePct && R.eSz ? 1 - ePct / 100 : 1) / 1000) * 1000 : 0;
      var save = szT > total ? szT - total : 0;
      last.saving = save; last.sz = szT;
      // ha a megtakarítás eléri egy átlagos éjszaka árát: „mintha n éjszakát ingyen kapna”
      var freeN = save && nights.length ? Math.floor(save / (total / nights.length)) : 0;
      var ben = [];
      if (ePct) ben.push(m.earlyB(ePct, ePct === R.e1p ? R.e1d : R.e2d));
      ben.push(m.dep(fmt(Math.round(total * 0.2))), m.pay);
      var ifaP = 0; list.forEach(function (x) { ifaP += x.ad + x.kids.filter(function (a) { return a >= R.ifaAge; }).length; });
      var ifaT = ifaP * nights.length * R.ifa, petT = Q.pets * nights.length * R.pet, ons = '';
      if (R.ifa && ifaP) ons += '<li><span>' + m.ifa + '</span><span>' + m.ifaW(ifaP, nights.length, fmt(R.ifa)) + '</span><b>' + fmt(ifaT) + '</b></li>';
      if (R.pet && Q.pets) ons += '<li><span>' + m.pet + '</span><span>' + m.petW(Q.pets, nights.length, fmt(R.pet)) + '</span><b>' + fmt(petT) + '</b></li>';
      if (ifaT && petT) ons += '<li class="qons__t"><span>' + m.sum + '</span><span></span><b>' + fmt(ifaT + petT) + '</b></li>';
      var chips = BUSY ? list.map(function (x) { return '<span class="qchip is-free"><b>' + esc(x.name) + '</b> ' + m.free + '</span>'; }).join('') : '';
      if (ePct) chips += '<span class="qchip is-info"><b>' + m.earlyC(ePct) + '</b></span>';
      if (lmPct) chips += '<span class="qchip is-info"><b>' + m.lmC(lmPct) + '</b></span>';
      out.innerHTML =
        '<div class="qleft">' + (chips ? '<div class="qchips">' + chips + '</div>' : '') +
        '<div class="qres">' +
          (save >= 1000
            ? '<p class="qhead">' + m.cheaper(fmt(save)) + '</p>' +
              '<p class="qwas">' + m.szWas + ' <s>' + fmt(szT) + '</s></p>' +
              '<p class="calc__total">' + fmt(total) + ' <span class="qdir">' + m.direct + '</span></p>' +
              (freeN >= 1 ? '<p class="qfree">' + m.freeN(freeN) + '</p>' : '')
            : '<p class="calc__k">' + m.price + '</p><p class="calc__total">' + fmt(total) + '</p>') +
          '<p class="calc__detail">' + (res.length > 1 ? res.length + ' apartman · ' : '') + nights.length + m.night + ' · ' + guests + m.guest + '</p>' +
          '<ul class="calc__ben">' + ben.map(function (b) { return '<li>' + ICK + '<span>' + esc(b) + '</span></li>'; }).join('') + '</ul>' +
        '</div></div>' +
        '<div class="qright"><details class="qdet"' + (detOpen || !narrow.matches ? ' open' : '') + '><summary>' + m.det + '</summary><table class="qtab"><tbody>' + rows + '<tr class="qtot"><td>' + m.grand + '</td><td>' + fmt(total) + '</td></tr></tbody></table></details>' +
        (ons ? '<div class="qons"><p>' + m.onsite + '</p><ul>' + ons + '</ul></div>' : '') + '</div>';
      if (lang() !== 'hu') out.querySelector('.calc__detail').textContent = (res.length > 1 ? res.length + (lang() === 'de' ? ' Apartments · ' : ' apartments · ') : '') + nights.length + m.night + ' · ' + guests + m.guest;
    };

    // az Üzenet mező a kalkulátor adataiból magától megfogalmazódik; ha a vendég átírja, onnantól nem írjuk felül
    var fMsg = document.getElementById('f-message'), msgDirty = false, autoMsg = '';
    var fitMsg = function () { if (!fMsg) return; fMsg.style.height = 'auto'; fMsg.style.height = (fMsg.scrollHeight + 2) + 'px'; };
    if (fMsg) fMsg.addEventListener('input', function () { msgDirty = fMsg.value.trim() !== '' && fMsg.value !== autoMsg; fitMsg(); });
    var MON = { hu: ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'],
      en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] };
    var range = function (a, b) {
      var x = parse(a), y = parse(b), sy = x.getFullYear() === y.getFullYear(), sm = sy && x.getMonth() === y.getMonth();
      if (lang() === 'en') {
        var E = function (d, mm, yr) { return d.getDate() + (mm ? ' ' + MON.en[d.getMonth()] : '') + (yr ? ' ' + d.getFullYear() : ''); };
        return sm ? x.getDate() + '–' + E(y, 1, 1) : E(x, 1, !sy) + ' – ' + E(y, 1, 1);
      }
      if (lang() === 'de') {
        var Gd = function (d, mm, yr) { return d.getDate() + '.' + (mm ? ' ' + MON.de[d.getMonth()] : '') + (yr ? ' ' + d.getFullYear() : ''); };
        return sm ? x.getDate() + '.–' + Gd(y, 1, 1) : Gd(x, 1, !sy) + ' – ' + Gd(y, 1, 1);
      }
      var H = function (d, yr, mm) { return (yr ? d.getFullYear() + '. ' : '') + (mm ? MON.hu[d.getMonth()] + ' ' : '') + d.getDate(); };
      return sm ? H(x, 1, 1) + '–' + y.getDate() + '.' : H(x, 1, 1) + '. – ' + H(y, !sy, 1) + '.';
    };
    var andList = function (a, w) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + w + a[a.length - 1]; };
    var who = function (x) {
      var L = lang(), en = L === 'en', de = L === 'de', ages = x.kids.slice().sort(function (p, q) { return p - q; });
      var t = x.ad + (de ? (x.ad === 1 ? ' Erwachsener' : ' Erwachsene') : en ? (x.ad === 1 ? ' adult' : ' adults') : ' felnőtt');
      if (ages.length) t += ', ' + ages.length + (de ? (ages.length === 1 ? ' Kind (' : ' Kinder (') + andList(ages, ' und ') + ' Jahre)' : en ? (ages.length === 1 ? ' child (aged ' : ' children (aged ') + andList(ages, ' and ') + ')' : ' gyermek (' + andList(ages, ' és ') + ' éves)');
      return t;
    };
    var writeMsg = function () {
      if (!fMsg || msgDirty) return;
      var L = lang(), list = chosen(), t = '';
      if (list.length && cIn.value && cOut.value && cOut.value > cIn.value && !last.block) {
        var n = nightsOf(cIn.value, cOut.value).length;
        var apts = list.map(function (x) { return x.name + (L === 'en' ? ' apartment: ' : L === 'de' ? ' Apartment: ' : ' apartman: ') + who(x) + (last.total && list.length > 1 ? ' – ' + fmt(last.sums[x.name]) : ''); });
        var pets = Q.pets ? [(L === 'en' ? 'Pets: ' : L === 'de' ? 'Haustiere: ' : 'Kisállat: ') + Q.pets] : [];
        if (L === 'en') {
          t = ['I would like to enquire about the following stay:', '', 'Dates: ' + range(cIn.value, cOut.value) + ' (' + n + ' nights)'].concat(apts, pets)
            .concat(['Estimated price: ' + (last.total ? fmt(last.total) : 'please send an offer')].concat(last.saving ? [CT[L].msgSz + fmt(last.sz)] : []).concat(['', BUSY ? CT[L].ask : 'Could you let me know whether these dates are available?'])).join('\n');
        } else if (L === 'de') {
          t = ['Ich möchte mich nach folgendem Aufenthalt erkundigen:', '', 'Zeitraum: ' + range(cIn.value, cOut.value) + ' (' + n + ' Nächte)'].concat(apts, pets)
            .concat(['Geschätzter Preis: ' + (last.total ? fmt(last.total) : 'bitte senden Sie mir ein Angebot')].concat(last.saving ? [CT[L].msgSz + fmt(last.sz)] : []).concat(['', BUSY ? CT[L].ask : 'Bitte teilen Sie mir mit, ob die Termine frei sind.'])).join('\n');
        } else {
          t = ['Az alábbi időpontra szeretnék érdeklődni:', '', 'Időszak: ' + range(cIn.value, cOut.value) + ' (' + n + ' éjszaka)'].concat(apts, pets)
            .concat(['Becsült szállásdíj: ' + (last.total ? fmt(last.total) : 'ajánlatban kérem')].concat(last.saving ? [CT[L].msgSz + fmt(last.sz)] : []).concat(['', BUSY ? CT[L].ask : 'Kérem, jelezzék, hogy szabad-e az időpont.'])).join('\n');
        }
      }
      autoMsg = t.replace(/ /g, ' ');
      fMsg.value = autoMsg;
      fitMsg();
    };

    // ártábla és szabály-szöveg az élő adatból (fejenkénti ár = a 2 fős alapár fele)
    var fillTable = function () {
      var tb = document.getElementById('ptable'); if (!tb || !RATES.length) return;
      var yr = RATES.filter(function (b) { return b.ch === 'privat'; }).map(function (b) { return +b.from.slice(0, 4); }).sort()[0];
      tb.querySelectorAll('tr[data-m]').forEach(function (tr) {
        var d = yr + '-' + String(tr.getAttribute('data-m')).padStart(2, '0') + '-15', any = false;
        tr.querySelectorAll('td[data-apt]').forEach(function (td) {
          var b = bandFor(td.getAttribute('data-apt'), 'privat', d);
          if (b) { any = true; td.textContent = fmt(b.price / R.base).replace(/ ?(Ft|HUF) ?/, ''); }
        });
        tr.hidden = !any;
      });
    };

    renderCalc = function () { compute(); writeMsg(); markBusy(); sumFill(); barFill(); };
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    cIn.min = cOut.min = today.toISOString().slice(0, 10);
    cIn.addEventListener('change', function () {
      if (cIn.value) { var y = parse(cIn.value); y.setDate(y.getDate() + 1); cOut.min = iso(y); }
      if (cIn.value && (!cOut.value || cOut.value <= cIn.value)) { var x = parse(cIn.value); x.setDate(x.getDate() + 2); cOut.value = iso(x); }
      renderCalc();
    });
    cOut.addEventListener('change', renderCalc);
    renderApts(); renderCalc();
    var prefill = function (apt, a, d) {
      if (!Q.a[apt] || !/^\d{4}-\d\d-\d\d$/.test(a) || !/^\d{4}-\d\d-\d\d$/.test(d) || d <= a) return false;
      APTS.forEach(function (x) { Q.a[x.name].on = x.name === apt; });
      Q.a[apt].adults = 2; Q.a[apt].kids = [];
      cIn.value = a; cOut.value = d; var y = parse(a); y.setDate(y.getDate() + 1); cOut.min = iso(y);
      renderApts(); renderCalc(); return true;
    };
    window.holdudvarPrefill = prefill;
    (function () { var q = new URLSearchParams(location.search); var ap = q.get('apt'); if (!ap || !Q.a[ap]) return;
      // dátum nélkül (apartmanoldalról érkezve) csak az apartman van kijelölve
      if (!prefill(ap, q.get('arr') || '', q.get('dep') || '')) { Q.a[ap].on = true; renderApts(); renderCalc(); } })();
    new MutationObserver(function () { renderApts(); renderCalc(); }).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    document.querySelectorAll('a[data-apt]').forEach(function (l) {
      l.addEventListener('click', function () {
        APTS.forEach(function (a) { Q.a[a.name].on = a.name === l.getAttribute('data-apt'); });
        renderApts(); renderCalc();
      });
    });
    // élő árak a CRM-ből; hiba esetén a beépített tartalék marad
    if (PCFG && window.fetch) {
      var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
      fetch(PCFG.url + '/rest/v1/rpc/public_prices', {
        method: 'POST', signal: ctl ? ctl.signal : undefined,
        headers: { apikey: PCFG.key, Authorization: 'Bearer ' + PCFG.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_tenant: PCFG.tenant })
      }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { clearTimeout(to); if (d && Array.isArray(d.rates) && d.rates.length) { useData(d); fillTable(); renderApts(); renderCalc(); } })
        .catch(function () { clearTimeout(to); })
        .then(function () { loaded = true; });
      fetch(PCFG.url + '/rest/v1/rpc/public_availability', {
        method: 'POST', headers: { apikey: PCFG.key, Authorization: 'Bearer ' + PCFG.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_tenant: PCFG.tenant })
      }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (rows) { if (Array.isArray(rows)) { BUSY = rows; renderCalc(); } }).catch(function () {});
    } else loaded = true;
    loaded = true;
    window.holdudvarCalc = function () {
      return { list: chosen(), pets: Q.pets, arrive: cIn.value, depart: cOut.value, nights: last.nights, total: last.total, err: last.err, block: last.block };
    };
  }

  /* ---- térkép: csak kattintásra töltődik be (adatkezelési tájékoztató 4. pont) ---- */
  document.querySelectorAll('[data-map]').forEach(function (box) {
    var btn = box.querySelector('[data-map-load]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = box.getAttribute('data-map-src');
      f.title = box.getAttribute('data-map-title') || '';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      box.innerHTML = '';
      box.appendChild(f);
    });
  });

  /* ---- érdeklődés a kalkulátorból ---- */
  var form = document.getElementById('kalkulator');
  var MSG = {
    hu: {
      ok: 'Köszönjük, megkaptuk az érdeklődését. Hamarosan válaszolunk a megadott e-mail-címre.',
      okHold: 'Köszönjük! Az időpontot fenntartjuk Önnek, a határidőt a levélben találja. A részleteket és a foglaló utalási adatait elküldtük a megadott e-mail-címre.',
      okAuto: 'Köszönjük! A kért időpont jelenleg szabad. A részleteket és a foglaló utalási adatait elküldtük a megadott e-mail-címre.',
      sending: 'Küldés…',
      name: 'Kérjük, adja meg a nevét.',
      email: 'Kérjük, adjon meg egy érvényes e-mail-címet.',
      dates: 'Kérjük, válassza ki az érkezés és a távozás napját.',
      apt: 'Kérjük, válasszon legalább egy apartmant.',
      consent: 'Az elküldéshez el kell fogadnia az adatkezelést.',
      sum: 'Kérjük, javítsa a megjelölt mezőket.',
      sent: 'Megnyitottuk a levelezőjét az előre kitöltött üzenettel, kérjük, küldje el. Ha nem nyílt meg, másolja ki a szöveget, vagy nyissa meg Gmailben:',
    },
    de: {
      ok: 'Vielen Dank, wir haben Ihre Anfrage erhalten. Wir antworten Ihnen in Kürze an die angegebene E-Mail-Adresse.',
      okHold: 'Vielen Dank! Wir halten den Zeitraum für Sie frei, die Frist finden Sie in der E-Mail. Die Details und die Angaben zur Anzahlung haben wir an Ihre E-Mail-Adresse gesendet.',
      okAuto: 'Vielen Dank! Ihr Zeitraum ist derzeit frei. Die Details und die Angaben zur Anzahlung haben wir an Ihre E-Mail-Adresse gesendet.',
      sending: 'Wird gesendet…',
      name: 'Bitte geben Sie Ihren Namen ein.',
      email: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      dates: 'Bitte wählen Sie An- und Abreisetag.',
      apt: 'Bitte wählen Sie mindestens ein Apartment.',
      consent: 'Zum Senden müssen Sie der Datenverarbeitung zustimmen.',
      sum: 'Bitte korrigieren Sie die markierten Felder.',
      sent: 'Wir haben Ihre E-Mail-App mit der vorausgefüllten Nachricht geöffnet, bitte senden Sie sie ab. Falls sie sich nicht geöffnet hat, kopieren Sie den Text oder öffnen Sie ihn in Gmail:',
    },
    en: {
      ok: 'Thank you, we have received your request. We will reply to the e-mail address you gave us shortly.',
      okHold: 'Thank you! We are holding your dates for you; the deadline is in the e-mail. We have sent the details and the deposit payment information to your e-mail address.',
      okAuto: 'Thank you! Your dates are currently available. We have sent the details and the deposit payment information to your e-mail address.',
      sending: 'Sending…',
      name: 'Please enter your name.',
      email: 'Please enter a valid e-mail address.',
      dates: 'Please choose your arrival and departure dates.',
      apt: 'Please choose at least one apartment.',
      consent: 'Please accept the data processing to send your request.',
      sum: 'Please correct the marked fields.',
      sent: 'We opened your e-mail app with the message prefilled, please send it. If it did not open, copy the text or open it in Gmail:',
    }
  };
  function setErr(id, text) {
    var f = document.getElementById(id), e = document.getElementById(id + '-err');
    if (!f || !e) return;
    e.textContent = text || '';
    if (text) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
  }
  function clearErrors() {
    if (!form) return;
    ['f-name', 'f-email', 'f-consent'].forEach(function (id) { setErr(id, ''); });
    var st = document.getElementById('f-status'); if (st) { st.textContent = ''; st.classList.remove('is-ok'); }
  }
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var m = MSG[lang()], bad = [], st = document.getElementById('f-status');
      var v = function (id) { return (document.getElementById(id).value || '').trim(); };
      var c = window.holdudvarCalc ? window.holdudvarCalc() : { list: [] };
      clearErrors();
      if (!v('f-name')) { setErr('f-name', m.name); bad.push('f-name'); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('f-email'))) { setErr('f-email', m.email); bad.push('f-email'); }
      if (!document.getElementById('f-consent').checked) { setErr('f-consent', m.consent); bad.push('f-consent'); }
      var calcErr = !c.list.length ? m.apt : (!c.arrive || !c.depart || c.depart <= c.arrive) ? m.dates : (c.block ? c.err : '');
      if (calcErr) bad.unshift(!c.list.length ? (document.querySelector('#c-apts input') || {}).id || 'c-arrive' : (c.arrive && c.depart && c.depart > c.arrive && c.err ? 'c-depart' : 'c-arrive'));
      if (bad.length) {
        st.textContent = calcErr ? calcErr + ' ' + m.sum : m.sum;
        document.getElementById(bad[0]).focus();
        bad.forEach(function (id) {
          var el = document.getElementById(id), box = el.closest('.field, .check') || el;
          box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
          box.addEventListener('animationend', function () { box.classList.remove('shake'); }, { once: true });
        });
        return;
      }
      // Gépi feldolgozáshoz: a kulcsok nyelvtől függetlenül mindig ugyanazok,
      // soronként egy „Kulcs: érték”, dátum ÉÉÉÉ-HH-NN, összeg szóköz nélkül.
      var nights = c.nights || Math.round((new Date(c.depart) - new Date(c.arrive)) / 864e5);
      var L = lang(), en = L === 'en', de = L === 'de';
      var rows = [
        de ? 'Sehr geehrtes Holdudvar-Team,' : en ? 'Dear Holdudvar Guesthouse,' : 'Kedves Holdudvar Vendégház!',
        '',
        v('f-message') || (de ? 'Ich möchte mich nach folgendem Aufenthalt erkundigen.' : en ? 'I would like to enquire about the following stay.' : 'Az alábbi időpontra szeretnék érdeklődni.'),
        '',
        (de ? 'Mit freundlichen Grüßen,' : en ? 'Kind regards,' : 'Üdvözlettel:'),
        v('f-name'),
        '',
        '=== FOGLALASI ERDEKLODES ===',
        'Érkezés / Arrival: ' + c.arrive,
        'Távozás / Departure: ' + c.depart,
        'Éjszakák / Nights: ' + nights
      ];
      c.list.forEach(function (x, i) {
        rows.push(
          'Apartman ' + (i + 1) + ' / Apartment ' + (i + 1) + ': ' + x.name,
          'Apartman ' + (i + 1) + ' felnőtt / adults: ' + x.ad,
          'Apartman ' + (i + 1) + ' gyermekek életkora / children ages: ' + (x.kids.length ? x.kids.slice().sort(function (p, q) { return p - q; }).join(', ') : '-')
        );
      });
      rows.push(
        'Vendégek összesen / Guests total: ' + c.list.reduce(function (s, x) { return s + x.ad + x.kids.length; }, 0),
        'Kisállat / Pets: ' + (c.pets || 0),
        'Becsült szállásdíj Ft / Estimated price HUF: ' + (c.total ? c.total : 'ajánlatban / on request'),
        'Név / Name: ' + v('f-name'),
        'E-mail: ' + v('f-email'),
        'Nyelv / Language: ' + lang(),
        '=== VEGE ==='
      );
      var body = rows.join('\n');
      var subj = 'Foglalási érdeklődés: ' + v('f-name') + ' | ' + c.arrive + ' – ' + c.depart + ' | ' + c.list.map(function (x) { return x.name; }).join(', ');
      window.holdudvarLastMail = { subject: subj, body: body };
      var fb = document.getElementById('f-fallback'), gm = document.getElementById('f-gmail');
      var viaMail = function () {
        (window.holdudvarOpenMail || function (u) { window.location.href = u; })('mailto:' + EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body));
        st.textContent = m.sent; st.classList.add('is-ok');
        // mentőút, ha a gépen nincs levelezőprogram: másolás vagy Gmail
        if (fb && gm) {
          gm.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(EMAIL) + '&su=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
          fb.hidden = false;
        }
      };
      var hp = document.getElementById('f-website');
      if (!FORM_URL || !window.fetch) return viaMail();
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      st.textContent = m.sending;
      fetch(FORM_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name: v('f-name'), email: v('f-email'), subject: subj, body: body, lang: L, website: hp ? hp.value : '', calc: { arrive: c.arrive, depart: c.depart, pets: c.pets, list: (c.list || []).map(function (x) { return { name: x.name, ad: x.ad, kids: x.kids }; }) } }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || 'fail');
          st.textContent = d.hold ? m.okHold : d.auto ? m.okAuto : m.ok; st.classList.add('is-ok');
          if (fb) fb.hidden = true;
        })
        .catch(function () { viaMail(); })
        .then(function () { if (btn) btn.disabled = false; });
    });
    // a mezők hibaüzenete eltűnik, amint a vendég javította
    ['f-name', 'f-email'].forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) setErr(id, ''); }); });
    var cs = document.getElementById('f-consent'); if (cs) cs.addEventListener('change', function () { if (cs.checked) setErr('f-consent', ''); });
    var cp = document.getElementById('f-copy');
    if (cp) cp.addEventListener('click', function () {
      var mail = window.holdudvarLastMail, st = document.getElementById('f-status'), L = lang(), en = L === 'en', de = L === 'de';
      if (!mail) return;
      var NL = String.fromCharCode(10);
      var txt = (de ? 'An: ' : en ? 'To: ' : 'Címzett: ') + EMAIL + NL + (de ? 'Betreff: ' : en ? 'Subject: ' : 'Tárgy: ') + mail.subject + NL + NL + mail.body;
      var done = function () { st.textContent = de ? 'Kopiert. Fügen Sie den Text in eine neue E-Mail an ' + EMAIL + ' ein.' : en ? 'Copied. Paste it into a new e-mail to ' + EMAIL + '.' : 'Kimásoltuk. Illessze be egy új levélbe, címzett: ' + EMAIL + '.'; };
      var legacy = function () { var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, legacy); else legacy();
    });
  }
  /* ---- vélemények: lapozható (asztalon/tableten), mobilon marad a lapozható sáv ---- */
  (function () {
    var list = document.querySelector('.reviews__list');
    if (!list) return;
    var cards = Array.prototype.slice.call(list.querySelectorAll('.review'));
    var mq = window.matchMedia('(min-width: 601px)');
    var T = { hu: { prev: 'Előző vélemények', next: 'Következő vélemények', of: ' / ', more: 'Tovább olvasom', less: 'Kevesebb' }, en: { prev: 'Previous reviews', next: 'Next reviews', of: ' / ', more: 'Read more', less: 'Show less' }, de: { prev: 'Vorherige Bewertungen', next: 'Weitere Bewertungen', of: ' / ', more: 'Weiterlesen', less: 'Weniger' } };
    var pager = document.createElement('div'); pager.className = 'reviews__pager';
    pager.innerHTML = '<p class="reviews__count" aria-live="polite"></p><div class="reviews__btns"><button type="button" class="rv-btn" data-d="-1"><span aria-hidden="true">←</span></button><button type="button" class="rv-btn" data-d="1"><span aria-hidden="true">→</span></button></div>';
    list.parentNode.appendChild(pager);
    var cnt = pager.querySelector('.reviews__count'), bPrev = pager.querySelector('[data-d="-1"]'), bNext = pager.querySelector('[data-d="1"]');
    var size = 3, page = 0, pages = 3, busy = false;
    // egyforma kártyák: a hosszú idézet pár sorra vágva, gombbal lenyitható (JS nélkül a teljes szöveg látszik)
    list.classList.add('is-clamp');
    var more = cards.map(function (c, i) {
      var q = c.querySelector('blockquote'), b = document.createElement('button');
      q.id = q.id || 'velemeny-' + (i + 1);
      b.type = 'button'; b.className = 'review__more'; b.setAttribute('aria-controls', q.id); b.setAttribute('aria-expanded', 'false');
      q.parentNode.insertBefore(b, q.nextSibling);
      b.addEventListener('click', function () { setOpen(i, b.getAttribute('aria-expanded') !== 'true'); rowFit(); });
      return b;
    });
    var setOpen = function (i, open) {
      cards[i].classList.toggle('is-open', open);
      more[i].setAttribute('aria-expanded', open ? 'true' : 'false');
      more[i].textContent = T[lang()][open ? 'less' : 'more'];
    };
    var closeAll = function () { cards.forEach(function (c, i) { setOpen(i, false); }); };
    // a gomb csak ott látszik, ahol tényleg van levágott szöveg (a helye mindenhol megmarad)
    var needMore = function () {
      cards.forEach(function (c, i) {
        if (c.hidden || c.classList.contains('is-open')) return;
        var t = c.querySelector('blockquote p'); more[i].classList.toggle('is-off', t.scrollHeight <= t.clientHeight + 2);
      });
    };
    var perPage = function () { return window.matchMedia('(min-width: 961px)').matches ? 3 : 2; };
    var label = function () {
      var t = T[lang()];
      bPrev.setAttribute('aria-label', t.prev); bNext.setAttribute('aria-label', t.next);
      cnt.textContent = (page + 1) + t.of + pages;
      bPrev.disabled = page === 0; bNext.disabled = page === pages - 1;
      more.forEach(function (b) { b.textContent = t[b.getAttribute('aria-expanded') === 'true' ? 'less' : 'more']; });
    };
    var show = function () {
      cards.forEach(function (c, i) { c.hidden = !(i >= page * size && i < (page + 1) * size); });
      label(); needMore();
    };
    var fit = function () {
      list.style.minHeight = '';
      var max = 0, keep = page;
      for (var p = 0; p < pages; p++) { page = p; show(); max = Math.max(max, list.offsetHeight); }
      page = keep; show(); list.style.minHeight = max + 'px';
    };
    var on = function () {
      size = perPage(); pages = Math.ceil(cards.length / size); page = Math.min(page, pages - 1);
      list.classList.add('is-paged'); pager.hidden = false; fit();
    };
    var off = function () {
      list.classList.remove('is-paged'); pager.hidden = true; list.style.minHeight = '';
      cards.forEach(function (c) { c.hidden = false; });
      label(); needMore();
    };
    // telefonon: a sáv magassága az éppen látszó kártyáéhoz igazodik (nincs üres köz a rövid vélemények alatt)
    var rowFit = function () {
      if (mq.matches) { list.style.height = ''; return; }
      var cs = getComputedStyle(list), lr = list.getBoundingClientRect().left + (parseFloat(cs.paddingLeft) || 0), best = null, bd = 1e9;
      cards.forEach(function (c) { var d = Math.abs(c.getBoundingClientRect().left - lr); if (d < bd) { bd = d; best = c; } });
      if (best) list.style.height = (best.offsetHeight + (parseFloat(cs.paddingBottom) || 0)) + 'px';
    };
    var rf = 0;
    list.addEventListener('scroll', function () { cancelAnimationFrame(rf); rf = requestAnimationFrame(rowFit); }, { passive: true });
    window.addEventListener('load', rowFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { needMore(); rowFit(); });
    list.addEventListener('toggle', rowFit, true);
    var setup = function () { if (mq.matches) on(); else off(); rowFit(); };
    var go = function (d) {
      var n = page + d; if (busy || n < 0 || n >= pages) return;
      busy = true; list.classList.add('is-fading');
      setTimeout(function () { page = n; closeAll(); show(); list.classList.remove('is-fading'); busy = false; }, 260);
    };
    pager.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) go(+b.getAttribute('data-d')); });
    var rt, lastW = innerWidth; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (innerWidth === lastW) return; lastW = innerWidth; closeAll(); setup(); }, 150); });
    new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    setup();
  })();
  /* ---- #kérdés-azonosító a címben: a hozzá tartozó kérdés kinyílik ---- */
  var openHash = function () {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') { el.open = true; setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 50); }
  };
  openHash(); window.addEventListener('hashchange', openHash);
  /* ---- Last minute: szabad időpontok a jövő hét végéig (júl–aug kivételével), kedvezményes áron ----
     Magától áll össze a CRM nyilvános árából (public_prices) és foglaltságából (public_availability).
     Ha nincs ilyen időpont (szezonon kívül, telt ház), sem a fejléc-gomb, sem a sáv nem jelenik meg. */
  (function () {
    var CFG = { url: 'https://kjakdcqnntsmfjexxjmv.supabase.co', key: 'sb_publishable_0axSE8uZjF9ZYWioi_o_uA_3SjiZWT8', tenant: '764e2e8e-ca89-532d-a211-e6f586dc092c' };
    if (!window.fetch || !window.Promise) return;
    var sec = document.getElementById('lastminute'), listEl = sec && sec.querySelector('[data-lm-list]');
    var onIndex = !!document.getElementById('kalkulator');
    var post = function (fn) {
      return fetch(CFG.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_tenant: CFG.tenant }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    };
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var isoD = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
    var T = {
      hu: { btn: 'Last minute', book: 'Lefoglalom', n: function (n) { return n + ' éj, 2 főre'; }, from2: 'már 2 éjtől', between: ' között', save: function (x) { return 'Ön ' + x + '-ot spórol'; },
        days: ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'], mon: ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'] },
      en: { btn: 'Last minute', book: 'Book now', n: function (n) { return n + ' nights, 2 guests'; }, from2: 'from 2 nights', between: '', save: function (x) { return 'You save ' + x; },
        days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], mon: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
      de: { btn: 'Last Minute', book: 'Jetzt buchen', n: function (n) { return n + ' Nächte, 2 Personen'; }, from2: 'ab 2 Nächten', between: '', save: function (x) { return 'Sie sparen ' + x; },
        days: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], mon: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'] }
    };
    var money = function (n) {
      var L = lang(), t = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L === 'en' ? ',' : L === 'de' ? '.' : '\u00a0');
      return L === 'en' ? 'HUF\u00a0' + t : L === 'de' ? t + '\u00a0HUF' : t + '\u00a0Ft';
    };
    var span = function (a, b) { // a = érkezés, b = távozás napja
      var L = lang(), M = T[L].mon, same = a.getMonth() === b.getMonth();
      if (L === 'en') return same ? a.getDate() + '–' + b.getDate() + ' ' + M[a.getMonth()] : a.getDate() + ' ' + M[a.getMonth()] + ' – ' + b.getDate() + ' ' + M[b.getMonth()];
      if (L === 'de') return same ? a.getDate() + '.–' + b.getDate() + '. ' + M[a.getMonth()] : a.getDate() + '. ' + M[a.getMonth()] + ' – ' + b.getDate() + '. ' + M[b.getMonth()];
      return same ? M[a.getMonth()] + ' ' + a.getDate() + '–' + b.getDate() + '.' : M[a.getMonth()] + ' ' + a.getDate() + '. – ' + M[b.getMonth()] + ' ' + b.getDate() + '.';
    };
    var slots = [], runs = [], pct = 0;
    var LM_IMG = { 'Telihold': ['telihold-terasz', 'telihold-nappali'], 'Félhold': ['felhold-nappali', 'felhold-etkezo'], 'Holdfény': ['holdfeny-nappali', 'holdfeny-nappali2'] };
    var imgBase = (function () { var sc = document.querySelector('script[src*="site.js"]'); try { return new URL('img/', sc.src).href; } catch (e) { return 'assets/img/'; } })();
    function build(prices, busy) {
      pct = +((prices.rules || {}).lmp) || 0;
      slots = []; runs = [];
      if (pct <= 0) return;
      var mo = lmToday().getMonth() + 1; if (!LM_Q && (mo < 4 || mo > 10)) return;
      var t0 = lmToday(); if (!LM_Q && new Date().getHours() >= 18) t0 = addD(t0, 1);
      var end = lmEnd(lmToday());
      (prices.apartments || []).forEach(function (a) {
        var band = function (d) { var k = isoD(d); var r = null; (prices.rates || []).forEach(function (b) { if (b.apartment === a.name && b.channel === 'privat' && String(b.from).slice(0, 10) <= k && k <= String(b.to).slice(0, 10)) r = b; }); return r; };
        var isBusy = function (d) { var k = isoD(d); return (busy || []).some(function (b) { return b.apartment === a.name && b.arrival <= k && k < b.departure; }); };
        var run = [];
        var flush = function () {
          if (run.length) {
            var minN = Math.max.apply(null, run.map(function (x) { return +x.b.minNights || 1; }));
            if (run.length >= Math.max(2, minN)) {
              runs.push({ apt: a.name, a: isoD(run[0].d), end: isoD(addD(run[run.length - 1].d, 1)), minN: Math.max(2, minN) });
              var long = run.length > 4, n = long ? Math.max(2, minN) : run.length, sum = 0;
              for (var i = 0; i < n; i++) sum += +run[i].b.price;
              slots.push({ apt: a.name, a: run[0].d, d: addD(run[0].d, n), runEnd: addD(run[run.length - 1].d, 1), long: long, n: n,
                full: sum, price: Math.floor(sum * (1 - pct / 100) / 1000) * 1000 });
            }
          }
          run = [];
        };
        for (var d = new Date(t0); d <= end; d = addD(d, 1)) {
          var b = band(d);
          if (b && LM_SKIP.indexOf(d.getMonth() + 1) < 0 && !isBusy(d)) run.push({ d: new Date(d), b: b }); else flush();
        }
        flush();
      });
      slots.sort(function (x, y) { return x.a - y.a; });
      slots = slots.slice(0, 6);
    }
    function href(s) {
      var q = 'apt=' + encodeURIComponent(s.apt) + '&arr=' + isoD(s.a) + '&dep=' + isoD(s.d);
      if (LM_Q) q += '&' + LM_Q[0].slice(1);
      return 'index.html?' + q + '#kalkulator';
    }
    function render() {
      var m = T[lang()];
      var btn = document.querySelector('.lm-btn');
      if (!slots.length) { if (btn) btn.remove(); if (sec) sec.hidden = true; return; }
      if (!btn) {
        var tools = document.querySelector('.site-header .tools'); if (!tools) return;
        btn = document.createElement('a'); btn.className = 'lm-btn';
        tools.insertBefore(btn, tools.firstChild);
      }
      btn.href = sec ? '#lastminute' : 'index.html#lastminute';
      btn.innerHTML = '<span class="lm-btn__dot" aria-hidden="true"></span>' + m.btn;
      if (!sec || !listEl) return;
      var seen = {};
      listEl.innerHTML = slots.map(function (s, i) {
        var w = s.long ? m.from2 : m.days[s.a.getDay()] + '–' + m.days[s.d.getDay()];
        var k = seen[s.apt] = (seen[s.apt] || 0) + 1, pics = LM_IMG[s.apt], img = pics && pics[(k - 1) % pics.length];
        return '<a class="lm-card" href="' + href(s) + '" data-lm="' + i + '">' +
          '<span class="lm-card__media">' + (img ? '<img src="' + imgBase + img + '-800.webp" srcset="' + imgBase + img + '-480.webp 480w, ' + imgBase + img + '-800.webp 800w" sizes="(max-width: 720px) 80vw, 400px" alt="" loading="lazy" decoding="async">' : '') +
            '<span class="lm-card__badge">−' + pct + '%</span></span>' +
          '<span class="lm-card__body">' +
            '<span class="lm-card__apt">' + s.apt + '</span>' +
            '<span class="lm-card__date">' + span(s.a, s.long ? s.runEnd : s.d) + (s.long ? m.between : '') + '</span>' +
            '<span class="lm-card__meta">' + w + ' · ' + m.n(s.n) + '</span>' +
            '<span class="lm-card__price"><span class="lm-card__now">' + money(s.price) + '</span><s>' + money(s.full) + '</s></span>' +
            '<span class="lm-card__save">' + m.save(money(Math.round(s.full - s.price))) + '</span>' +
            '<span class="btn btn--primary btn--solid lm-card__go">' + m.book + '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
          '</span>' +
        '</a>';
      }).join('');
      sec.hidden = false;
    }
    if (listEl) listEl.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lm]'); if (!a || !onIndex || !window.holdudvarPrefill) return;
      var s = slots[+a.getAttribute('data-lm')];
      if (window.holdudvarPrefill(s.apt, isoD(s.a), isoD(s.d))) { e.preventDefault(); document.getElementById('kalkulator').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
    });
    Promise.all([post('public_prices'), post('public_availability')])
      .then(function (r) {
        build(r[0] || {}, Array.isArray(r[1]) ? r[1] : []); render();
        // a naptár oldal (availability.js) ebből jelöli a last minute napokat
        window.holdudvarLM = { pct: pct, runs: runs, href: function (apt, a, d) { return href({ apt: apt, a: new Date(a + 'T00:00:00'), d: new Date(d + 'T00:00:00') }); } };
        document.dispatchEvent(new Event('holdudvar:lm'));
      })
      .catch(function () {});
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  })();

})();


/* ---- Környék-térkép: nagyítás, mozgatás, szűrés, lista ↔ pötty összekapcsolás ---- */
(function () {
  var fig = document.querySelector('.near-map');
  if (!fig) return;
  var svg = fig.querySelector('.nm-frame > svg');
  var num = function (a) { return svg.getAttribute(a).split(' ').map(Number); };
  var full = num('data-full'), ib = num('data-ib'), home = num('data-home');
  var pins = [].slice.call(svg.querySelectorAll('.nm-pin'));
  var leaders = svg.querySelector('.nm-leaders');
  var tip = svg.querySelector('.nm-tip'), tipText = tip.querySelector('text'), tipRect = tip.querySelector('rect');
  var cx, cy, k, k0, kmax, kmin, cw = 0, ch = 0, ready = false;
  pins.forEach(function (p) { p._x0 = +p.getAttribute('data-x'); p._y0 = +p.getAttribute('data-y'); });

  function measure() { var r = svg.getBoundingClientRect(); cw = r.width; ch = r.height; return cw > 0 && ch > 0; }
  function fit(b) {
    k = Math.min(Math.max((b[2] - b[0]) / cw, (b[3] - b[1]) / ch), kmax); cx = (b[0] + b[2]) / 2; cy = (b[1] + b[3]) / 2;
    // keskeny kijelzőn nem fér ki minden: a ház (és felirata) maradjon a képben, a jobb szélétől legalább 30%-ra
    cx = Math.max(cx, home[0] - 0.2 * cw * k);
  }
  function limits() { kmax = Math.min(full[2] / cw, full[3] / ch); kmin = kmax / 14; }
  function clampView() {
    k = Math.min(Math.max(k, kmin), kmax);
    var hw = cw * k / 2, hh = ch * k / 2;
    cx = full[2] <= 2 * hw ? full[2] / 2 : Math.min(Math.max(cx, hw), full[2] - hw);
    cy = full[3] <= 2 * hh ? full[3] / 2 : Math.min(Math.max(cy, hh), full[3] - hh);
  }
  var lastK = null;
  function apply() {
    clampView();
    svg.setAttribute('viewBox', [cx - cw * k / 2, cy - ch * k / 2, cw * k, ch * k].join(' '));
    svg.classList.toggle('is-zoom', k < Math.min(k0, kmax) * 0.999); // csak a felhasználó nagyítása után fogja meg az érintést
    if (k !== lastK) {
      lastK = k;
      svg.querySelectorAll('.nm-s').forEach(function (e) { e.setAttribute('transform', 'scale(' + k + ')'); });
      layout();
    }
    hideTip(); hideCard();
  }
  // egymásra csúszó pöttyök szétrendezése a képernyőn (a ház fix)
  function layout() {
    var vis = pins.filter(function (p) { return !p.classList.contains('is-off'); });
    vis.forEach(function (p) { p._x = p._x0; p._y = p._y0; });
    var MIN = 25 * k, HR = 28 * k;
    for (var it = 0; it < 300; it++) {
      var moved = false;
      for (var i = 0; i < vis.length; i++) {
        var a = vis[i], dx = a._x - home[0], dy = a._y - home[1], d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        if (d < HR) { a._x += dx / d * (HR - d); a._y += dy / d * (HR - d); moved = true; }
        for (var j = i + 1; j < vis.length; j++) {
          var b = vis[j]; dx = b._x - a._x; dy = b._y - a._y; d = Math.sqrt(dx * dx + dy * dy);
          if (d < MIN) {
            if (d < 0.001) { dx = 0.6; dy = 0.8; d = 1; }
            var push = (MIN - d) / 2 + 0.01 * k;
            a._x -= dx / d * push; a._y -= dy / d * push; b._x += dx / d * push; b._y += dy / d * push; moved = true;
          }
        }
      }
      if (!moved) break;
    }
    var h = '';
    vis.forEach(function (p) {
      p.setAttribute('transform', 'translate(' + p._x + ' ' + p._y + ')');
      if (Math.abs(p._x - p._x0) + Math.abs(p._y - p._y0) > 3 * k)
        h += '<path d="M' + p._x0 + ' ' + p._y0 + 'L' + p._x + ' ' + p._y + '"/><circle cx="' + p._x0 + '" cy="' + p._y0 + '" r="' + 2 * k + '"/>';
    });
    leaders.innerHTML = h;
  }
  function init() {
    if (ready || !measure()) return;
    ready = true; limits(); fit(ib); k0 = k; apply();
  }
  function zoomAt(f, px, py) {
    if (!ready) return;
    var ux = cx + (px - cw / 2) * k, uy = cy + (py - ch / 2) * k;
    k = Math.min(Math.max(k / f, kmin), kmax);
    cx = ux - (px - cw / 2) * k; cy = uy - (py - ch / 2) * k;
    apply();
  }
  function local(e) { var r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  fig.querySelector('.nm-ctl').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !ready) return;
    var z = b.getAttribute('data-z');
    if (z === 'in') zoomAt(1.6, cw / 2, ch / 2);
    else if (z === 'out') zoomAt(1 / 1.6, cw / 2, ch / 2);
    else { fit(ib); apply(); }
  });
  svg.addEventListener('dblclick', function (e) { e.preventDefault(); var p = local(e); zoomAt(2, p[0], p[1]); });
  // görgő: nagyítás; ha már nem lehet tovább nagyítani/kicsinyíteni, az oldal görög tovább
  svg.addEventListener('wheel', function (e) {
    if (!ready || !e.deltaY) return;
    var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    var f = Math.exp(-Math.max(-300, Math.min(300, d)) * 0.002);
    if ((f > 1 && k <= kmin * 1.0001) || (f < 1 && k >= kmax * 0.9999)) return;
    e.preventDefault(); var p = local(e); zoomAt(f, p[0], p[1]);
  }, { passive: false });

  var drag = null, dragged = false, touches = {}, pinch = null;
  function pinchState() {
    var t = Object.keys(touches).map(function (id) { return touches[id]; });
    var r = svg.getBoundingClientRect();
    return { d: Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y) || 1, x: (t[0].x + t[1].x) / 2 - r.left, y: (t[0].y + t[1].y) / 2 - r.top };
  }
  svg.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') {
      touches[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(touches).length === 2 && ready) { pinch = pinchState(); drag = null; dragged = true; return; }
    }
    if (e.button !== 0 || !ready || pinch) return;
    drag = { x: e.clientX, y: e.clientY, cx: cx, cy: cy, id: e.pointerId }; dragged = false;
  });
  svg.addEventListener('pointermove', function (e) {
    if (touches[e.pointerId]) { touches[e.pointerId].x = e.clientX; touches[e.pointerId].y = e.clientY; }
    if (pinch && Object.keys(touches).length === 2) {
      var s = pinchState();
      zoomAt(s.d / pinch.d, s.x, s.y);
      cx -= (s.x - pinch.x) * k; cy -= (s.y - pinch.y) * k; apply();
      pinch = s; return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 5) return;
    if (!dragged) { dragged = true; svg.setPointerCapture(drag.id); svg.classList.add('is-drag'); }
    cx = drag.cx - dx * k; cy = drag.cy - dy * k; apply();
  });
  function endDrag(e) {
    if (e && touches[e.pointerId]) { delete touches[e.pointerId]; if (Object.keys(touches).length < 2) pinch = null; }
    drag = null; svg.classList.remove('is-drag');
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

  window.addEventListener('resize', function () {
    if (!ready) { init(); return; }
    if (measure()) { limits(); var kk = k; fit(ib); k0 = k; k = kk; lastK = null; apply(); }
  });

  // tooltip
  function li(n) { return document.querySelector('.near__list li[data-n="' + n + '"]'); }
  function pin(n) { return svg.querySelector('.nm-pin[data-n="' + n + '"]'); }
  function hideTip() { tip.setAttribute('hidden', ''); }
  function on(n) {
    var p = pin(n), l = li(n);
    if (!p || !l) return;
    l.classList.add('is-on');
    if (p.classList.contains('is-off') || !ready) return;
    p.classList.add('is-on'); if (p.parentNode.lastElementChild !== p) p.parentNode.appendChild(p);
    tipText.textContent = l.querySelector('.near__name').innerText.trim();
    tip.removeAttribute('hidden');
    var w = tipText.getComputedTextLength() + 20;
    tipRect.setAttribute('width', w);
    var vx = cx - cw * k / 2, vy = cy - ch * k / 2;
    var tx = Math.min(Math.max(p._x - w * k / 2, vx + 4 * k), vx + cw * k - (w + 4) * k);
    var ty = p._y - 50 * k < vy + 4 * k ? p._y + 22 * k : p._y - 50 * k;
    tip.setAttribute('transform', 'translate(' + tx + ' ' + ty + ')');
  }
  function off(n) {
    var p = pin(n), l = li(n);
    if (p) p.classList.remove('is-on');
    if (l) l.classList.remove('is-on');
    hideTip();
  }
  document.querySelectorAll('.near__list li[data-n]').forEach(function (el) {
    var n = el.getAttribute('data-n');
    el.addEventListener('mouseenter', function () { on(n); });
    el.addEventListener('mouseleave', function () { off(n); });
    el.addEventListener('focusin', function () { on(n); });
    el.addEventListener('focusout', function () { off(n); });
  });
  pins.forEach(function (el) {
    var n = el.getAttribute('data-n');
    el.addEventListener('mouseenter', function () { if (!drag) on(n); });
    el.addEventListener('mouseleave', function () { off(n); });
  });

  // kártya kattintásra (a pötty linkje helyett)
  var card = fig.querySelector('.nm-card'), cardFor = null;
  function hideCard() { if (card) { card.setAttribute('hidden', ''); cardFor = null; } }
  function showCard(n) {
    var p = pin(n), l = li(n);
    if (!p || !l) return;
    var a = l.querySelector('a');
    card.querySelector('.nm-card__name').textContent = l.querySelector('.near__name').innerText.trim();
    card.querySelector('.nm-card__a').textContent = l.querySelector('.near__addr').innerText.trim();
    card.querySelector('.nm-card__d').textContent = l.querySelector('.near__d').innerText.trim();
    card.querySelector('.nm-card__go').href = a.href;
    card.removeAttribute('hidden'); cardFor = n; hideTip();
    var px = (p._x - (cx - cw * k / 2)) / k, py = (p._y - (cy - ch * k / 2)) / k;
    var w = card.offsetWidth, h = card.offsetHeight;
    var left = Math.min(Math.max(px - w / 2, 8), cw - w - 8);
    var top = py - h - 20 >= 8 ? py - h - 20 : Math.min(py + 20, ch - h - 8);
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }
  pins.forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (dragged) return;
      e.preventDefault();
      var n = el.getAttribute('data-n');
      if (cardFor === n) hideCard(); else showCard(n);
    });
  });
  card.querySelector('.nm-card__x').addEventListener('click', hideCard);
  svg.addEventListener('click', function (e) { if (!e.target.closest('.nm-pin') && !dragged) hideCard(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideCard(); });

  // szűrés csoportra
  var box = fig.querySelector('.nm-chips');
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.nm-chip'); if (b) pickGroup(b.getAttribute('data-g'));
  });
  // telefonon és tableten a gombok helyett legördülő választó (a feliratok a gombokéi)
  var sel = document.createElement('select'), pl = document.documentElement.getAttribute('data-lang');
  sel.className = 'nm-select'; sel.setAttribute('aria-label', box.getAttribute('aria-label') || '');
  box.querySelectorAll('.nm-chip').forEach(function (c) {
    var g = c.getAttribute('data-g');
    sel.add(new Option(g === '0' ? (pl === 'en' ? 'All categories' : pl === 'de' ? 'Alle Kategorien' : 'Minden kategória') : c.textContent.trim(), g));
  });
  sel.addEventListener('change', function () { pickGroup(sel.value); });
  box.before(sel); box.classList.add('has-select');
  function pickGroup(g) {
    sel.value = g;
    box.querySelectorAll('.nm-chip').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-g') === g ? 'true' : 'false'); });
    pins.forEach(function (el) { el.classList.toggle('is-off', g !== '0' && el.getAttribute('data-g') !== g); });
    document.querySelectorAll('.near__group[data-g]').forEach(function (el) {
      if (g === '0' || el.getAttribute('data-g') === g) el.removeAttribute('hidden'); else el.setAttribute('hidden', '');
    });
    hideCard();
    if (ready) layout();
  }
  pickGroup('0');

  init();
})();

/* Apartmanoldal „-tól” ára: a beépített árat a CRM élő árai írják felül (public_prices), hiba esetén marad a beépített. */
(function () {
  var el = document.querySelector('[data-apt-from]'), c = document.getElementById('avail-config');
  if (!el || !c || !window.fetch) return;
  var cfg = JSON.parse(c.textContent), apt = el.getAttribute('data-apt-from'), L = document.documentElement.getAttribute('data-lang');
  fetch(cfg.url + '/rest/v1/rpc/public_prices', { method: 'POST', headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_tenant: cfg.tenant }) })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      var v = (d.rates || []).filter(function (r) { return r.apartment === apt && r.channel === 'privat' && +r.price > 0; }).map(function (r) { return +r.price; });
      if (!v.length) return;
      var n = String(Math.min.apply(null, v)).replace(/\B(?=(\d{3})+(?!\d))/g, L === 'en' ? ',' : L === 'de' ? '.' : '\u00a0');
      el.textContent = L === 'en' ? 'from HUF ' + n + ' per night for 2 guests' : L === 'de' ? 'für 2 Personen ab ' + n + ' HUF pro Nacht' : '2 főre ' + n + ' Ft/éjtől';
    }).catch(function () {});
})();

/* Cloudflare Web Analytics (süti nélküli látogatottságmérés). Csak az élő oldalon indul, és nem indul
   a saját eszközeinken (a jelölést a CRM teszi le: naptar.holdudvarvendeghaz.hu/sajat), sem automata teszt alatt. */
(function () {
  if (location.hostname !== 'holdudvarvendeghaz.hu' || navigator.webdriver) return;
  if (/(?:^|; )holdudvar_sajat=1/.test(document.cookie)) return;
  var s = document.createElement('script');
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', '{"token": "36b6561cd39e46a3b02e07c2aa555173"}');
  document.body.appendChild(s);
})();
