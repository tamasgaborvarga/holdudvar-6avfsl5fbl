/* Holdudvar — nyelv, fejléc, aktív menüpont, belépő mozgás, érdeklődő űrlap. Keretrendszer nélkül. */
(function () {
  'use strict';
  var root = document.documentElement;
  var EMAIL = 'holdudvartiszato@gmail.com';

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { var l = root.getAttribute('data-lang'); return l === 'en' || l === 'de' ? l : 'hu'; }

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
     Rejtve: kalkulátor / kapcsolat / lábléc a képernyőn, megnyitott menü vagy nagyító, alacsony (fekvő) nézet. */
  (function () {
    var bar = document.getElementById('callbar'), header = document.querySelector('.site-header');
    if (!bar) return;
    var mq = window.matchMedia('(max-width: 600px)');
    var heroBtns = document.querySelector('.hero .btns');
    var zones = ['#kalkulator', '#kapcsolat', '.site-footer'].map(function (q) { return document.querySelector(q); }).filter(Boolean);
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

  /* ---- árkalkulátor (egy vagy több apartman) ---- */
  var calc = document.getElementById('calc');
  var PD = document.getElementById('price-data');
  var renderCalc = function () {};
  if (calc && PD) {
    var D = JSON.parse(PD.textContent);
    var cIn = document.getElementById('c-arrive'), cOut = document.getElementById('c-depart');
    var ons = Array.prototype.slice.call(calc.querySelectorAll('[data-apt-on]'));
    var G = {};
    ons.forEach(function (c) {
      var n = c.getAttribute('data-apt-on');
      G[n] = { max: +c.getAttribute('data-max'), on: c };
      calc.querySelectorAll('[data-apt="' + n + '"]').forEach(function (sel) { G[n][sel.getAttribute('data-k')] = sel; });
    });
    // létszám-korlát: 6 év felett + 2–6 év ≤ férőhely; amelyiket épp állították, az marad, a másik igazodik
    var opts = function (sel, from, to) {
      var h = ''; for (var i = from; i <= to; i++) h += '<option value="' + i + '">' + i + '</option>';
      sel.innerHTML = h;
    };
    ons.forEach(function (c) {
      var g = G[c.getAttribute('data-apt-on')];
      opts(g.ad, 1, g.max); opts(g.ch, 0, g.max - 1); opts(g['in'], 0, g.max);
      g.ad.value = '2';
      opts(g['in'], 0, 2);
    });
    var fillG = function (n, changed) {
      var g = G[n], ad = +g.ad.value, ch = +g.ch.value;
      if (ad + ch > g.max) {
        if (changed === g.ch) g.ad.value = String(Math.max(1, g.max - ch));
        else g.ch.value = String(g.max - ad);
      }
      // 0–2 éves legfeljebb annyi lehet, ahány felnőtt van (a szülővel alszik)
      var inf = +g['in'].value, ad2 = +g.ad.value;
      opts(g['in'], 0, ad2); g['in'].value = String(Math.min(inf, ad2));
    };
    var oTot = document.getElementById('c-total'), oDet = document.getElementById('c-detail'),
        oLines = document.getElementById('c-lines'), oMsg = document.getElementById('c-msg');
    var fmt = function (n) {
      var L = lang(), t = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L === 'en' ? ',' : L === 'de' ? '.' : '\u00a0');
      return L === 'en' ? 'HUF\u00a0' + t : L === 'de' ? t + '\u00a0HUF' : t + '\u00a0Ft';
    };
    var parse = function (v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    var CT = {
      hu: { night: ' éjszaka', guest: ' fő', ad: 'felnőtt', ch: 'gyermek (2–6 év)', inf: 'gyermek (0–2 év)', apts: ' apartman', pp: 'fejenként átlagosan ', ppn: '/éj',
        none: 'Válasszon legalább egy apartmant.',
        pick: 'Válassza ki az érkezés és a távozás napját.', order: 'A távozás az érkezés utáni nap vagy később legyen.', past: 'Az érkezés nem lehet múltbeli nap.',
        extra: 'Nincs benne: idegenforgalmi adó (500 Ft / fő / éj, 18 év felett) és kisállat esetén 3\u00a0000 Ft / éj. Ezeket a helyszínen kérjük.',
        min: 'Legalább 2 éjszakára fogadunk vendégeket.', one: 'Egy vendég esetén az árat ajánlatban küldjük el.',
        march: 'Márciusi éjszakákra az árat ajánlatban küldjük el.', closed: 'Április 1. és október 31. között vagyunk nyitva.' },
      en: { night: ' nights', guest: ' guests', ad: 'adults', ch: 'children (2–6)', inf: 'children (0–2)', apts: ' apartments', pp: 'on average ', ppn: ' per person per night',
        none: 'Choose at least one apartment.',
        pick: 'Choose your arrival and departure dates.', order: 'Departure must be at least one day after arrival.', past: 'Arrival cannot be in the past.',
        extra: 'Not included: tourist tax (HUF 500 per person per night, over 18) and, with a pet, HUF 3,000 per night. Both are paid on site.',
        min: 'The minimum stay is 2 nights.', one: 'For one guest in an apartment we send the price in an offer.',
        march: 'For nights in March we send the price in an offer.', closed: 'We are open from 1 April to 31 October.' },
      de: { night: ' Nächte', guest: ' Gäste', ad: 'Erwachsene', ch: 'Kinder (2–6 Jahre)', inf: 'Kinder (0–2 Jahre)', apts: ' Apartments', pp: 'durchschnittlich ', ppn: ' pro Person und Nacht',
        none: 'Bitte wählen Sie mindestens ein Apartment.',
        pick: 'Bitte wählen Sie An- und Abreisetag.', order: 'Die Abreise muss mindestens einen Tag nach der Anreise liegen.', past: 'Die Anreise kann nicht in der Vergangenheit liegen.',
        extra: 'Nicht enthalten: Ortstaxe (500\u00a0HUF pro Person und Nacht, ab 18 Jahren) und bei Haustieren 3.000\u00a0HUF pro Nacht. Beides wird vor Ort bezahlt.',
        min: 'Der Mindestaufenthalt beträgt 2 Nächte.', one: 'Bei nur einem Gast pro Apartment senden wir den Preis in einem Angebot.',
        march: 'Für Nächte im März senden wir den Preis in einem Angebot.', closed: 'Wir haben vom 1. April bis 31. Oktober geöffnet.' }
    };
    var chosen = function () {
      return ons.filter(function (c) { return c.checked; }).map(function (c) {
        var n = c.getAttribute('data-apt-on'), g = G[n];
        return { name: n, ad: +g.ad.value, ch: +g.ch.value, inf: +g['in'].value };
      });
    };
    // egy éjszaka díja: az első két fizető vendég a 2 fős alapár felét fizeti, a többi az alapár
    // apartmanonkénti felárát (Holdfény 40%, a többi 50%); 2–6 év fél áron, 0–2 év ingyenes
    var nightly = function (a, base, x) {
      var sum = 0, slots = [], fel = (a && a.felar != null) ? a.felar : 0.5;
      for (var i = 0; i < x.ad; i++) slots.push(1);
      for (var j = 0; j < x.ch; j++) slots.push(0.5);
      slots.forEach(function (f, k) { sum += f * base * (k < 2 ? 0.5 : fel); });
      return sum;
    };
    var people = function (x, m) {
      var t = x.ad + ' ' + m.ad;
      if (x.ch) t += ', ' + x.ch + ' ' + m.ch;
      if (x.inf) t += ', ' + x.inf + ' ' + m.inf;
      return t;
    };
    var lastTotal = 0, lastNights = 0, lastErr = '', lastBlock = false, lastSums = {};
    var oX = document.createElement('p'); oX.className = 'calc__extra'; oMsg.parentNode.insertBefore(oX, oMsg);
    var setErrMsg = function (t, block) { oMsg.textContent = t; lastErr = t; lastBlock = !!block; };
    var compute = function () {
      var m = CT[lang()], list = chosen();
      lastTotal = 0; lastNights = 0; lastErr = ''; lastBlock = false; lastSums = {}; oX.textContent = '';
      ons.forEach(function (c) { var g = G[c.getAttribute('data-apt-on')]; [g.ad, g.ch, g['in']].forEach(function (s) { s.disabled = !c.checked; }); c.closest('.calc__apt').classList.toggle('is-off', !c.checked); });
      oTot.textContent = ''; oDet.textContent = ''; oMsg.textContent = ''; oLines.innerHTML = '';
      if (!list.length) { setErrMsg(m.none, 1); return; }
      if (!cIn.value || !cOut.value) { setErrMsg(m.pick, 1); return; }
      var start = parse(cIn.value), end = parse(cOut.value);
      if (end <= start) { setErrMsg(m.order, 1); return; }
      var t0 = new Date(); t0.setHours(0, 0, 0, 0);
      if (start < t0) { setErrMsg(m.past, 1); return; }
      if (list.some(function (x) { return x.ad + x.ch < 2; })) { setErrMsg(m.one, 0); return; }
      var total = 0, guests = 0, n = 0, march = false, closed = false;
      list.forEach(function (x) { x.sum = 0; guests += x.ad + x.ch + x.inf; });
      for (var d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        var mo = d.getMonth() + 1, sz = D.szezon[mo];
        if (!sz) { closed = true; continue; }
        var we = D.hetvege.indexOf(d.getDay()) > -1;
        list.forEach(function (x) { var a = D.apt[x.name]; x.sum += nightly(a, a.alap[sz][we ? 'hetvege' : 'hetkoznap'], x); });
        n++;
      }
      if (closed) { setErrMsg(m.closed, 1); return; }
      if (march) { setErrMsg(m.march, 0); return; }
      if (n < 2) { setErrMsg(m.min, 1); return; }
      list.forEach(function (x) { total += x.sum; });
      lastTotal = total; lastNights = n; oX.textContent = m.extra;
      list.forEach(function (x) { lastSums[x.name] = x.sum; });
      oTot.textContent = fmt(total);
      oDet.textContent = (list.length > 1 ? list.length + m.apts + ' · ' : '') + n + m.night + ' · ' + guests + m.guest + ' · ' + m.pp + fmt(total / n / guests) + m.ppn;
      if (guests !== list.reduce(function (s, x) { return s + x.ad; }, 0)) oDet.textContent = (list.length > 1 ? list.length + m.apts + ' · ' : '') + n + m.night + ' · ' + guests + m.guest;
      if (list.length > 1 || guests !== list[0].ad) list.forEach(function (x) {
        var li = document.createElement('li');
        var l = document.createElement('span'); l.textContent = x.name + ': ' + people(x, m);
        var r = document.createElement('span'); r.textContent = fmt(x.sum);
        li.appendChild(l); li.appendChild(r); oLines.appendChild(li);
      });
    };
    // az Üzenet mező a kalkulátor adataiból magától megfogalmazódik; ha a vendég átírja, onnantól nem írjuk felül
    var fMsg = document.getElementById('f-message'), msgDirty = false, autoMsg = '';
    // az Üzenet mező magassága a tagolt szöveghez igazodik (nem kell görgetni)
    var fitMsg = function () {
      if (!fMsg) return;
      fMsg.style.height = 'auto';
      fMsg.style.height = (fMsg.scrollHeight + 2) + 'px';
    };
    if (fMsg) fMsg.addEventListener('input', function () { msgDirty = fMsg.value.trim() !== '' && fMsg.value !== autoMsg; fitMsg(); });
    var MON = { hu: ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'],
      en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] };
    // időszak tömören: 2027. július 5–7. / 2027. július 30. – augusztus 2. ; 5–7 July 2027 / 30 July – 2 August 2027
    var range = function (a, b) {
      var x = parse(a), y = parse(b), sy = x.getFullYear() === y.getFullYear(), sm = sy && x.getMonth() === y.getMonth();
      if (lang() === 'en') {
        var E = function (d, m, yr) { return d.getDate() + (m ? ' ' + MON.en[d.getMonth()] : '') + (yr ? ' ' + d.getFullYear() : ''); };
        return sm ? x.getDate() + '–' + E(y, 1, 1) : E(x, 1, !sy) + ' – ' + E(y, 1, 1);
      }
      if (lang() === 'de') {
        var G = function (d, m, yr) { return d.getDate() + '.' + (m ? ' ' + MON.de[d.getMonth()] : '') + (yr ? ' ' + d.getFullYear() : ''); };
        return sm ? x.getDate() + '.–' + G(y, 1, 1) : G(x, 1, !sy) + ' – ' + G(y, 1, 1);
      }
      var H = function (d, yr, m) { return (yr ? d.getFullYear() + '. ' : '') + (m ? MON.hu[d.getMonth()] + ' ' : '') + d.getDate(); };
      return sm ? H(x, 1, 1) + '–' + y.getDate() + '.' : H(x, 1, 1) + '. – ' + H(y, !sy, 1) + '.';
    };
    var who = function (x) {
      var L = lang(), en = L === 'en', de = L === 'de', t = [x.ad + (de ? (x.ad === 1 ? ' Erwachsener' : ' Erwachsene') : en ? (x.ad === 1 ? ' adult' : ' adults') : ' felnőtt')];
      if (x.ch) t.push(x.ch + (de ? (x.ch === 1 ? ' Kind' : ' Kinder') + ' (2–6 Jahre)' : en ? (x.ch === 1 ? ' child' : ' children') + ' aged 2–6' : ' gyermek 2–6 éves'));
      if (x.inf) t.push(x.inf + (de ? (x.inf === 1 ? ' Kind' : ' Kinder') + ' (0–2 Jahre)' : en ? (x.inf === 1 ? ' child' : ' children') + ' aged 0–2' : ' gyermek 0–2 éves'));
      return t.join(', ');
    };
    var writeMsg = function () {
      if (!fMsg || msgDirty) return;
      var L = lang(), m = CT[L], list = chosen(), t = '';
      if (list.length && cIn.value && cOut.value && cOut.value > cIn.value && !lastBlock) {
        var n = Math.round((parse(cOut.value) - parse(cIn.value)) / 864e5);
        // Tagolt, soronkénti szöveg: egy sor = egy adat, ember és gép is könnyen olvassa.
        var apts = list.map(function (x) { return x.name + (L === 'en' ? ' apartment: ' : L === 'de' ? ' Apartment: ' : ' apartman: ') + who(x) + (lastTotal && list.length > 1 ? ' – ' + fmt(lastSums[x.name]) : ''); });
        if (L === 'en') {
          t = ['I would like to enquire about the following stay:', '',
            'Dates: ' + range(cIn.value, cOut.value) + ' (' + n + ' nights)']
            .concat(apts)
            .concat(['Estimated price: ' + (lastTotal ? fmt(lastTotal) : 'please send an offer'), '',
              'Could you let me know whether these dates are available?']).join('\n');
        } else if (L === 'de') {
          t = ['Ich möchte mich nach folgendem Aufenthalt erkundigen:', '',
            'Zeitraum: ' + range(cIn.value, cOut.value) + ' (' + n + ' Nächte)']
            .concat(apts)
            .concat(['Geschätzter Preis: ' + (lastTotal ? fmt(lastTotal) : 'bitte senden Sie mir ein Angebot'), '',
              'Bitte teilen Sie mir mit, ob die Termine frei sind.']).join('\n');
        } else {
          t = ['Az alábbi időpontra szeretnék érdeklődni:', '',
            'Időszak: ' + range(cIn.value, cOut.value) + ' (' + n + ' éjszaka)']
            .concat(apts)
            .concat(['Becsült szállásdíj: ' + (lastTotal ? fmt(lastTotal) : 'ajánlatban kérem'), '',
              'Kérem, jelezzék, hogy szabad-e az időpont.']).join('\n');
        }
      }
      autoMsg = t.replace(/ /g, ' ');
      fMsg.value = autoMsg;
      fitMsg();
    };
    renderCalc = function () { compute(); writeMsg(); };
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    cIn.min = cOut.min = today.toISOString().slice(0, 10);
    cIn.addEventListener('change', function () {
      // a távozás legkorábban az érkezés utáni nap lehet (a naptár ne kínáljon korábbit)
      if (cIn.value) { var y = parse(cIn.value); y.setDate(y.getDate() + 1); cOut.min = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); }
      if (cIn.value && (!cOut.value || cOut.value <= cIn.value)) {
        var x = parse(cIn.value); x.setDate(x.getDate() + 2);
        cOut.value = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
      }
      renderCalc();
    });
    calc.addEventListener('change', function (e) {
      if (e.target === cIn) return;
      var k = e.target.getAttribute('data-apt'); if (k) fillG(k, e.target);
      renderCalc();
    });
    renderCalc();
    document.querySelectorAll('a[data-apt]').forEach(function (l) {
      l.addEventListener('click', function () {
        ons.forEach(function (c) { c.checked = c.getAttribute('data-apt-on') === l.getAttribute('data-apt'); });
        renderCalc();
      });
    });
    window.holdudvarCalc = function () {
      return { list: chosen(), arrive: cIn.value, depart: cOut.value, nights: lastNights, total: lastTotal, err: lastErr, block: lastBlock };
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
      name: 'Kérjük, adja meg a nevét.',
      email: 'Kérjük, adjon meg egy érvényes e-mail-címet.',
      dates: 'Kérjük, válassza ki az érkezés és a távozás napját.',
      apt: 'Kérjük, válasszon legalább egy apartmant.',
      consent: 'Az elküldéshez el kell fogadnia az adatkezelést.',
      sum: 'Kérjük, javítsa a megjelölt mezőket.',
      sent: 'Megnyitottuk a levelezőjét az előre kitöltött üzenettel, kérjük, küldje el. Ha nem nyílt meg, másolja ki a szöveget, vagy nyissa meg Gmailben:',
    },
    de: {
      name: 'Bitte geben Sie Ihren Namen ein.',
      email: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      dates: 'Bitte wählen Sie An- und Abreisetag.',
      apt: 'Bitte wählen Sie mindestens ein Apartment.',
      consent: 'Zum Senden müssen Sie der Datenverarbeitung zustimmen.',
      sum: 'Bitte korrigieren Sie die markierten Felder.',
      sent: 'Wir haben Ihre E-Mail-App mit der vorausgefüllten Nachricht geöffnet, bitte senden Sie sie ab. Falls sie sich nicht geöffnet hat, kopieren Sie den Text oder öffnen Sie ihn in Gmail:',
    },
    en: {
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
      if (calcErr) bad.unshift(!c.list.length ? 'c-on-telihold' : (c.arrive && c.depart && c.depart > c.arrive && c.err ? 'c-depart' : 'c-arrive'));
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
          'Apartman ' + (i + 1) + ' gyermek 2-6 év / children 2-6: ' + x.ch,
          'Apartman ' + (i + 1) + ' gyermek 0-2 év / children 0-2: ' + x.inf
        );
      });
      var sum = function (k) { return c.list.reduce(function (s, x) { return s + x[k]; }, 0); };
      rows.push(
        'Vendégek összesen / Guests total: ' + (sum('ad') + sum('ch') + sum('inf')),
        'Becsült szállásdíj Ft / Estimated price HUF: ' + (c.total ? c.total : 'ajánlatban / on request'),
        'Név / Name: ' + v('f-name'),
        'E-mail: ' + v('f-email'),
        'Nyelv / Language: ' + lang(),
        '=== VEGE ==='
      );
      var body = rows.join('\n');
      var subj = 'Foglalási érdeklődés ' + c.arrive + ' - ' + c.depart + ' | ' + c.list.map(function (x) { return x.name; }).join(', ');
      window.holdudvarLastMail = { subject: subj, body: body };
      (window.holdudvarOpenMail || function (u) { window.location.href = u; })('mailto:' + EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body));
      st.textContent = m.sent; st.classList.add('is-ok');
      // mentőút, ha a gépen nincs levelezőprogram: másolás vagy Gmail
      var fb = document.getElementById('f-fallback'), gm = document.getElementById('f-gmail');
      if (fb && gm) {
        gm.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(EMAIL) + '&su=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
        fb.hidden = false;
      }
    });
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
    var T = { hu: { prev: 'Előző vélemények', next: 'Következő vélemények', of: ' / ' }, en: { prev: 'Previous reviews', next: 'Next reviews', of: ' / ' }, de: { prev: 'Vorherige Bewertungen', next: 'Weitere Bewertungen', of: ' / ' } };
    var pager = document.createElement('div'); pager.className = 'reviews__pager';
    pager.innerHTML = '<p class="reviews__count" aria-live="polite"></p><div class="reviews__btns"><button type="button" class="rv-btn" data-d="-1"><span aria-hidden="true">←</span></button><button type="button" class="rv-btn" data-d="1"><span aria-hidden="true">→</span></button></div>';
    list.parentNode.appendChild(pager);
    var cnt = pager.querySelector('.reviews__count'), bPrev = pager.querySelector('[data-d="-1"]'), bNext = pager.querySelector('[data-d="1"]');
    var size = 3, page = 0, pages = 3, busy = false;
    var perPage = function () { return window.matchMedia('(min-width: 961px)').matches ? 6 : 2; };
    var label = function () {
      var t = T[lang()];
      bPrev.setAttribute('aria-label', t.prev); bNext.setAttribute('aria-label', t.next);
      cnt.textContent = (page + 1) + t.of + pages;
      bPrev.disabled = page === 0; bNext.disabled = page === pages - 1;
    };
    var show = function () {
      cards.forEach(function (c, i) { c.hidden = !(i >= page * size && i < (page + 1) * size); });
      label();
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
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rowFit);
    var setup = function () { if (mq.matches) on(); else off(); rowFit(); };
    var go = function (d) {
      var n = page + d; if (busy || n < 0 || n >= pages) return;
      busy = true; list.classList.add('is-fading');
      setTimeout(function () { page = n; show(); list.classList.remove('is-fading'); busy = false; }, 260);
    };
    pager.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) go(+b.getAttribute('data-d')); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(setup, 150); });
    new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    setup();
  })();
  /* ---- #kérdés-azonosító a címben: a hozzá tartozó kérdés kinyílik ---- */
  var openHash = function () {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') { el.open = true; setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 50); }
  };
  openHash(); window.addEventListener('hashchange', openHash);
})();
