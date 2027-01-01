/* Holdudvar — szabad időpontok (naptar.html). A foglalási rendszer public_availability függvényét hívja
   (csak apartmannév + foglalt időszak jön vissza, vendégadat nem).
   Nézet: egy fix magasságú ablak, amiben lefelé görgetve végig lehet menni a következő 24 hónapon;
   megnyitáskor a mai napnál áll. Oszlopok = apartmanok, sorok = napok. Hiba esetén rövid üzenet. */
(function () {
  'use strict';
  var section = document.getElementById('szabad');
  var cfgEl = document.getElementById('avail-config');
  if (!section || !cfgEl) return;
  var cfg; try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var panel = section.querySelector('[data-avail]');
  var monthsEl = panel.querySelector('[data-avail-months]');
  var rangeEl = panel.querySelector('[data-avail-range]');
  var prevB = panel.querySelector('[data-avail-prev]');
  var nextB = panel.querySelector('[data-avail-next]');
  var root = document.documentElement;
  var DAY = 86400000;
  var T = {
    hu: { closed: function (y) { return 'Zárva tartunk. Nyitás: ' + y + '. április 1.'; }, booked: 'Foglalt', free: 'Szabad', lm: 'last minute', lmA: function (a, d, p) { return a + ', ' + d + ': last minute, −' + p + '%, foglalás'; }, wd: ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'], loc: 'hu-HU' },
    en: { closed: function (y) { return 'Closed for the season. Reopening on 1 April ' + y + '.'; }, booked: 'Booked', free: 'Free', lm: 'last minute', lmA: function (a, d, p) { return a + ', ' + d + ': last minute, −' + p + '%, book'; }, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], loc: 'en-GB' },
    de: { closed: function (y) { return 'Saisonpause. Wir öffnen wieder am 1. April ' + y + '.'; }, booked: 'Belegt', free: 'Frei', lm: 'Last Minute', lmA: function (a, d, p) { return a + ', ' + d + ': Last Minute, −' + p + ' %, buchen'; }, wd: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], loc: 'de-DE' }
  };
  function lang() { var l = root.getAttribute('data-lang') || root.lang; return l === 'en' || l === 'de' ? l : 'hu'; }
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m, d) / DAY); }
  function parse(s) { var p = String(s).split('-'); return dayNum(+p[0], +p[1] - 1, +p[2]); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var now = new Date();
  var today = dayNum(now.getFullYear(), now.getMonth(), now.getDate());
  var base = now.getFullYear() * 12 + now.getMonth();   // az első megjelenített hónap
  var LAST = 23;                                         // a függvény 24 hónapot ad vissza
  // nyitvatartás: április 1. – október 31. (0-tól számolt hónapok); a zárt hónapok egy „Zárva” sorrá vonódnak össze,
  // hogy a naptár télen ne mutasson mindent szabadnak
  var OPEN_FROM = 3, OPEN_TO = 9;
  function isClosed(m) { return m < OPEN_FROM || m > OPEN_TO; }

  var apts = [], booked = {}, lm = null;
  function isoOf(dn) { var x = new Date(dn * DAY); return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()); }
  function lmRun(name, dn) {
    if (!lm || !lm.pct) return null;
    for (var i = 0; i < lm.runs.length; i++) { var r = lm.runs[i]; if (r.apt === name && parse(r.a) <= dn && dn < parse(r.end)) return r; }
    return null;
  }
  function lmLink(name, dn, r) {
    var a = dn, e = parse(r.end);
    if (a + r.minN > e) a = e - r.minN;   // a futam végén a 2 éj visszafelé fér el
    return lm.href(name, isoOf(a), isoOf(a + r.minN));
  }
  document.addEventListener('holdudvar:lm', function () { lm = window.holdudvarLM || null; if (scroller) render(); });
  if (window.holdudvarLM) lm = window.holdudvarLM;
  var keyEl = document.createElement('p'); keyEl.className = 'avail__key'; monthsEl.before(keyEl);
  var scroller = null, headH = 0, mrows = [];

  function monthName(y, m) {
    return new Date(Date.UTC(y, m, 1)).toLocaleDateString(T[lang()].loc, { year: 'numeric', month: 'long', timeZone: 'UTC' });
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // magyarul: 06.01 (hónap.nap); angolul/németül rövid hónapnév, hogy ne lehessen összetéveszteni (1 Jun / 1. Jun)
  function dayLabel(m, d, y) {
    var l = lang();
    if (l === 'hu') return pad(m + 1) + '.' + pad(d);
    var mon = new Date(Date.UTC(y, m, 1)).toLocaleDateString(T[l].loc, { month: 'short', timeZone: 'UTC' }).replace('.', '');
    return l === 'de' ? d + '. ' + mon : d + ' ' + mon;
  }

  function hasBooking(y, m, nd) {
    for (var d = 1; d <= nd; d++) { var dn = dayNum(y, m, d); if (dn < today) continue;
      for (var a in booked) if (booked[a][dn]) return true; }
    return false;
  }

  function build() {
    var L = T[lang()], html = '';
    html += '<thead><tr><th scope="col"><span class="sr-only">&nbsp;</span></th>' +
      apts.map(function (n) { return '<th scope="col">' + esc(n) + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (var k = 0; k <= LAST; k++) {
      var idx = base + k, y = Math.floor(idx / 12), m = idx % 12, nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      if (isClosed(m) && !hasBooking(y, m, nd)) {
        // egymást követő zárt hónapok egy blokkban (pl. 2026. december – 2027. február)
        var k2 = k;
        while (k2 < LAST) { var n = base + k2 + 1, ny = Math.floor(n / 12), nm = n % 12;
          if (!isClosed(nm) || hasBooking(ny, nm, new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate())) break; k2++; }
        var ei = base + k2, ey = Math.floor(ei / 12), em = ei % 12;
        var lbl = monthName(y, m) + (k2 > k ? ' – ' + monthName(ey, em) : '');
        var openY = em > OPEN_TO ? ey + 1 : ey;
        html += '<tr class="avail__mrow" data-label="' + esc(lbl) + '"><th colspan="' + (apts.length + 1) + '" scope="colgroup">' + esc(lbl) + '</th></tr>' +
          '<tr class="avail__closed"><td colspan="' + (apts.length + 1) + '">' + esc(L.closed(openY)) + '</td></tr>';
        k = k2;
        continue;
      }
      html += '<tr class="avail__mrow" data-label="' + esc(monthName(y, m)) + '"><th colspan="' + (apts.length + 1) + '" scope="colgroup">' + esc(monthName(y, m)) + '</th></tr>';
      for (var d = 1; d <= nd; d++) {
        var dn = dayNum(y, m, d);
        if (dn < today) continue;   // a múltbeli napokat nem mutatjuk
        var wdi = (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;   // hétfő = 0
        html += '<tr class="' + (wdi >= 4 && wdi <= 5 ? 'is-we' : '') + (dn === today ? ' is-today' : '') + '"><th scope="row">' + dayLabel(m, d, y) + '<span class="wd">' + L.wd[wdi] + '</span></th>';
        apts.forEach(function (name) {
          var bk = booked[name] || {}, b = !!bk[dn];
          var pb = b && d > 1 && dn - 1 >= today && !!bk[dn - 1], nb = b && d < nd && !!bk[dn + 1];   // egy foglalás = egy összefüggő sáv
          var lr = !b && lmRun(name, dn);
          if (lr) { html += '<td class="is-free is-lm"><a href="' + esc(lmLink(name, dn, lr)) + '" aria-label="' + esc(L.lmA(name, dayLabel(m, d, y), lm.pct)) + '">−' + lm.pct + '%</a></td>'; return; }
          html += '<td class="' + (b ? 'is-booked ' + (pb && nb ? 'run-mid' : pb ? 'run-end' : nb ? 'run-start' : 'run-one') : 'is-free') + '"><span class="sr-only">' + (b ? L.booked : L.free) + '</span></td>';
        });
        html += '</tr>';
      }
    }
    html += '</tbody>';
    return html;
  }

  // Apartmanoldal (data-avail-only): hagyományos havi naptár, hétfővel kezdődő hetekkel. Csak a nyitott hónapok között lép.
  var only = panel.getAttribute('data-avail-only');
  var months = [], mi = 0;
  function listMonths() {
    for (var k = 0; k <= LAST; k++) {
      var idx = base + k, y = Math.floor(idx / 12), m = idx % 12, nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      if (!isClosed(m) || hasBooking(y, m, nd)) months.push([y, m, nd]);
    }
  }
  // Érkezés és távozás kijelölése: legalább 2 éj, foglalt vagy zárt éjszaka nem eshet bele.
  // A távozás napja lehet egy következő foglalás érkezési napja is (10:00-ig távozás, 15:00-tól érkezés).
  var MIN = 2, pA = null, pD = null, note = '', pick = null, pickP, pickGo, pickX;
  var P = {
    hu: { start: 'Kattintson az érkezés napjára.', arr: function (a) { return 'Érkezés: ' + a + ' Most válassza ki a távozás napját.'; }, sum: function (a, d, n) { return a.charAt(0).toUpperCase() + a.slice(1) + ' – ' + d + ' · ' + n + ' éjszaka'; },
      min: 'Legalább 2 éjszakára lehet foglalni.', gap: 'Ettől a naptól nincs 2 egymást követő szabad éjszaka.', cross: 'A két nap között foglalt éjszaka van, ezért ez lett az új érkezési nap.', go: 'Ajánlatkérés ezekre a napokra', x: 'Törlés', a: 'érkezés', d: 'távozás' },
    en: { start: 'Click your arrival day.', arr: function (a) { return 'Arrival: ' + a + '. Now choose your departure day.'; }, sum: function (a, d, n) { return a + ' – ' + d + ' · ' + n + ' nights'; },
      min: 'The minimum stay is 2 nights.', gap: 'There are no 2 consecutive free nights from this day.', cross: 'There is a booked night in between, so this is now your arrival day.', go: 'Request a quote for these dates', x: 'Clear', a: 'arrival', d: 'departure' },
    de: { start: 'Klicken Sie auf Ihren Anreisetag.', arr: function (a) { return 'Anreise: ' + a + '. Wählen Sie nun den Abreisetag.'; }, sum: function (a, d, n) { return a + ' – ' + d + ' · ' + n + ' Nächte'; },
      min: 'Der Mindestaufenthalt beträgt 2 Nächte.', gap: 'Ab diesem Tag sind keine 2 Nächte in Folge frei.', cross: 'Dazwischen liegt eine belegte Nacht, daher ist dies nun Ihr Anreisetag.', go: 'Angebot für diese Tage anfragen', x: 'Löschen', a: 'Anreise', d: 'Abreise' }
  };
  function closedDay(dn) { return isClosed(new Date(dn * DAY).getUTCMonth()); }
  function nightFree(dn) { return dn >= today && !closedDay(dn) && !(booked[only] || {})[dn]; }
  function canArrive(dn) { for (var i = 0; i < MIN; i++) if (!nightFree(dn + i)) return false; return !closedDay(dn + MIN); }
  function lastDep(a) { var e = a; while (nightFree(e)) e++; return e; }
  function longDay(dn) { return new Date(dn * DAY).toLocaleDateString(T[lang()].loc, { month: 'long', day: 'numeric', timeZone: 'UTC' }); }
  function makePick() {
    pick = document.createElement('div'); pick.className = 'avail__pick';
    pickP = document.createElement('p'); pickP.className = 'avail__say'; pickP.setAttribute('aria-live', 'polite');
    pickGo = document.createElement('a'); pickGo.className = 'btn btn--primary btn--solid';
    pickX = document.createElement('button'); pickX.type = 'button'; pickX.className = 'avail__clear';
    pickX.addEventListener('click', function () { pA = pD = null; note = ''; renderMonth(); var f = monthsEl.querySelector('button'); if (f) f.focus({ preventScroll: true }); });
    monthsEl.before(pickP); pick.appendChild(pickGo); pick.appendChild(pickX); monthsEl.after(pick);
    monthsEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-dn]'); if (!b) return;
      choose(+b.getAttribute('data-dn')); renderMonth();
      var f = monthsEl.querySelector('button[data-dn="' + b.getAttribute('data-dn') + '"]'); if (f) f.focus({ preventScroll: true });
    });
  }
  function choose(dn) {
    note = '';
    if (pA !== null && pD === null && dn > pA) {
      if (dn < pA + MIN) { note = 'min'; return; }
      if (dn <= lastDep(pA)) { pD = dn; return; }
      if (canArrive(dn)) { pA = dn; note = 'cross'; return; }
    }
    if (!canArrive(dn)) { note = 'gap'; if (pD !== null) pA = pD = null; return; }
    pA = dn; pD = null;
  }
  function renderPick() {
    var t = P[lang()], both = pA !== null && pD !== null;
    pickP.textContent = (note ? t[note] + ' ' : '') + (both ? t.sum(longDay(pA), longDay(pD), pD - pA) : pA !== null ? t.arr(longDay(pA)) : t.start);
    pickP.classList.toggle('is-set', both);
    pickGo.hidden = !both; pickX.hidden = pA === null;
    pickGo.textContent = t.go; pickX.textContent = t.x;
    if (both) pickGo.href = 'index.html?apt=' + encodeURIComponent(only) + '&arr=' + isoOf(pA) + '&dep=' + isoOf(pD) + '#kalkulator';
  }
  function renderMonth() {
    var L = T[lang()], M = months[mi], y = M[0], m = M[1], nd = M[2], bk = booked[only] || {}, i, d;
    var lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
    var html = '<thead><tr>' + L.wd.map(function (w) { return '<th scope="col">' + w + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (i = 0; i < 42; i++) {   // mindig 6 hét, hogy lapozáskor ne ugráljon az oldal
      if (i % 7 === 0) html += '<tr>';
      d = i - lead + 1;
      if (d < 1 || d > nd) html += '<td class="is-out"></td>';
      else {
        var dn = dayNum(y, m, d), b = !!bk[dn], past = dn < today, lr = !b && !past && lmRun(only, dn);
        var cls = past ? 'is-past' : b ? 'is-booked' : lr ? 'is-free is-lm' : 'is-free';
        if (b && !past) cls += (i % 7 > 0 && d > 1 && dn > today && bk[dn - 1] ? '' : ' run-l') + (i % 7 < 6 && d < nd && bk[dn + 1] ? '' : ' run-r');
        if (dn === today) cls += ' is-today';
        // foglalt nap csak akkor kattintható, ha a kijelölt érkezéshez távozási nap lehet
        var can = !past && (!b || (pA !== null && pD === null && dn >= pA + MIN && dn === lastDep(pA)));
        var end = dn === pA ? 'a' : dn === pD ? 'd' : '';
        if (end) cls += ' is-pick is-pick-' + end; else if (pD !== null && dn > pA && dn < pD) cls += ' is-in';
        if (end === 'a' && pD !== null) cls += ' has-d';
        html += '<td class="' + cls + '">' + (can || end
          ? '<button type="button" data-dn="' + dn + '" aria-pressed="' + !!end + '" aria-label="' + esc(longDay(dn) + ', ' + (end ? P[lang()][end] : b ? L.booked : lr ? L.free + ', ' + L.lm + ' −' + lm.pct + '%' : L.free)) + '">' + d + (lr ? '<small>−' + lm.pct + '%</small>' : '') + '</button>'
          : '<span>' + d + '</span>' + (past ? '' : '<span class="sr-only"> ' + (b ? L.booked : L.free) + '</span>')) + '</td>';
      }
      if (i % 7 === 6) html += '</tr>';
    }
    var t = document.createElement('table'); t.className = 'avail__cal'; t.innerHTML = html + '</tbody>';
    t.setAttribute('aria-label', only + ', ' + monthName(y, m));
    monthsEl.textContent = ''; monthsEl.appendChild(t); scroller = t;
    rangeEl.textContent = monthName(y, m);
    prevB.disabled = mi === 0; nextB.disabled = mi >= months.length - 1;
    renderPick();
  }

  function render() {
    var keep = scroller ? scroller.scrollTop : 0;
    var L = T[lang()];
    keyEl.innerHTML = '<span class="avail__sw avail__sw--free"></span>' + L.free.toLowerCase() +
      '<span class="avail__sw avail__sw--booked"></span>' + L.booked.toLowerCase() +
      (lm && lm.pct && lm.runs.length ? '<span class="avail__sw avail__sw--lm"></span>' + L.lm + ' −' + lm.pct + '%' : '');
    if (only) { renderMonth(); return; }
    monthsEl.textContent = '';
    scroller = document.createElement('div'); scroller.className = 'avail__month avail__scroll';
    scroller.tabIndex = 0;
    var t = document.createElement('table'); t.className = 'avail__grid'; t.innerHTML = build();
    scroller.appendChild(t); monthsEl.appendChild(scroller);
    mrows = Array.prototype.slice.call(t.querySelectorAll('.avail__mrow'));
    headH = t.tHead.offsetHeight;
    scroller.scrollTop = keep;   // a mai napnál kezdődik (a múltbeli napok nincsenek a listában)
    scroller.addEventListener('scroll', spy, { passive: true });
    spy();
  }

  function rowTop(r) { return r.getBoundingClientRect().top - scroller.getBoundingClientRect().top - headH; }
  function current() { var c = 0; mrows.forEach(function (r, i) { if (rowTop(r) <= 1) c = i; }); return c; }
  function spy() {
    var c = current();
    rangeEl.textContent = mrows[c].getAttribute('data-label');
    prevB.disabled = c === 0 && scroller.scrollTop <= 1;
    nextB.disabled = c >= mrows.length - 1;
  }
  function jump(r) { scroller.scrollTo({ top: scroller.scrollTop + rowTop(r), behavior: 'smooth' }); }
  prevB.addEventListener('click', function () { if (only) { if (mi > 0) { mi--; renderMonth(); } return; } var c = current(); jump(rowTop(mrows[c]) < -1 ? mrows[c] : mrows[Math.max(0, c - 1)]); });
  nextB.addEventListener('click', function () { if (only) { if (mi < months.length - 1) { mi++; renderMonth(); } return; } var c = current(); if (c < mrows.length - 1) jump(mrows[c + 1]); });
  new MutationObserver(function () { if (scroller) render(); }).observe(root, { attributes: true, attributeFilter: ['data-lang', 'lang'] });

  function load() {
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 8000);
    fetch(cfg.url + '/rest/v1/rpc/public_availability', {
      method: 'POST', signal: ctl.signal,
      headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_tenant: cfg.tenant })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        clearTimeout(to);
        if (!Array.isArray(rows)) throw new Error('alak');
        rows.forEach(function (r) {
          if (!r || !r.apartment || !r.arrival || !r.departure) return;
          if (!booked[r.apartment]) booked[r.apartment] = {};
          for (var d = parse(r.arrival), e = parse(r.departure); d < e; d++) booked[r.apartment][d] = 1;
        });
        // az apartmanok sorrendje a kezdőlap három apartmanjáé; ami nincs a válaszban (nincs foglalás), is megjelenik
        if (only) { var o = {}; o[only] = booked[only] || {}; booked = o; }
        apts = only ? [only] : ['Telihold', 'Félhold', 'Holdfény'];
        Object.keys(booked).forEach(function (n) { if (apts.indexOf(n) < 0) apts.push(n); });
        if (only) { listMonths(); makePick(); }
        section.hidden = false;
        render();
      })
      .catch(function () {
        clearTimeout(to);
        var e = section.querySelector('[data-avail-err]'); if (e) e.hidden = false;
        monthsEl.hidden = true; panel.querySelector('.avail__bar').hidden = true;
      });
  }
  // betöltés alatt vázlat-állapot (a valódi táblázat ezt váltja le)
  (function skeleton() {
    var sk = document.createElement('div'); sk.className = 'avail__sk'; sk.setAttribute('aria-hidden', 'true');
    var h = '<div class="avail__sk-head"></div>';
    for (var i = 0; i < 7; i++) h += '<div class="avail__sk-row"><i></i><i></i><i></i><i></i></div>';
    sk.innerHTML = h; monthsEl.appendChild(sk);
  })();
  load();
})();
