/* Holdudvar — szabad időpontok. A foglalási rendszer public_availability függvényét hívja
   (csak apartmannév + foglalt időszak jön vissza, vendégadat nem). Ha a lekérés bármiért
   nem sikerül, a szekció rejtve marad: nincs üres vagy hibás naptár. */
(function () {
  'use strict';
  var section = document.getElementById('szabad');
  var cfgEl = document.getElementById('avail-config');
  if (!section || !cfgEl) return;
  var cfg; try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var panel = section.querySelector('[data-avail]');
  var tabsEl = panel.querySelector('[data-avail-tabs]');
  var monthsEl = panel.querySelector('[data-avail-months]');
  var rangeEl = panel.querySelector('[data-avail-range]');
  var prevB = panel.querySelector('[data-avail-prev]');
  var nextB = panel.querySelector('[data-avail-next]');
  var root = document.documentElement;
  var DAY = 86400000;
  var T = {
    hu: { booked: 'foglalt', free: 'szabad', wd: ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'], loc: 'hu-HU' },
    en: { booked: 'booked', free: 'free', wd: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], loc: 'en-GB' },
    de: { booked: 'belegt', free: 'frei', wd: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], loc: 'de-DE' }
  };
  function lang() { var l = root.getAttribute('data-lang') || root.lang; return l === 'en' || l === 'de' ? l : 'hu'; }
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m, d) / DAY); }
  function parse(s) { var p = String(s).split('-'); return dayNum(+p[0], +p[1] - 1, +p[2]); }
  var now = new Date();
  var today = dayNum(now.getFullYear(), now.getMonth(), now.getDate());
  var base = now.getFullYear() * 12 + now.getMonth();   // az első megjeleníthető hónap
  var LAST = 23;                                         // a függvény 24 hónapot ad vissza

  var apts = [], booked = {}, cur = 0, offset = 0;

  function perView() { return window.matchMedia('(max-width: 720px)').matches ? 1 : 2; }

  function renderTabs() {
    tabsEl.textContent = '';
    apts.forEach(function (name, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'avail__tab'; b.textContent = name;
      b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
      b.addEventListener('click', function () { cur = i; render(); });
      tabsEl.appendChild(b);
    });
  }

  function monthName(y, m) {
    var s = new Date(Date.UTC(y, m, 1)).toLocaleDateString(T[lang()].loc, { year: 'numeric', month: 'long', timeZone: 'UTC' });
    return s;
  }

  function monthTable(y, m) {
    var L = T[lang()], set = booked[apts[cur]] || {};
    var wrap = document.createElement('div'); wrap.className = 'avail__month';
    var h = document.createElement('h3'); h.textContent = monthName(y, m); wrap.appendChild(h);
    var t = document.createElement('table'); t.className = 'avail__grid';
    var hr = '<thead><tr>' + L.wd.map(function (w) { return '<th scope="col">' + w + '</th>'; }).join('') + '</tr></thead>';
    var first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;   // hétfő = 0
    var n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var rows = '<tr>', c = 0, i, d, cls, label;
    for (i = 0; i < first; i++) { rows += '<td class="is-empty"></td>'; c++; }
    for (d = 1; d <= n; d++) {
      var dn = dayNum(y, m, d), past = dn < today, bk = !!set[dn];
      cls = bk ? 'is-booked' : 'is-free'; if (past) cls += ' is-past';
      label = past ? '' : ' <span class="sr-only">(' + (bk ? L.booked : L.free) + ')</span>';
      rows += '<td class="' + cls + '">' + d + label + '</td>';
      if (++c % 7 === 0 && d < n) rows += '</tr><tr>';
    }
    while (c % 7) { rows += '<td class="is-empty"></td>'; c++; }
    t.innerHTML = hr + '<tbody>' + rows + '</tr></tbody>';
    wrap.appendChild(t);
    return wrap;
  }

  function render() {
    var k = perView(), maxOff = LAST - (k - 1);
    if (offset > maxOff) offset = maxOff; if (offset < 0) offset = 0;
    renderTabs();
    monthsEl.textContent = '';
    var names = [];
    for (var j = 0; j < k; j++) {
      var idx = base + offset + j, y = Math.floor(idx / 12), m = idx % 12;
      monthsEl.appendChild(monthTable(y, m));
      names.push(monthName(y, m));
    }
    rangeEl.textContent = k === 1 ? names[0] : names[0] + ' – ' + names[names.length - 1];
    prevB.disabled = offset <= 0; nextB.disabled = offset >= maxOff;
  }

  prevB.addEventListener('click', function () { offset -= perView(); render(); });
  nextB.addEventListener('click', function () { offset += perView(); render(); });
  window.addEventListener('resize', function () { if (!section.hidden) render(); });
  new MutationObserver(function () { if (!section.hidden) render(); }).observe(root, { attributes: true, attributeFilter: ['data-lang', 'lang'] });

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
        var order = [];
        rows.forEach(function (r) {
          if (!r || !r.apartment || !r.arrival || !r.departure) return;
          if (!booked[r.apartment]) { booked[r.apartment] = {}; }
          for (var d = parse(r.arrival), e = parse(r.departure); d < e; d++) booked[r.apartment][d] = 1;
        });
        // az apartmanok sorrendje a kezdőlap három apartmanjáé; ami nincs a válaszban (nincs foglalás), is megjelenik
        apts = ['Telihold', 'Félhold', 'Holdfény'];
        Object.keys(booked).forEach(function (n) { if (apts.indexOf(n) < 0) apts.push(n); });
        section.hidden = false;
        render();
      })
      .catch(function () { clearTimeout(to); section.hidden = true; });
  }
  load();
})();
