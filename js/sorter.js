/* a page that is one big table (pages.Writer.sorter): sort by any number, show only some, choose the columns, four things side by side.
   #cols: [{k key, t title, live a sum of sums.js, on shown at first, few the smaller the better, az words in their order, i icon}], #rows: {id: {n, u, act, o, t: {group: [words]}, v: {key: [number, words]}, w, g}} */
(function () {
  var WL = window.WL, doc = document, table = doc.querySelector('table.gear');
  if (!table) return;
  var $ = WL.one, $$ = WL.all, make = WL.make, icon = WL.icon, root = WL.root;
  var cols = JSON.parse($('#cols').textContent), data = JSON.parse($('#rows').textContent), byKey = {}, here = doc.body.dataset.page;
  cols.forEach(function (c) { byKey[c.k] = c; });
  var body = table.tBodies[0], rows = $$('tr', body), on = {}, first = table.dataset.sort, sort = { k: first, turned: false }, lent = '', chosen = WL.keep('versus ' + here) || [];
  var word = $('#word'), told = $('#told'), picked = $('#sortby'), base = table.dataset.base, wrap = $('.bigwrap'), turn = $('#turn'), some = $$('summary').filter(function (s) { return $('[data-f]', s.parentNode); })[0];
  rows.forEach(function (tr, i) {
    var e = tr.wl = data[tr.dataset.id];
    e.at = i; e.az = WL.az(e.n); e.name = WL.plain(e.n);
    e.rest = WL.plain(e.w + ' ' + Object.keys(e.t).map(function (g) { return e.t[g].join(' '); }).join(' '));
  });
  chosen = chosen.filter(function (id) { return data[id]; });

  /* one thing's value in a column: [number to sort by, words to show] or null */
  function cell(e, k) {
    var c = byKey[k];
    if (k === 'n') return [0, e.n];
    if (k === 'act') return e.act ? [e.act, e.act > 5 ? 'next steep' : String(e.act)] : null;
    if (c && c.live) return e.live && e.live[k] !== undefined ? [e.live[k], k === 'second' || /^d\d$/.test(k) ? e.live[k].toFixed(1) : String(e.live[k])] : null;
    if (k.indexOf('s:') === 0) { var i = WL.five.indexOf(k.slice(2)), v = e.g ? e.g.s[i] : 0; return v ? [v, v + '%'] : null; }
    return e.v[k] || null;
  }
  function sums(e) {
    if (!e.g) return;
    var g = e.g, st = WL.bug.st, up = Math.min(WL.bug.up, g.top || 0), v = {};
    if (g.c === 'weapon') v = WL.weapon(g, st, up);
    else if (g.r) { WL.share(g, st, up).forEach(function (d, i) { v['d' + i] = Math.round(d * 10) / 10; }); v.poise = Math.round(g.poise[up] * 10) / 10; }
    else if (g.c === 'spell') v.spell = WL.spell(g, st, up);
    e.live = v;
  }
  function paint(tr, k) {
    var td = $('td[data-c="' + k + '"]', tr), x = cell(tr.wl, k);
    if (!td) return;
    if (k.indexOf('s:') !== 0) td.textContent = x ? x[1] : '-';
    td.classList.toggle('z', !x);
  }
  function measure() {
    var live = cols.filter(function (c) { return c.live; });
    rows.forEach(function (tr) { sums(tr.wl); live.forEach(function (c) { paint(tr, c.k); }); });
    order();
  }
  /* the best first: the most of it, or the least where less is better; words and acts from their beginning. Turned: the other way */
  function rises() { var c = byKey[sort.k] || {}; return (sort.k === 'n' || sort.k === 'act' || !!c.few || !!c.az) !== sort.turned; }
  function byName(a, b) { return a.az < b.az ? -1 : a.az > b.az ? 1 : 0; }
  function order() {
    var c = byKey[sort.k] || {}, up = rises(), way = up ? 1 : -1, says = sort.k === 'n' || c.az ? ['a to z', 'z to a'] : sort.k === 'act' ? ['earliest first', 'latest first'] : ['least first', 'most first'];
    rows.sort(function (p, q) {
      var a = p.wl, b = q.wl, x = cell(a, sort.k), y = cell(b, sort.k), d;
      if (!x || !y) d = x ? -1 : y ? 1 : 0;       // what has none of it goes last, either way round
      else d = (sort.k === 'n' ? byName(a, b) : x[0] - y[0]) * way;
      return d || byName(a, b) || (a.act || 9) - (b.act || 9) || a.at - b.at;
    });
    var frag = doc.createDocumentFragment();
    rows.forEach(function (r) { frag.appendChild(r); });
    body.appendChild(frag);
    $$('thead th[data-k]', table).forEach(function (th) {
      if (th.dataset.k === sort.k) th.setAttribute('aria-sort', up ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
    });
    picked.value = sort.k; turn.textContent = says[up ? 0 : 1];
    fit(); show();
  }
  function show() {
    var q = WL.words(word.value), n = 0, set = [];
    rows.forEach(function (tr) {
      var e = tr.wl, ok = WL.finds(e.name, e.rest, q);
      Object.keys(on).forEach(function (g) {
        if (!ok || !on[g].length) return;
        ok = on[g].some(function (v) { return g === 'act' ? !!e.act && e.act <= +v : g === 'o' ? e.o === v : (e.t[g] || []).indexOf(v) >= 0; });
      });
      tr.hidden = !ok; if (ok) n++;
    });
    told.textContent = n === rows.length ? 'all ' + n + ' ' + table.dataset.count : n + ' of ' + rows.length;
    $('#none').hidden = n > 0;
    Object.keys(on).forEach(function (g) { on[g].forEach(function (v) { set.push(g === 'act' ? 'up to act ' + v : v); }); });
    if (some) some.textContent = 'show only some' + (set.length ? ': ' + set.join(', ') : '');
    save();
  }
  /* a list sorted by a number it does not show borrows that column, beside the name, until it is sorted by something else */
  function by(k, turned) {
    if (lent && lent !== k) { column(lent, false); lent = ''; }
    if (!head(k)) { lent = k; column(k, true); }
    sort = { k: k, turned: !!turned };
    order();
  }
  table.tHead.addEventListener('click', function (ev) { var th = ev.target.closest('th[data-k]'); if (th) by(th.dataset.k, sort.k === th.dataset.k && !sort.turned); });
  picked.addEventListener('change', function () { by(picked.value); });
  turn.addEventListener('click', function () { by(sort.k, !sort.turned); });
  word.addEventListener('input', show);
  $$('[data-f]').forEach(function (b) {
    b.addEventListener('click', function () {
      var g = b.dataset.f, v = b.dataset.v, l = on[g] = on[g] || [], i = l.indexOf(v);
      if (g === 'act') on[g] = i >= 0 ? [] : [v];
      else if (i >= 0) l.splice(i, 1); else l.push(v);
      press(); show();
    });
  });
  function press() { $$('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', String((on[b.dataset.f] || []).indexOf(b.dataset.v) >= 0)); }); }
  $('#clear').addEventListener('click', function () {
    on = {}; word.value = ''; press();
    if (lent) { column(lent, false); lent = ''; }
    cols.forEach(function (c) { column(c.k, !!c.on); });
    by(first);
  });
  /* back from a thing's page, or the page loaded again: the list stands as it was left */
  function save() {
    try { sessionStorage.setItem('wl.list ' + here, JSON.stringify({ k: sort.k, turned: sort.turned, on: on, q: word.value, c: cols.filter(function (c) { return c.k !== lent && head(c.k); }).map(function (c) { return c.k; }) })); } catch (e) { }
  }
  function left() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    try { return nav && nav.type !== 'navigate' && JSON.parse(sessionStorage.getItem('wl.list ' + here)); } catch (e) { return null; }
  }
  function restore(s) {
    if (!s || !(s.k === 'n' || byKey[s.k])) return;
    on = s.on; word.value = s.q; press();
    cols.forEach(function (c) { column(c.k, s.c.indexOf(c.k) >= 0); });
    by(s.k, s.turned);
  }

  /* a column more or less: its cells are made when somebody asks for them */
  function head(k) { return $('thead th[data-k="' + CSS.escape(k) + '"]', table); }
  function column(k, want) {
    var th = head(k), box = $('[data-col="' + CSS.escape(k) + '"]'), c = byKey[k], next, at;
    if (box) box.checked = want && k !== lent;
    if (want && !th && c) {
      th = make('th'); th.scope = 'col'; th.dataset.k = k;
      var b = make('button', '', c.i ? '' : c.t);
      if (c.i) { b.title = c.t; b.appendChild(icon(c.i)); b.appendChild(make('span', 'sr', c.t)); }
      th.appendChild(b);
      /* its place: beside the name when it is borrowed, else where the columns' own order has it */
      if (k === lent) next = head('n').nextElementSibling;
      else for (at = cols.indexOf(c) + 1; at < cols.length && !next; at++) if (cols[at].k !== lent) next = head(cols[at].k);
      at = next ? Array.prototype.indexOf.call(next.parentNode.children, next) : -1;
      table.tHead.rows[0].insertBefore(th, next || null);
      rows.forEach(function (tr) {
        var td = make('td'), x;
        td.dataset.c = k; td.dataset.m = c.t; x = cell(tr.wl, k); td.textContent = x ? x[1] : '-'; td.classList.toggle('z', !x);
        tr.insertBefore(td, at < 0 ? null : tr.children[at]);
      });
    } else if (!want && th) {
      th.remove(); rows.forEach(function (tr) { var td = $('td[data-c="' + CSS.escape(k) + '"]', tr); if (td) td.remove(); });
    }
  }
  /* more columns than the page is wide: the table slides in its own frame and the names stay */
  function fit() { wrap.classList.remove('over'); wrap.classList.toggle('over', table.offsetWidth > wrap.clientWidth + 1); }
  addEventListener('resize', fit);
  $$('[data-col]').forEach(function (b) {
    b.addEventListener('change', function () {
      var k = b.dataset.col;
      if (lent === k) { column(k, false); lent = ''; }        // from here on it is one of the chosen
      column(k, b.checked);
      if (!b.checked && sort.k === k) by('n'); else { fit(); save(); }
    });
  });

  /* side by side */
  var tray = $('.tray'), names = $('#chosen'), dlg = $('#versus');
  function lay() {
    WL.keep('versus ' + here, chosen);
    $$('.box', body).forEach(function (b) { b.checked = chosen.indexOf(b.value) >= 0; });
    tray.classList.toggle('on', chosen.length > 0);
    names.textContent = chosen.map(function (id) { return data[id].n; }).join(' / ');
    $('#compare').disabled = chosen.length < 2;
    $('#compare').textContent = chosen.length < 2 ? 'pick one more' : 'side by side';
  }
  body.addEventListener('change', function (ev) {
    var id = ev.target.value, i = chosen.indexOf(id);
    if (i >= 0) chosen.splice(i, 1); else { chosen.push(id); if (chosen.length > 4) chosen.shift(); }
    lay();
  });
  $('#forget').addEventListener('click', function () { chosen = []; lay(); });
  $('#compare').addEventListener('click', function () { versus(); dlg.showModal(); });
  $('#shut').addEventListener('click', function () { dlg.close(); });
  function versus() {
    var t = $('.versus', dlg), es = chosen.map(function (id) { return data[id]; }), hr = make('tr'), h = make('thead'), b = make('tbody');
    t.textContent = '';
    hr.appendChild(make('th', '', ''));
    es.forEach(function (e) {
      var th = make('th'), im = make('img'), a = make('a', '', e.n);
      if (e.p) { im.src = root + (typeof e.p === 'string' ? e.p : 'img/items/' + e.u + '.png'); im.alt = ''; im.width = im.height = 112; th.appendChild(im); th.appendChild(make('br')); }
      a.href = root + base + '/' + e.u + '.html'; th.appendChild(a); hr.appendChild(th);
    });
    h.appendChild(hr); t.appendChild(h);
    var groups = {};
    es.forEach(function (e) { Object.keys(e.t).forEach(function (g) { groups[g] = 1; }); });
    function line(name, vs, nums, few) {
      if (vs.every(function (v) { return v === '-'; })) return;
      var tr = make('tr'), th = make('th', '', name), real = nums.filter(function (v) { return v !== null; }), best = null;
      if (real.length > 1 && real.some(function (v) { return v !== real[0]; })) best = Math[few ? 'min' : 'max'].apply(null, real);
      else if (real.length === 1 && vs.length > 1 && !few) best = real[0];
      th.scope = 'row'; tr.appendChild(th);
      vs.forEach(function (v, i) { tr.appendChild(make('td', best !== null && nums[i] === best ? 'best' : '', v)); });
      b.appendChild(tr);
    }
    cols.forEach(function (c) {
      var x = es.map(function (e) { return cell(e, c.k); });
      line(c.t, x.map(function (v) { return v ? v[1] : '-'; }), x.map(function (v) { return v && c.k !== 'act' ? v[0] : null; }), c.few);
    });
    Object.keys(groups).forEach(function (g) { line(g, es.map(function (e) { return (e.t[g] || ['-']).join(', '); }), es.map(function () { return null; })); });
    t.appendChild(b);
  }
  var was = left();
  WL.watch(measure); lay(); restore(was);
  var ask = /[?&]q=([^&]*)/.exec(location.search);
  if (ask) { word.value = decodeURIComponent(ask[1]); show(); }
})();

/* on a phone the list comes first: your bug's numbers open at a touch */
(function () {
  var bug = document.querySelector('.tools .bug');
  if (!bug || !window.matchMedia('(max-width:640px)').matches) return;
  var b = document.createElement('button');
  b.className = 'tog';
  function show(open) { bug.classList.toggle('shut', !open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'fold it away' : 'set your stats'; }
  b.addEventListener('click', function () { show(bug.classList.contains('shut')); });
  bug.querySelector('h2').after(b);
  show(false);
})();
