/* white lavender wiki, places and story: the map you can move, tables you can sort, and ticks this browser remembers.
   Without this file every page still says everything; it only cannot be moved, sorted or ticked. */
(function () {
  var doc = document;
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
    $$('.rows>li,.table tbody tr').forEach(function (r) { var b = $$('input[data-tick]', r).filter(function (x) { return x.closest('li,tr') === r; })[0]; if (b) r.style.display = on && b.checked ? 'none' : ''; });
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

  /* ---------------------------------------------------------------- tables that sort */
  $$('table.table').forEach(function (t) {
    var body = $('tbody', t), rows = $$('tr', body);
    $$('th', t).forEach(function (th, i) {
      var b = $('button', th);
      if (!b) return;
      b.addEventListener('click', function () {
        var up = th.getAttribute('aria-sort') !== 'ascending';
        $$('th', t).forEach(function (x) { x.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
        rows.sort(function (a, c) {
          var x = a.children[i].dataset.v || a.children[i].textContent.trim().toLowerCase(), y = c.children[i].dataset.v || c.children[i].textContent.trim().toLowerCase();
          var d = !isNaN(x) && !isNaN(y) && x !== '' && y !== '' ? x - y : x < y ? -1 : x > y ? 1 : 0;
          return up ? d : -d;
        });
        rows.forEach(function (r) { body.appendChild(r); });
      });
    });
    var ask = $('[data-filter="' + t.id + '"]');
    if (ask) ask.addEventListener('input', function () {
      var w = ask.value.toLowerCase().trim().split(/\s+/);
      rows.forEach(function (r) { var s = (r.dataset.w || '') + ' ' + r.textContent.toLowerCase(); r.style.display = w.every(function (x) { return s.indexOf(x) >= 0; }) ? '' : 'none'; });
    });
  });

  /* ---------------------------------------------------------------- lists whose rows open, with a field that finds */
  $$('[data-lines]').forEach(function (ask) {
    var box = doc.getElementById(ask.dataset.lines), rows = $$('.lines>li', box);
    ask.addEventListener('input', function () {
      var w = ask.value.toLowerCase().trim().split(/\s+/);
      rows.forEach(function (r) { var s = (r.dataset.w || '') + ' ' + r.textContent.toLowerCase(); r.style.display = w.every(function (x) { return s.indexOf(x) >= 0; }) ? '' : 'none'; });
      $$('section', box).forEach(function (q) { q.style.display = $$('.lines>li', q).some(function (r) { return r.style.display !== 'none'; }) ? '' : 'none'; });
    });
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
    var w = ask ? ask.value.toLowerCase().trim().split(/\s+/).filter(Boolean) : [], found = [];
    rooms.forEach(function (a) {
      var ok = !w.length || w.every(function (x) { return a.dataset.w.indexOf(x) >= 0; });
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
