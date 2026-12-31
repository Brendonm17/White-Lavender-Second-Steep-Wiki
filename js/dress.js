/* the dressing table: a whole bug, how it looks and every number that comes of it. WL.dress: the things (parts/things.py,
   dressing); the sums are in whole.js, the figure in bug3d.js (it comes when the page stands). The address holds the bug, so a
   link gives it to somebody else. */
(function () {
  var WL = window.WL, $ = WL.one, $$ = WL.all, make = WL.make, L = WL.levels, D = WL.dress, box = $('#sum');
  if (!box) return;
  var EIGHT = WL.eight, WORN = WL.worn,
    UP = ['weapon', 'off', 'head', 'body', 'feet'], KIND = { off: ['shield', 'tome'], spell1: ['spell'], spell2: ['spell'], spell3: ['spell'], spell4: ['spell'] };
  /* its stats are those of "your bug" on every page. l: its own looks, the numbers of the game's look code (PortLook) */
  function empty(l) { return { w: {}, u: {}, s: WL.stats(), g: 0, l: l || [] }; }
  function round(x, n) { var p = Math.pow(10, n || 0); return Math.round(x * p) / p; }
  function pct(x) { return round(x * 100, 1) + '%'; }

  /* the bug as words for an address, and back: w=3,off=.. */
  function write(b) {
    var p = [];
    WORN.forEach(function (k) { if (b.w[k]) p.push(k + '=' + b.w[k] + (b.u[k] ? '+' + b.u[k] : '')); });
    p.push('stats=' + EIGHT.map(function (k) { return b.s[k]; }).join('.'));
    if (b.g) p.push('both=1');
    if (b.l.some(Boolean)) p.push('look=' + b.l.join('.').replace(/(\.0)+$/, ''));
    return p.join('&');
  }
  function read(t) {
    var b = empty();
    t.replace(/^#/, '').split('&').forEach(function (p) {
      var q = p.split('='), k = q[0], v = q[1] || '';
      if (WORN.indexOf(k) >= 0 && D[parseInt(v, 10)] && (KIND[k] || [k]).indexOf(D[parseInt(v, 10)].c) >= 0) { b.w[k] = String(parseInt(v, 10)); b.u[k] = Math.min(+(v.split('+')[1] || 0) || 0, D[b.w[k]].top || 0); }
      if (k === 'stats') v.split('.').forEach(function (n, i) { if (EIGHT[i]) b.s[EIGHT[i]] = Math.max(1, Math.min(99, +n || 1)); });
      if (k === 'both') b.g = 1;
      if (k === 'look') b.l = v.split('.').slice(0, 11).map(function (n) { return parseInt(n, 10) || 0; });
    });
    if (b.w.off && b.w.weapon && D[b.w.weapon].h === 2) b.w.off = '';
    return b;
  }
  var bug = location.hash.length > 1 ? read(location.hash) : read((WL.keep('dress') || '').replace(/&?stats=[^&]*/, '')), newest = '';

  /* the pickers */
  WORN.forEach(function (k) {
    var s = $('[data-wear="' + k + '"]'), kinds = KIND[k] || [k], none = make('option', '', k === 'weapon' ? 'bare hands' : 'nothing');
    none.value = ''; s.appendChild(none);
    kinds.forEach(function (c) {
      var into = s;
      if (kinds.length > 1) { into = make('optgroup'); into.label = c + 's'; s.appendChild(into); }
      Object.keys(D).filter(function (i) { return D[i].c === c; }).sort(function (a, b) { return WL.az(D[a].n) < WL.az(D[b].n) ? -1 : 1; }).forEach(function (i) {
        var o = make('option', '', D[i].n); o.value = i; into.appendChild(o);
      });
    });
    s.addEventListener('change', function () { wear(k, s.value); });
  });
  function wear(k, v) {
    bug.w[k] = v;
    if (k === 'off' && v && D[bug.w.weapon] && D[bug.w.weapon].h === 2) bug.w.weapon = '';
    if (k === 'weapon' && D[v] && D[v].h === 2) bug.w.off = '';
    newest = v || newest;
    draw();
  }
  UP.forEach(function (k) { var s = $('[data-up="' + k + '"]'); s.addEventListener('change', function () { bug.u[k] = +s.value; draw(); }); });
  $$('[data-stat]').forEach(function (i) { i.addEventListener('input', function () { bug.s[i.dataset.stat] = Math.max(1, Math.min(99, Math.round(+i.value) || 1)); draw(true); }); });
  $('#grip').addEventListener('change', function () { bug.g = this.checked ? 1 : 0; draw(); });
  $('#undress').addEventListener('click', function () { bug = empty(bug.l); EIGHT.forEach(function (k) { bug.s[k] = 1; }); draw(); });        // its own looks stay
  $('#copy').addEventListener('click', function () {
    var u = location.href.split('#')[0] + '#' + write(bug), done = function () { $('#copied').textContent = 'copied. whoever opens it sees this bug'; };
    history.replaceState(null, '', '#' + write(bug));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { $('#copied').textContent = 'the address of this page is the link now'; });
    else $('#copied').textContent = 'the address of this page is the link now';
  });

  /* ------------------------------------------------------------------------------------------------ the numbers */
  function rows(l) { return '<dl class="sums">' + l.filter(Boolean).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function part(h, l) { return '<h3 class="tag">' + h + '</h3>' + rows(l); }
  function folded(k, l) { $('#has-' + k).hidden = !l.length; $('#sum-' + k).innerHTML = rows(l); }
  function draw(typing) {
    WORN.forEach(function (k) {
      var s = $('[data-wear="' + k + '"]'), e = D[bug.w[k]], pic = $('[data-pic="' + k + '"]');
      s.value = bug.w[k] || '';
      var old = $('img', pic); if (old) old.remove();
      $('.i', pic).style.display = e && e.pic ? 'none' : '';
      if (e && e.pic) { var im = make('img'); im.src = WL.root + 'img/items/' + e.u + '.png'; im.alt = ''; pic.appendChild(im); }
      var u = $('[data-up="' + k + '"]');
      if (u) {
        var top = e ? e.top || 0 : 0;
        if (u.options.length !== top + 1) { u.textContent = ''; for (var i = 0; i <= top; i++) { var o = make('option', '', '+' + i); o.value = i; u.appendChild(o); } }
        bug.u[k] = Math.min(bug.u[k] || 0, top); u.value = bug.u[k]; u.disabled = !top;
      }
    });
    if (!typing) $$('[data-stat]').forEach(function (i) { i.value = bug.s[i.dataset.stat]; });
    $('#grip').checked = !!bug.g;
    WL.keep('dress', write(bug));
    if (WL.keep('bug') || EIGHT.some(function (k) { return bug.s[k] !== 1; })) WL.stats(bug.s);      // a bug nobody has set is not kept: the tables show 20 of all then
    var r = WL.dressed(bug);
    $('#level').textContent = 'level ' + r.level + (r.pollen ? ', ' + r.pollen + ' pollen from a new bug' : ', a new bug');
    box.innerHTML = (r.w ? part(r.w.n + (r.two ? ', in both hands' : ''), [['DMG, ' + r.w.t, r.weapon.hit], ['charged', r.weapon.charged], ['a second', r.weapon.second.toFixed(1)], ['stagger', r.weapon.stagger], ['a swing', r.weapon.swing + ' s'],
      r.builds && ['builds ' + r.builds[0], r.builds[1] + ' a hit, ' + r.builds[2] + ' hits on a small foe'], ['critical', pct(r.crit) + ' of hits, x' + r.critx]]) : '') +
      part('what it can take', [['health', r.health], ['slash DEF', r.def[0]], ['pierce DEF', r.def[1]], ['blunt DEF', r.def[2]], ['magic DEF', r.def[3]], ['poise', r.poise],
        r.guard !== undefined && ['guard', Math.round(r.guard * 100) + '%, a blocked hit does ' + pct(L.chip * (1 - r.guard)) + ' of its damage']].concat(Object.keys(r.res).map(function (s) { return [s + ' DEF', pct(r.res[s])]; }))) +
      part('how it moves', [['stamina', r.stamina + ', ' + r.staminaBack + ' back a second'], ['eq. load', r.load + ' of ' + r.max + ', ' + r.cls], ['a roll', r.roll.toFixed(2) + ' s'], ['walking', r.walk.toFixed(1) + ' m a second'],
        ['running', r.run.toFixed(1) + ' m a second']]);
    folded('magic', [['mana', r.will + ', ' + r.willBack + ' back a second'], ['damage spells', 'x' + round(r.spellx, 2)]].concat(r.spells.map(function (s) {
      return ['<a href="'+s[4]+'.html">' + s[0] + '</a>', (s[1] ? s[1] + ' a hit, ' : '') + s[2] + ' mana, ' + s[3] + ' casts'];
    })));
    folded('fx', r.fx.map(function (f) { return [f[0] + ' <small>' + f[2] + '</small>', f[1]]; }));
    folded('stats', EIGHT.map(function (k) { return [k, r.total[k] + (r.total[k] !== bug.s[k] ? ' (' + bug.s[k] + ' its own)' : '')]; }));
    if (shelf.slot) mark();
    figure();
  }

  /* ------------------------------------------------------------------------------------------------ the figure. bug3d.js and the hero come once the page stands, the model of a thing when it is picked */
  var SHOWN = ['weapon', 'off', 'head', 'body', 'feet'], canvas = $('#bug3d'), still = $('#still'), says = $('#mirrorsays'), asked = {},
    there = 0;      // 0: not yet, 1: it stands, -1: this browser draws no 3D
  function bring(u, then) { var s = make('script'); s.src = WL.root + u; s.onload = function () { then(true); }; s.onerror = function () { then(false); }; document.head.appendChild(s); }
  function figure() {
    var on = SHOWN.filter(function (k) { return bug.w[k]; }), names = on.map(function (k) { return D[bug.w[k]].n; });
    canvas.setAttribute('aria-label', 'your bug with ' + (names.join(', ') || 'nothing') + ' on. arrows turn it, plus and minus come closer');
    if (there < 0) {        // one thing at a time, on its picture
      var e = D[on.some(function (k) { return bug.w[k] === newest; }) ? newest : bug.w[on[0]]];
      still.src = WL.root + (e ? 'img/items/' + e.u + '-worn.png' : 'img/dress/bare.png'); still.alt = e ? 'a bug with ' + e.n : 'a small bug with nothing on';
      says.textContent = 'this browser draws no 3D: here is one thing at a time.'; $('.turns').hidden = true;
    }
    if (there < 1) return;
    var w = {}, waits = false, lost = [];
    on.forEach(function (k) {
      var i = bug.w[k];
      if (WL.figure.has(i)) { w[k] = i; return; }
      if (asked[i] === 2) { lost.push(D[i].n); return; }
      waits = true;
      if (!asked[i]) { asked[i] = 1; bring('data/dress/' + i + '.js', function () { asked[i] = 2; figure(); }); }       // 2: it came (then has() is true) or it never will
    });
    if (waits) return;
    says.textContent = lost.length ? 'no model came for ' + lost.join(', ') + '.' : '';
    if (canvas.hidden) { canvas.hidden = false; still.hidden = true; }
    WL.figure.dress(w, bug.l, !!bug.g);
  }
  function stand() {
    bring('js/bug3d.js', function (ok) {
      if (!ok) { there = -1; figure(); return; }
      bring('data/dress/body.js', function (ok) { there = ok && WL.figure.mount(canvas) ? 1 : -1; figure(); if (shelf.slot === 'own') mirror(); });
    });
  }
  $$('[data-turn]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.turn;
      if (there < 1) return;
      if (k === 'left') WL.figure.turn(-30); else if (k === 'right') WL.figure.turn(30); else WL.figure.closer(k === 'on' ? 1.4 : 1 / 1.4);
    });
  });

  /* ------------------------------------------------------------------------------------------------ the shelf: a kind of thing in pictures, or the bug's own looks. It lies where the list was, beside the figure */
  var shelf = $('#shelf'), slots = $('#slots'), sign = $('#wears'), title = sign.textContent, from = null, told, was = 0;
  function lay(k, words, button) {
    var top = make('div', 'shelftop'), shut = make('button', 'btn', 'done');
    if (!shelf.slot) was = window.pageYOffset;
    $('#own').setAttribute('aria-pressed', String(k === 'own'));
    shelf.slot = k; from = button; sign.textContent = words; shelf.textContent = ''; shelf.hidden = false; slots.hidden = true;
    told = make('span'); shut.addEventListener('click', clear);
    top.appendChild(told); top.appendChild(shut); shelf.appendChild(top);
    var m = $('.mirror').getBoundingClientRect(), s = sign.getBoundingClientRect(), edge = s.left < m.right ? m.bottom : 0;      // on a phone the figure stays above the list
    if (s.top < edge) window.scrollBy(0, s.top - edge - 8);
  }
  function clear() { shelf.slot = ''; shelf.hidden = true; slots.hidden = false; sign.textContent = title; $('#own').setAttribute('aria-pressed', 'false'); window.scrollTo(0, was); if (from) from.focus({ preventScroll: true }); }
  shelf.addEventListener('keydown', function (e) { if (e.key === 'Escape') clear(); });
  function tell(i) { told.textContent = i ? D[i].n : shelf.slot === 'weapon' ? 'bare hands' : 'nothing'; }
  function mark() {
    if (shelf.slot === 'own') return;
    var i = bug.w[shelf.slot] || '';
    $$('[data-i]', shelf).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.i === i)); });
    tell(i);
  }
  function pictures(k, button) {
    lay(k, $('label[for="w-' + k + '"]').textContent, button);
    var acts = {}, box = make('div', 'pics');
    Object.keys(D).forEach(function (i) { var a = D[i].act; if ((KIND[k] || [k]).indexOf(D[i].c) >= 0) (acts[a] = acts[a] || []).push(i); });
    function one(i) {
      var b = make('button', 'pic'); b.dataset.i = i; b.setAttribute('aria-label', i ? D[i].n : 'nothing');
      if (i && D[i].pic) { var im = make('img'); im.src = WL.root + 'img/items/' + D[i].u + '.png'; im.alt = ''; im.loading = 'lazy'; b.appendChild(im); } else b.textContent = i ? D[i].n : 'x';
      b.addEventListener('click', function () { wear(k, i); });
      ['mouseenter', 'focus'].forEach(function (n) { b.addEventListener(n, function () { tell(i); }); });
      ['mouseleave', 'blur'].forEach(function (n) { b.addEventListener(n, function () { if (shelf.slot === k) tell(bug.w[k]); }); });
      return b;
    }
    Object.keys(acts).sort().forEach(function (a, n) {
      box.appendChild(make('h3', '', +a > 0 && +a < 6 ? 'act ' + a : 'the next steep'));
      if (!n) box.appendChild(one(''));
      acts[a].sort(function (x, y) { return WL.az(D[x].n) < WL.az(D[y].n) ? -1 : 1; }).forEach(function (i) { box.appendChild(one(i)); });
    });
    shelf.appendChild(box); mark();
    var on = $('[aria-pressed=true]', box);
    on.focus({ preventScroll: true }); box.scrollTop = Math.max(0, on.offsetTop - box.offsetTop - 120);
  }
  /* its own looks: the rows of the new game page, by the names they have there */
  function mirror() {
    var H = WL.figure && WL.figure.hero;
    lay('own', 'its own looks', $('#own'));
    told.textContent = H ? 'named as on the new game page' : 'one moment';
    if (!H) return;
    function set(at, v) { while (bug.l.length < 11) bug.l.push(0); bug.l[at] = v; draw(); }
    ['face', 'shell', 'belly', 'eyes', 'limbs', 'lips'].forEach(function (role, at) {
      var line = make('div', 'own'), of = make('span', 'note'), box = make('div', 'swatches'), l = H.colours[role];
      function say(i) { of.textContent = (l[i] || l[0])[0]; }
      l.forEach(function (c, i) {
        var b = make('button', 'swatch'); b.style.backgroundColor = WL.figure.shown(c.slice(1, 4)); b.setAttribute('aria-label', role + ': ' + c[0]); b.setAttribute('aria-pressed', String((bug.l[at] || 0) === i));
        b.addEventListener('click', function () { set(at, i); $$('button', box).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); say(i); });
        ['mouseenter', 'focus'].forEach(function (n) { b.addEventListener(n, function () { say(i); }); });
        ['mouseleave', 'blur'].forEach(function (n) { b.addEventListener(n, function () { say(bug.l[at] || 0); }); });
        box.appendChild(b);
      });
      say(bug.l[at] || 0); line.appendChild(make('span', '', role)); line.appendChild(of); line.appendChild(box); shelf.appendChild(line);
    });
    function choice(words, at, names, first) {
      var line = make('label', 'own one'), s = make('select', 'tog');
      names.forEach(function (n, i) { var o = make('option', '', n); o.value = i + first; s.appendChild(o); });
      s.value = bug.l[at] || 0; s.addEventListener('change', function () { set(at, +s.value); });
      line.appendChild(make('span', '', words)); line.appendChild(s); shelf.appendChild(line);
    }
    function steps(range, more, less) { var l = []; for (var i = range[0]; i <= range[1]; i++) l.push(i ? (i > 0 ? more : less) + ' ' + Math.abs(i) : 'straight'); return l; }
    choice('eye shape', 6, H.eyes.n, 0); choice('mouth shape', 7, H.mouths.n, 0); choice('antennae', 8, H.feelers.map(function (f) { return f.n; }), 0);
    choice('antenna rotation', 9, steps(H.turn, 'out', 'in'), H.turn[0]); choice('antenna lean', 10, steps(H.lean, 'forward', 'back'), H.lean[0]);
    var p = make('p'), old = make('button', 'btn', 'as it was born');
    old.addEventListener('click', function () { bug.l = []; draw(); mirror(); });
    p.appendChild(old); shelf.appendChild(p);
  }
  $$('button[data-pic]').forEach(function (b) { b.addEventListener('click', function () { pictures(b.dataset.pic, b); }); });
  $('#own').addEventListener('click', function () { if (shelf.slot === 'own') clear(); else mirror(); });

  if (['spell1', 'spell2', 'spell3', 'spell4'].some(function (k) { return bug.w[k]; })) $('#spells').open = true;
  draw();
  if (document.readyState === 'complete') stand(); else addEventListener('load', stand);
  addEventListener('hashchange', function () { if (location.hash.length > 1) { bug = read(location.hash); draw(); if (shelf.slot === 'own') mirror(); } });
})();
