/* Holdudvar — szabad időpontok. A foglalási rendszer public_availability függvényét hívja
   (csak apartmannév + foglalt időszak jön vissza, vendégadat nem). Ha a lekérés bármiért
   nem sikerül, a szekció rejtve marad: nincs üres vagy hibás naptár.
   Nézet: oszlopok = apartmanok, sorok = napok (több apartman együttes foglalásához). */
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
  var navItem = document.getElementById('nav-szabad');
  var root = document.documentElement;
  var DAY = 86400000;
  var T = {
    hu: { booked: 'Foglalt', free: 'Szabad', day: 'Nap', wd: ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'], loc: 'hu-HU' },
    en: { booked: 'Booked', free: 'Free', day: 'Day', wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], loc: 'en-GB' },
    de: { booked: 'Belegt', free: 'Frei', day: 'Tag', wd: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], loc: 'de-DE' }
  };
  function lang() { var l = root.getAttribute('data-lang') || root.lang; return l === 'en' || l === 'de' ? l : 'hu'; }
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m, d) / DAY); }
  function parse(s) { var p = String(s).split('-'); return dayNum(+p[0], +p[1] - 1, +p[2]); }
  var now = new Date();
  var today = dayNum(now.getFullYear(), now.getMonth(), now.getDate());
  var base = now.getFullYear() * 12 + now.getMonth();   // az első megjeleníthető hónap
  var LAST = 23;                                         // a függvény 24 hónapot ad vissza

  var apts = [], booked = {}, offset = 0;
  var keyEl = document.createElement('p'); keyEl.className = 'avail__key'; monthsEl.before(keyEl);

  function perView() { return 1; }

  function monthName(y, m) {
    return new Date(Date.UTC(y, m, 1)).toLocaleDateString(T[lang()].loc, { year: 'numeric', month: 'long', timeZone: 'UTC' });
  }

  function monthTable(y, m) {
    var L = T[lang()];
    var wrap = document.createElement('div'); wrap.className = 'avail__month';
    var h = document.createElement('h3'); h.textContent = monthName(y, m); wrap.appendChild(h);
    var t = document.createElement('table'); t.className = 'avail__grid';
    var head = '<thead><tr><th scope="col">' + L.day + '</th>' +
      apts.map(function (n) { return '<th scope="col">' + esc(n) + '</th>'; }).join('') + '</tr></thead>';
    var n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), rows = '';
    for (var d = 1; d <= n; d++) {
      var dn = dayNum(y, m, d), past = dn < today;
      if (past) continue;   // a múltbeli napokat nem mutatjuk
      var wdi = (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;   // hétfő = 0
      var cls = (past ? 'is-past' : '') + (wdi >= 4 && wdi <= 5 ? ' is-we' : '');   // péntek, szombat = hétvégi éjszaka
      rows += '<tr class="' + cls.trim() + '"><th scope="row">' + d + '.<span class="wd">' + L.wd[wdi] + '</span></th>';
      apts.forEach(function (name) {
        var b = !!(booked[name] && booked[name][dn]);
        rows += past ? '<td></td>' : '<td class="' + (b ? 'is-booked' : 'is-free') + '"><span class="sr-only">' + (b ? L.booked : L.free) + '</span></td>';
      });
      rows += '</tr>';
    }
    t.innerHTML = head + '<tbody>' + rows + '</tbody>';
    wrap.appendChild(t);
    return wrap;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var k = perView(), maxOff = LAST - (k - 1);
    if (offset > maxOff) offset = maxOff; if (offset < 0) offset = 0;
    monthsEl.textContent = '';
    var names = [];
    for (var j = 0; j < k; j++) {
      var idx = base + offset + j, y = Math.floor(idx / 12), m = idx % 12;
      monthsEl.appendChild(monthTable(y, m));
      names.push(monthName(y, m));
    }
    rangeEl.textContent = k === 1 ? names[0] : names[0] + ' – ' + names[names.length - 1];
    keyEl.innerHTML = '<span class="avail__sw avail__sw--free"></span>' + T[lang()].free.toLowerCase() + '<span class="avail__sw avail__sw--booked"></span>' + T[lang()].booked.toLowerCase();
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
        rows.forEach(function (r) {
          if (!r || !r.apartment || !r.arrival || !r.departure) return;
          if (!booked[r.apartment]) { booked[r.apartment] = {}; }
          for (var d = parse(r.arrival), e = parse(r.departure); d < e; d++) booked[r.apartment][d] = 1;
        });
        // az apartmanok sorrendje a kezdőlap három apartmanjáé; ami nincs a válaszban (nincs foglalás), is megjelenik
        apts = ['Telihold', 'Félhold', 'Holdfény'];
        Object.keys(booked).forEach(function (n) { if (apts.indexOf(n) < 0) apts.push(n); });
        section.hidden = false;
        if (navItem) navItem.hidden = false;
        render();
      })
      .catch(function () { clearTimeout(to); var e = section.querySelector('[data-avail-err]'); if (e) e.hidden = false; monthsEl.hidden = true; panel.querySelector('.avail__bar').hidden = true; });
  }
  load();
})();
