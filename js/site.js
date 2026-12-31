/* white lavender wiki: what a page can do beyond being read. Everything is written into the pages already; this only
   sorts, filters, sums and remembers. No server, nothing sent anywhere: what is kept stays in this browser. */
(function () {
  var WL = window.WL = window.WL || {}, doc = document, root = doc.documentElement.dataset.root || '';
  function $(q, el) { return (el || doc).querySelector(q); }
  function $$(q, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(q)); }
  function keep(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('wl.' + k)); localStorage.setItem('wl.' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function make(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function icon(n) { var e = make('span', 'i i-' + n); e.setAttribute('aria-hidden', 'true'); return e; }

  /* ---------------------------------------------------------------- the reader's own bug: stats and smith level */
  var bug = Object.assign({ st: [1, 1, 1, 1, 1], up: 0 }, keep('bug') || {});
  WL.bug = bug;
  /* who has not set a bug of their own sees one of the middle of the game, in the box as in every number beside it: at 1 of all
     every coat is the same. The bug's own page and the dressing table start a new bug at 1 */
  var unset = $$('.unset');
  if (unset.length && !keep('bug')) { bug.st = [20, 20, 20, 20, 20]; unset.forEach(function (e) { e.hidden = false; }); }
  var watchers = [];
  function get(k) { return k === 'up' ? bug.up : /^\d$/.test(k) ? bug.st[+k] : bug[k] || 1; }
  function put(k, v) { if (/^\d$/.test(k)) bug.st[+k] = v; else bug[k] = v; }
  function changed() { keep('bug', bug); unset.forEach(function (e) { e.hidden = true; }); watchers.forEach(function (f) { f(); }); }
  $$('[data-bug]').forEach(function (panel) {
    panel.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-step]');
      if (b) {
        var k = b.dataset.step, d = +b.dataset.d * (ev.shiftKey ? 5 : 1);
        if (k === 'up') bug.up = Math.max(0, Math.min(+panel.dataset.top || 10, bug.up + d));
        else put(k, Math.max(1, Math.min(99, get(k) + d)));
        changed();
      }
      var set = ev.target.closest('[data-set]');
      if (set) { bug.st = set.dataset.set.split(',').map(Number); changed(); }
    });
    watchers.push(function () {
      $$('[data-val]', panel).forEach(function (e) {
        var k = e.dataset.val;
        e.textContent = k === 'up' ? '+' + Math.min(bug.up, +panel.dataset.top || 10) : get(k);
      });
    });
  });

  /* a name as a list sorts it, without its "the"; words as people type them: no apostrophes, and "swords" finds a sword */
  WL.az = function (n) { return n.toLowerCase().replace(/^(the|a|an) (?=.)/, ''); };
  WL.plain = function (t) { return ' ' + t.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9%+.]+|\.(?!\d)/g, ' ').trim(); };
  WL.words = function (q) { return WL.plain(q).split(' ').filter(Boolean); };
  /* how a word is in a text: 3 a whole word, 2 the start of one, 1 inside one, 0 not at all */
  function how(t, w) { return (t + ' ').indexOf(' ' + w + ' ') >= 0 ? 3 : t.indexOf(' ' + w) >= 0 ? 2 : t.indexOf(w) >= 0 ? 1 : 0; }
  WL.how = function (t, w) {
    var one = w.length < 4 ? w : /(ss|x|ch|sh)es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w;
    return Math.max(how(t, w), one === w ? 0 : how(t, one));
  };
  /* a row of a list is found by a piece of its name, or by a word of all the rest ("ant" is no "elegant") */
  WL.finds = function (name, rest, q) { return q.every(function (w) { return WL.how(name, w) > 0 || WL.how(rest, w) > 1; }); };

  /* what a page's own script needs of this one (static/sorter.js, dress.js) */
  WL.one = $; WL.all = $$; WL.make = make; WL.icon = icon; WL.keep = keep; WL.root = root; WL.five = ['might', 'agility', 'witchcraft', 'willpower', 'faith'];
  WL.watch = function (f) { watchers.push(f); f(); };
  /* all eight stats of the reader's bug by name; with s: remember these */
  WL.stats = function (s) {
    var out = {};
    ['vigor', 'fortitude', 'luck'].concat(WL.five).forEach(function (n) { var i = WL.five.indexOf(n), k = i < 0 ? n : String(i); if (s) put(k, s[n]); out[n] = get(k); });
    if (s) keep('bug', bug);
    return out;
  };

  /* ------------------------------------------------------------------------------------------------ an item's page */
  var one = $('#item');
  if (one) {
    var it = JSON.parse(one.textContent), top = it.top;
    watchers.push(function () {
      var up = Math.min(bug.up, top), v = {}, two = !!bug.grip && it.h === 1, S = WL.rules, all;
      var numbers = function (u) {
        var r = {};
        if (it.c === 'weapon') { r = WL.weapon(it, bug.st, u, two); r.second = r.second.toFixed(1); if (it.ft[3] !== 1 || it.t === 'magic') r.magic = WL.blow(it, bug.st, u, { p: 1, c: 0, y: 3 }, two); }
        else if (it.c === 'spell') r.spell = WL.spell(it, bug.st, u);
        else if (it.r) {
          WL.defence(it, bug.st, u).forEach(function (d, i) { r['d' + i] = d; });
          r.poise = Math.round(it.poise[u] * 10) / 10;
          if (it.gd) { r.guard = Math.round(it.gd[u] * 100) + '%'; r.press = Math.round((1 - it.gd[u]) * 100) / 10 + '%'; }
        }
        if (it.sx) r.sx = 'x' + it.sx[u];
        return r;
      };
      v = numbers(up);
      Object.keys(v).forEach(function (k) {
        $$('[data-out="' + k + '"]').forEach(function (e) { e.textContent = v[k]; e.classList.toggle('up', up > 0 && k !== 'swing'); });
      });
      $$('[data-blow],[data-wob]').forEach(function (e) {
        var hit = WL.blow(it, bug.st, up, { p: +e.dataset.p, c: +e.dataset.c, y: +e.dataset.y }, two);
        e.textContent = 'blow' in e.dataset ? hit : WL.wobble(it, hit, two);
      });
      $$('tr[data-smith]').forEach(function (tr) {
        var u = +tr.dataset.smith, r = numbers(u);
        tr.classList.toggle('on', u === up);
        $$('[data-h]', tr).forEach(function (td) { td.textContent = r[td.dataset.h]; });
      });
      $$('[data-sm]').forEach(function (c) { var q = c.dataset.sm.split(':'); c.textContent = numbers(+q[0])[q[1]]; });
      $$('[data-grip]').forEach(function (b) { b.checked = !!bug.grip; });
    });
    $$('[data-grip]').forEach(function (b) { b.addEventListener('change', function () { bug.grip = b.checked ? 1 : 0; changed(); }); });
  }

  /* the white thread from the chosen row to the name, as the pack screen draws it */
  function thread() {
    var svg = $('.thread'); if (!svg) return;
    var box = svg.getBoundingClientRect(), a = $('.pick [aria-current=page]') || $('.pick .goldbar'), b = $('.stats h1');
    if (!a || !b || !box.width || b.getBoundingClientRect().left < a.getBoundingClientRect().right) { svg.innerHTML = ''; return; }
    a = a.getBoundingClientRect(); b = b.getBoundingClientRect();
    var x0 = a.right - box.left - 4, y0 = a.top + a.height / 2 - box.top, x1 = b.left - box.left + 6, y1 = b.top + b.height / 2 - box.top, x = Math.round((x0 + x1) / 2 / 2) * 2 + 8;
    svg.innerHTML = '<path d="M' + x0 + ' ' + y0 + 'H' + x + 'L' + (x - 4) + ' ' + y1 + 'H' + x1 + '" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>';
  }
  if ($('.thread')) { addEventListener('resize', thread); addEventListener('load', thread); if (doc.fonts) doc.fonts.ready.then(thread); }

  watchers.forEach(function (f) { f(); });

  /* ------------------------------------------------------------------------------------------------ an area's page */
  $$('.thumbs button').forEach(function (b) {
    b.addEventListener('click', function () {
      $('.shot img', b.closest('.photos') || doc).src = $('img', b).src;
      $$('.thumbs button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    });
  });
  // the large picture of a room, over the whole page: arrows, a click beside it or escape
  function large(box, small, at) {
    var d = doc.createElement('dialog'), n = Math.max(1, small.length);
    d.className = 'large';
    d.innerHTML = '<img alt=""><div class="worn"></div><div class="steps">' + (n > 1 ? '<button data-step="-1" aria-label="the one before">&lt;</button><button data-step="1" aria-label="the next one">&gt;</button>' : '') + '<button data-step="0" autofocus>close</button></div>';
    function show() {
      var under = $$('figcaption>span', box)[at];
      $('img', d).src = small.length ? small[at].href : $('.shot', box).href;
      $('img', d).alt = $('.shot img', box).alt;
      $('.worn', d).innerHTML = under ? under.innerHTML : '';
    }
    function step(k) { if (!k) { d.close(); return; } at = (at + k + n) % n; if (small.length) small[at].click(); show(); }
    d.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-step]');
      if (b) step(+b.dataset.step); else if (ev.target === d) d.close();
    });
    d.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') step(-1); if (ev.key === 'ArrowRight') step(1); });
    d.addEventListener('close', function () { d.remove(); $('.shot', box).focus(); });
    doc.body.appendChild(d); show(); d.showModal();
  }
  $$('.photos').forEach(function (box) {
    var small = $$('[data-photo]', box), under = $$('figcaption>span', box), big = $('.shot img', box), at = 0;
    $('.shot', box).addEventListener('click', function (ev) {
      if (ev.ctrlKey || ev.metaKey || !window.HTMLDialogElement) return;
      ev.preventDefault();
      large(box, small, at);
    });
    small.forEach(function (a, n) {
      a.addEventListener('click', function (ev) {
        if (ev.ctrlKey || ev.metaKey) return;       // in a tab of its own
        ev.preventDefault();
        at = n;
        big.src = $('.shot', box).href = a.href; big.alt = a.getAttribute('aria-label').replace(/^picture \d+, /, '');
        small.forEach(function (o) { if (o === a) o.setAttribute('aria-current', 'true'); else o.removeAttribute('aria-current'); });
        under.forEach(function (s, k) { s.hidden = k !== n; });
      });
    });
  });
  $$('[data-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var want = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(want));
      $$(b.dataset.toggle).forEach(function (e) { e.style.display = want ? '' : 'none'; });
    });
  });

  /* ------------------------------------------------------------------------------------------------ folds and bubbles (easy.py) */
  var unfold = $('.unfold'), folds = $$('main details.more, main details.line');
  function unfolded(on) {
    folds.forEach(function (d) { d.open = on; });
    if (unfold) { unfold.setAttribute('aria-pressed', String(on)); unfold.textContent = on ? 'fold it all again' : 'open everything'; }
  }
  if (unfold) unfold.addEventListener('click', function () { var on = unfold.getAttribute('aria-pressed') !== 'true'; keep('unfold', on); unfolded(on); });
  if (keep('unfold')) unfolded(true);
  /* a link or a search hit into a fold opens it */
  function reach() {
    var id = decodeURIComponent(location.hash.slice(1)), e = id && doc.getElementById(id), d = e;
    if (!e) return;
    while (d) { if (d.tagName === 'DETAILS') d.open = true; d = d.parentElement; }
    e.scrollIntoView();
  }
  addEventListener('hashchange', reach);
  if (location.hash.length > 1) { reach(); addEventListener('load', reach); }
  /* one bubble for the whole page: beside its word, always inside the window */
  var words = $$('[data-say]'), bubble, held;
  function hush() { if (bubble) bubble.hidden = true; held = null; }
  function tell(w) {
    if (!bubble) { bubble = make('div', 'bubble cream'); bubble.setAttribute('role', 'tooltip'); bubble.id = 'bubble'; doc.body.appendChild(bubble); }
    bubble.textContent = w.dataset.say; bubble.hidden = false; held = w; w.setAttribute('aria-describedby', 'bubble');
    if (touch && w.href) bubble.appendChild(make('small', '', 'tap again to read more'));
    var r = w.getClientRects()[0] || w.getBoundingClientRect(), b = bubble.getBoundingClientRect(), W = doc.documentElement.clientWidth, y = r.bottom + 8;
    if (y + b.height > innerHeight - 8 && r.top - b.height - 8 > 0) y = r.top - b.height - 8;
    bubble.style.left = Math.max(12, Math.min(W - b.width - 12, r.left)) + 'px'; bubble.style.top = y + 'px';
  }
  var touch = window.matchMedia('(hover:none)').matches;
  words.forEach(function (w) {
    w.removeAttribute('title');
    if (!touch) { w.addEventListener('mouseenter', function () { tell(w); }); w.addEventListener('mouseleave', hush); }
    w.addEventListener('focus', function () { if (!touch) tell(w); });
    w.addEventListener('blur', hush);
    w.addEventListener('click', function (ev) { if (touch && held !== w) { ev.preventDefault(); ev.stopPropagation(); tell(w); } });
  });
  if (words.length) {
    addEventListener('scroll', hush, { passive: true });
    doc.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') hush(); });
    doc.addEventListener('click', function (ev) { if (!ev.target.closest('[data-say]')) hush(); });
  }

  /* ------------------------------------------------------------------------------------------------ the walkthrough */
  var ticks = keep('ticks') || {};
  $$('.bit[id]').forEach(function (s) {
    var box = $('.tick input', s), li = $('.toc a[href="#' + s.id + '"]'), k = doc.body.dataset.page + '#' + s.id;
    function paint() { s.classList.toggle('done', !!ticks[k]); if (li) li.classList.toggle('done', !!ticks[k]); box.checked = !!ticks[k]; }
    box.addEventListener('change', function () { if (box.checked) ticks[k] = 1; else delete ticks[k]; keep('ticks', ticks); paint(); });
    paint();
  });
  var all = $('#openall');
  if (all) all.addEventListener('click', function () {
    var d = $$('details.spoil'), open = !d.every(function (x) { return x.open; });
    d.forEach(function (x) { x.open = open; });
    all.textContent = open ? 'hide everything again' : 'show everything';
  });

  /* ------------------------------------------------------------------------------------------------ the search */
  var find = $('#find'), input = $('#ask'), out = $('#answers');
  /* the rows of data/search.js that hold every word, the likeliest first: that very name, a name with the words, then what is told of it */
  WL.ask = function (text) {
    var q = WL.words(text), whole = WL.plain(WL.az(text.trim())), hits = [];
    if (!q.length || !WL.search) return [];
    WL.search.forEach(function (r) {
      var n = r.n = r.n || WL.plain(WL.az(r[0])), all = r.all = r.all || WL.plain(r[0] + ' ' + r[1] + ' ' + r[4]);
      var inName = Math.min.apply(null, q.map(function (w) { return WL.how(n, w); })), inAll = Math.min.apply(null, q.map(function (w) { return WL.how(all, w); }));
      if (!inAll) return;
      var one = WL.how(n, whole.trim()) === 3, first = n.indexOf(whole) === 0;
      hits.push([n === whole ? 9 : one && n.split(' ').length === whole.split(' ').length ? 8 : one && first ? 7 : inName === 3 ? 6 : first ? 5 : inName ? 3 + inName / 2 : inAll, r]);
    });
    var most = Math.max.apply(null, hits.map(function (h) { return h[0]; }));
    if (most > 1) hits = hits.filter(function (h) { return h[0] > 1; });       // a word inside another word only when there is nothing better
    return hits.sort(function (a, b) { return b[0] - a[0] || a[1][0].length - b[1][0].length; }).map(function (h) { return h[1]; });
  };
  function ask() {
    var hits = WL.ask(input.value);
    out.textContent = '';
    if (!WL.words(input.value).length || !WL.search) return;
    hits.slice(0, 40).forEach(function (r) {
      var li = make('li'), a = make('a');
      a.href = root + r[2];
      if (r[5]) { var im = make('img'); im.src = root + r[5]; im.alt = ''; a.appendChild(im); } else a.appendChild(icon(r[3]));
      a.appendChild(make('span', '', r[0])); a.appendChild(make('small', '', r[1])); li.appendChild(a); out.appendChild(li);
    });
    if (!hits.length) out.appendChild(make('li', 'note', 'nothing by that name. try fewer letters'));
  }
  function open(ev) {
    if (ev) ev.preventDefault();
    if (!WL.search) { var s = make('script'); s.src = root + 'data/search.js'; s.onload = ask; doc.head.appendChild(s); }
    find.showModal(); input.focus(); ask();
  }
  if (window.matchMedia('(max-width:640px)').matches) $$('.fold').forEach(function (d) { d.open = false; });
  $$('[data-search]').forEach(function (b) { b.addEventListener('click', open); });
  if (find) {
    input.addEventListener('input', ask);
    find.addEventListener('click', function (ev) { if (ev.target === find) find.close(); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { var a = $('a', out); if (a) location.href = a.href; }
      if (ev.key === 'ArrowDown') { var b = $('a', out); if (b) { b.focus(); ev.preventDefault(); } }
    });
    out.addEventListener('keydown', function (ev) {
      var l = $$('a', out), i = l.indexOf(doc.activeElement), d = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
      if (d) { ev.preventDefault(); (l[i + d] || (i + d < 0 ? input : l[i])).focus(); }
    });
    doc.addEventListener('keydown', function (ev) { if (ev.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(doc.activeElement.tagName)) open(ev); });
  }

  /* the front page's fights: one after the other, until somebody picks one or stops them; never while nobody looks */
  var front = $('.hero[data-front]');
  if (front) (function () {
    var dots = $$('[data-k]', front), hold = $('.hold', front), at = +front.dataset.at || 0, seen = true, busy = false, left = 0,
      still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function mark() { dots.forEach(function (d, i) { d.setAttribute('aria-current', i === at ? 'true' : 'false'); }); }
    function stop(yes) { still = yes; left = 0; hold.setAttribute('aria-pressed', yes); hold.setAttribute('aria-label', yes ? 'let the pictures change' : 'stop the pictures'); }
    function show(k) {
      if (busy || k === at) return;
      busy = true;
      var old = $('picture', front), pic = make('picture', 'next'), tall = make('source'), img = make('img', 'pic'), u = 'img/hero' + (k ? '-' + (k + 1) : '');
      tall.media = '(max-width:640px)'; tall.srcset = u + '-tall.png'; img.alt = dots[k].getAttribute('aria-label'); img.style.cssText = dots[k].dataset.mid;
      img.onerror = function () { front.removeChild(pic); busy = false; left = 0; };
      img.onload = function () {
        at = k; mark(); img.offsetWidth; pic.className = '';
        setTimeout(function () { front.removeChild(old); busy = false; left = 0; }, 900);
      };
      pic.appendChild(tall); pic.appendChild(img); front.insertBefore(pic, old.nextSibling); img.src = u + '.png';
    }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { stop(true); show(i); }); });
    hold.addEventListener('click', function () { stop(!still); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }).observe(front);
    setInterval(function () { if (!still && seen && !busy && !doc.hidden && ++left >= 8) show((at + 1) % dots.length); }, 1000);
    mark(); stop(still);
  })();

  /* plain letters for who finds the game's type hard to read */
  function easy() { doc.body.classList.toggle('easy', !!keep('easy')); $$('[data-easy]').forEach(function (b) { b.textContent = keep('easy') ? "the game's letters" : 'plain letters'; }); }
  $$('[data-easy]').forEach(function (b) { b.addEventListener('click', function () { keep('easy', !keep('easy')); easy(); thread(); }); });
  easy();
})();
