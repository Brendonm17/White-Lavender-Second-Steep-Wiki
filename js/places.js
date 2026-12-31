/* white lavender wiki, places and story: the map you can move, tables you can sort, and ticks this browser remembers.
   Without this file every page still says everything; it only cannot be moved, sorted or ticked. */
(function () {
  var doc = document, WL = window.WL;
  function $(q, el) { return (el || doc).querySelector(q); }
  function $$(q, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(q)); }
  function read(k) { try { return JSON.parse(localStorage.getItem('wl.' + k)) || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem('wl.' + k, JSON.stringify(v)); } catch (e) { } }
  $$('.nojs').forEach(function (e) { e.classList.remove('nojs'); });

  /* ---------------------------------------------------------------- ticks: one box per thing, the same on every page */
  var done = read('done');
  function paint() {
    $$('input[data-tick]').forEach(function (b) {
      b.checked = !!done[b.dataset.tick];
      var row = b.closest('li,tr,.leg');
      if (row) row.classList.toggle('done', b.checked);
    });
    $$('[data-tally]').forEach(function (t) {
      var from = t.dataset.tally ? doc.getElementById(t.dataset.tally) : doc, all = $$('input[data-tick]', from);
      var n = all.filter(function (b) { return b.checked; }).length;
      t.textContent = n + ' of ' + all.length;
      var p = t.parentNode.querySelector('progress');
      if (p) { p.max = all.length || 1; p.value = n; }
    });
    $$('[data-for-tick]').forEach(function (e) { e.classList.toggle('done', !!done[e.dataset.forTick]); });
  }
  doc.addEventListener('change', function (ev) {
    var b = ev.target;
    if (!b.matches || !b.matches('input[data-tick]')) return;
    done = read('done');
    if (b.checked) done[b.dataset.tick] = 1; else delete done[b.dataset.tick];
    write('done', done);
    paint();
    filter();
  });
  var left = $('#onlyleft');
  function filter() {
    if (!left) return;
    var on = left.getAttribute('aria-pressed') === 'true';
    /* a row with a box of its own; else, one that opens, when every box in it is ticked */
    $$('.rows>li,.table tbody tr').forEach(function (r) {
      var all = $$('input[data-tick]', r), own = all.filter(function (x) { return x.closest('li,tr') === r; });
      r.wlDone = on && all.length > 0 && (own.length ? own : all).every(function (x) { return x.checked; });
      see(r);
    });
    tidy();
  }
  if (left) left.addEventListener('click', function () { left.setAttribute('aria-pressed', left.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); filter(); });
  var none = $('#allnew');
  if (none) none.addEventListener('click', function () {
    if (none.dataset.sure) {
      done = read('done');
      $$('input[data-tick]').forEach(function (b) { delete done[b.dataset.tick]; });
      write('done', done); paint(); filter(); none.textContent = none.dataset.word; delete none.dataset.sure;
    } else { none.dataset.word = none.textContent; none.dataset.sure = '1'; none.textContent = 'really clear every tick here?'; }
  });
  paint();
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $$('details', b.dataset.open ? doc.getElementById(b.dataset.open) : doc).forEach(function (d) { d.open = on; });
    });
  });

  /* ---------------------------------------------------------------- the layers of a room's plan */
  $$('.key [data-layer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true', box = b.closest('.plan');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $$('.' + b.dataset.layer, box).forEach(function (p) { p.classList.toggle('off', !on); });
    });
  });

  /* ---------------------------------------------------------------- lists: a row is hidden when it is ticked off (r.wlDone) or not what is asked for (r.wlNot) */
  function see(r) { r.style.display = r.wlDone || r.wlNot ? 'none' : ''; }
  function shown(r) { return r.style.display !== 'none'; }
  /* a heading with nothing left under it goes too */
  function tidy() {
    $$('section').forEach(function (s) { var l = $$(':scope>.rows>li', s); s.style.display = l.length && !l.some(shown) ? 'none' : ''; });
    $$('.in h4+ul.rows').forEach(function (u) { u.style.display = u.previousElementSibling.style.display = $$('li', u).some(shown) ? '' : 'none'; });
  }
  /* the field that finds: rows by a piece of their name (first) or a word of all the rest, and how many there are */
  function finder(ask, rows, name) {
    var told = doc.createElement('p');
    told.className = 'note told'; told.setAttribute('role', 'status'); told.hidden = true;
    ask.closest('.field').insertAdjacentElement('afterend', told);
    rows.forEach(function (r) { r.wlName = WL.plain(name(r)); r.wlRest = WL.plain((r.dataset.w || '') + ' ' + r.textContent); });
    ask.addEventListener('input', function () {
      var q = WL.words(ask.value), n = 0;
      rows.forEach(function (r) { r.wlNot = !WL.finds(r.wlName, r.wlRest, q); if (!r.wlNot) n++; see(r); });
      told.hidden = !q.length; told.textContent = n ? n + ' of ' + rows.length : 'nothing like that. ask for a little less.';
      tidy();
    });
  }
  /* "sort by" with its button, for a list that has no headings to press: on a phone, or with columns folded away */
  function sortbar(before, options, go) {
    var bar = doc.createElement('div'), drop = doc.createElement('span'), pick = doc.createElement('select'), turn = doc.createElement('button');
    bar.className = 'sortbar'; drop.className = 'drop'; pick.className = turn.className = 'tog';
    pick.setAttribute('aria-label', 'sort by'); pick.autocomplete = 'off'; turn.title = 'turn it round';
    options.forEach(function (x) { var o = doc.createElement('option'); o.value = x[0]; o.textContent = x[1]; pick.appendChild(o); });
    drop.appendChild(pick); bar.appendChild(doc.createTextNode('sort by')); bar.appendChild(drop); bar.appendChild(turn);
    before.parentNode.insertBefore(bar, before);
    pick.addEventListener('change', function () { go(pick.value, false); });
    turn.addEventListener('click', function () { go(pick.value, true); });
    return { box: bar, set: function (k, says) { pick.value = k; turn.textContent = says; turn.hidden = !says; } };
  }

  /* ---------------------------------------------------------------- tables that sort */
  $$('table.table').forEach(function (t) {
    var body = $('tbody', t), rows = $$('tr', body), heads = $$('thead th', t).filter(function (th) { return $('button', th); }), now = null, bar, more = $('input[id^=more-]', t.closest('.four') || t);
    if (heads.length) {
      rows.forEach(function (r, i) { r.at = i; });
      var place = function (th) { return Array.prototype.indexOf.call(th.parentNode.children, th); };
      /* a cell's worth: a number, words without their "the", or null for an empty one, which goes last either way round */
      var worth = function (r, i) { var c = r.children[i], v = c.dataset.v || c.textContent.trim(); return !c.textContent.trim() ? null : isNaN(v) ? WL.az(v) : +v; };
      var by = function (th, up) {
        var i = place(th), words = false;
        rows.forEach(function (r) { r.wl = worth(r, i); words = words || typeof r.wl === 'string'; });
        rows.sort(function (a, c) {
          var x = a.wl, y = c.wl, d = x === null || y === null ? (x === null) - (y === null) : (x < y ? -1 : x > y ? 1 : 0) * (up ? 1 : -1);
          return d || a.at - c.at;
        });
        rows.forEach(function (r) { body.appendChild(r); });
        heads.forEach(function (x) { x.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
        now = th;
        if (more && i > 3) more.checked = true;
        bar.set(String(heads.indexOf(th)), (words ? ['a to z', 'z to a'] : th.textContent === 'act' ? ['earliest first', 'latest first'] : th.textContent === 'level' ? ['lowest first', 'highest first'] : ['least first', 'most first'])[up ? 0 : 1]);
      };
      /* the first press: words from a, act and level from the lowest, what is counted from the most */
      var press = function (th, turn) { by(th, turn && now === th ? th.getAttribute('aria-sort') !== 'ascending' : !('most' in th.dataset)); };
      heads.forEach(function (th) { $('button', th).addEventListener('click', function () { press(th, true); }); });
      now = $('th[aria-sort]', t);
      bar = sortbar(t.closest('.scroll') || t, (now ? [] : [['', 'nothing yet']]).concat(heads.map(function (th, i) { return [String(i), th.textContent]; })), function (k, turn) { if (k !== '') press(heads[+k], turn); });
      if (!more) bar.box.classList.add('small');
      if (now) by(now, now.getAttribute('aria-sort') === 'ascending'); else bar.set('', '');
    }
    var ask = t.id && $('[data-filter="' + t.id + '"]');
    if (ask) finder(ask, rows, function (r) { return r.children[0].dataset.v || r.children[0].textContent; });
  });

  /* ---------------------------------------------------------------- lists whose rows open: a field that finds, and one list from a to z */
  $$('[data-lines]').forEach(function (ask) {
    var box = doc.getElementById(ask.dataset.lines), rows = $$('.lines>li', box), parts = $$('section', box), name = function (r) { return $('.what b', r).textContent; };
    finder(ask, rows, name);
    if (parts.length < 2) return;
    var one = doc.createElement('section'), list = doc.createElement('ul'), sorted = rows.slice().sort(function (a, c) { return WL.az(name(a)) < WL.az(name(c)) ? -1 : 1; });
    one.hidden = true; list.className = 'rows lines'; one.appendChild(list); parts[0].parentNode.insertBefore(one, parts[0]);
    rows.forEach(function (r) {
      var act = doc.createElement('span');
      act.className = 'right'; act.textContent = $('h2', r.closest('section')).textContent.split(',')[0]; act.hidden = true;
      r.wlHome = r.parentNode; r.wlAct = act; $('summary', r).appendChild(act);
    });
    var down = false, bar = sortbar(one, [['', 'act'], ['n', 'name']], function (k, turn) {
      var az = k === 'n';
      down = az && turn && !down;
      one.hidden = !az;
      (az ? down ? sorted.slice().reverse() : sorted : rows).forEach(function (r) { (az ? list : r.wlHome).appendChild(r); r.wlAct.hidden = !az; });
      bar.set(k, az ? down ? 'z to a' : 'a to z' : '');
      tidy();
    });
    bar.set('', '');
  });

  /* ---------------------------------------------------------------- the map of everything */
  var see = $('.mapbox .see');
  if (!see) return;
  var svg = $('svg', see), full = svg.getAttribute('viewBox').split(' ').map(Number), view = full.slice(), say = $('.saywhere');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  function show() {
    svg.setAttribute('viewBox', view.map(function (v) { return Math.round(v * 10) / 10; }).join(' '));
    svg.style.setProperty('--m', Math.max(.9, Math.min(2.3, view[2] / 3600)).toFixed(2));     /* far away the marks grow, so they can still be seen */
  }
  function scale() { var r = svg.getBoundingClientRect(); return Math.min(r.width / view[2], r.height / view[3]); }
  function at(ev) { var r = svg.getBoundingClientRect(), k = scale(); return [view[0] + view[2] / 2 + (ev.clientX - r.left - r.width / 2) / k, view[1] + view[3] / 2 + (ev.clientY - r.top - r.height / 2) / k]; }
  function zoom(f, p) {
    var w = Math.max(900, Math.min(full[2] * 1.15, view[2] * f)), g = w / view[2];
    p = p || [view[0] + view[2] / 2, view[1] + view[3] / 2];
    view = [p[0] - (p[0] - view[0]) * g, p[1] - (p[1] - view[1]) * g, view[2] * g, view[3] * g];
    show();
  }
  function go(box, most) {
    var w = Math.max(box[2] * 1.5, most || 1500), h = Math.max(box[3] * 1.5, w * full[3] / full[2]);
    w = Math.max(w, h * full[2] / full[3]); h = w * full[3] / full[2];
    view = [box[0] + box[2] / 2 - w / 2, box[1] + box[3] / 2 - h / 2, w, h];
    show();
  }
  svg.addEventListener('wheel', function (ev) { ev.preventDefault(); zoom(ev.deltaY > 0 ? 1.25 : .8, at(ev)); }, { passive: false });
  var held = {}, moved = 0, gap = 0;
  see.addEventListener('pointerdown', function (ev) { held[ev.pointerId] = [ev.clientX, ev.clientY]; moved = 0; gap = 0; });
  see.addEventListener('pointermove', function (ev) {
    if (!held[ev.pointerId]) return;
    var ids = Object.keys(held), k = scale(), was = held[ev.pointerId];
    if (ids.length === 1) {
      view[0] -= (ev.clientX - was[0]) / k; view[1] -= (ev.clientY - was[1]) / k;
      moved += Math.abs(ev.clientX - was[0]) + Math.abs(ev.clientY - was[1]);
      if (moved > 6) { see.classList.add('held'); try { see.setPointerCapture(ev.pointerId); } catch (e) { } }
      show();
    }
    held[ev.pointerId] = [ev.clientX, ev.clientY];
    if (ids.length === 2) {
      var a = held[ids[0]], b = held[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoom(gap / d, at({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }));
      gap = d; moved = 99;
    }
  });
  function drop(ev) { delete held[ev.pointerId]; gap = 0; see.classList.remove('held'); }
  see.addEventListener('pointerup', drop); see.addEventListener('pointercancel', drop); see.addEventListener('pointerleave', drop);
  see.addEventListener('click', function (ev) { if (moved > 6) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  see.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
  $$('[data-zoom]').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.zoom === '0') { view = full.slice(); show(); } else zoom(+b.dataset.zoom); }); });
  svg.setAttribute('tabindex', '0');
  svg.addEventListener('keydown', function (ev) {
    var s = view[2] * .12, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
    if (m && ev.target === svg) { view[0] += m[0]; view[1] += m[1]; show(); ev.preventDefault(); }
    if (ev.key === '+' || ev.key === '=') zoom(.8);
    if (ev.key === '-') zoom(1.25);
  });
  if (see.clientWidth < 700) {
    var home = $('a.room[data-room="plant-pot-village"]', svg), box = home && home.getBBox();
    if (box && box.width) { var w = full[2] / 4, h = full[3] / 4; view = [box.x + box.width / 2 - w / 2, box.y + box.height / 2 - h / 2, w, h]; }
  }
  show();
  $$('[data-marks]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $$('.mark.' + b.dataset.marks, svg).forEach(function (m) { m.classList.toggle('off', !on); });
    });
  });
  var rooms = $$('a.room', svg), acts = $$('[data-act-only]'), ask = $('#mapask'), hits = $('.hits'), only = '';
  function light() {
    var w = ask ? WL.words(ask.value) : [], found = [];
    rooms.forEach(function (a) {
      var ok = WL.finds(WL.plain(a.dataset.name), WL.plain(a.dataset.w), w);
      a.classList.toggle('hit', !!w.length && ok);
      a.classList.toggle('dim', (!!w.length && !ok) || (!!only && a.dataset.act !== only));
      if (w.length && ok) found.push(a);
    });
    if (!hits) return;
    hits.textContent = '';
    if (w.length) {
      found.slice(0, 24).forEach(function (a) { var l = doc.createElement('a'); l.href = a.getAttribute('href'); l.textContent = a.dataset.name; hits.appendChild(l); });
      if (say) say.textContent = found.length ? found.length + (found.length === 1 ? ' place' : ' places') : 'nothing on the map is called that';
    }
    return found;
  }
  if (ask) {
    ask.addEventListener('input', light);
    ask.addEventListener('keydown', function (ev) { if (ev.key !== 'Enter') return; var f = light() || []; if (f.length) { var b = f[0].getBBox(); go([b.x, b.y, b.width, b.height]); } });
  }
  acts.forEach(function (b) {
    b.addEventListener('click', function () {
      only = only === b.dataset.actOnly ? '' : b.dataset.actOnly;
      acts.forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.actOnly === only ? 'true' : 'false'); });
      light();
    });
  });
  rooms.forEach(function (a) {
    function tell() { if (say) say.textContent = a.dataset.say; }
    a.addEventListener('pointerenter', tell); a.addEventListener('focus', tell);
  });
  function hash() {
    var k = location.hash.slice(1), a = k && rooms.filter(function (r) { return r.dataset.room === k || r.dataset.region === k; });
    if (!a || !a.length) return;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    a.forEach(function (r) { var b = r.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); if (a.length === 1) r.classList.add('hit'); });
    go([x0, y0, x1 - x0, y1 - y0], 2200);
  }
  window.addEventListener('hashchange', hash);
  show();
  hash();
})();
