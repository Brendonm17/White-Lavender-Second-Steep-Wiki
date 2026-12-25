/* The game's damage and defence sums. No page needed: tools/wiki_site/check.py runs this file against the game's
   own numbers. WL.rules comes from data/rules.js. e: {b base, s scalings x5, a adds x5, f type factor, r protections,
   m the power of its own chain's blow and k the blows of one swing (a whip 0.9 x 1, three tails 0.34 x 3), w seconds a swing} */
(function () {
  var WL = window.WL = window.WL || {};
  function ceil(x) { return Math.ceil(x - 1e-9); }
  /* the game reckons in 32-bit numbers and rounds up: 912.00006 is 913. f makes a number one of those, after every step */
  var f = Math.fround;
  function sat(v) { var c = WL.rules.curve; return f(c[Math.max(0, Math.min(v, c.length - 1))]); }

  WL.rating = function (e, st, up, mult, smith) {
    var R = WL.rules, base = f(f(e.b) * f((smith || R.smith)[up])), parts = [], v, i;
    for (i = 0; i < 5; i++) if (e.s[i] >= 1) parts.push({ s: f(e.s[i]), v: st[i] + e.a[i], i: i });
    if (!parts.length) v = f(base + f(f(base * 40) * sat(st[0] + e.a[0])));
    else if (parts.length === 1) v = Math.ceil(f(f(base * parts[0].s) * sat(parts[0].v)));
    else {
      var total = 0, lent = 0, pair = parts.slice().sort(function (p, q) { return q.s - p.s || p.i - q.i; }).slice(0, 2);
      var add = Math.floor(f(f(f(R.lend) * Math.min(pair[0].v, pair[1].v)) + f(0.001)));
      v = base;
      parts.forEach(function (p) {
        v = f(v + f(f(base * p.s) * sat(p.v)));
        total = f(total + p.s);
        lent = f(lent + f(p.s * sat(p.v + (pair.indexOf(p) >= 0 ? add : 0))));
      });
      v = Math.max(v, f(base * f(1 + f((total > R.total ? f(R.total / total) : 1) * lent))));
    }
    return Math.ceil(f(v * f(mult || 1)));
  };
  /* e.pb: the percent a thing adds to its own hits, or its own DEF: [physical, magic] */
  function own(h, e, magic) { var b = e.pb ? e.pb[magic ? 1 : 0] : 0; return b ? Math.ceil(f(h * f(1 + f(b * f(0.01))))) : h; }
  /* the hit before a move's own strength: a quarter of the rating, the kind of damage, never under the least */
  var plain = WL.plain = function (e, st, up, factor, magic, mult, smith) {
    return own(Math.max(WL.rules.least, Math.ceil(f(Math.ceil(WL.rating(e, st, up, mult, smith) * 0.25) * f(factor)))), e, magic);
  };
  /* what a move's power and the grip make of it: one product, rounded once */
  function times(h, p) { return p === 1 ? h : Math.ceil(f(f(h * f(p)) - f(0.001))); }
  WL.hit = function (e, st, up) { return plain(e, st, up, e.f, e.t === 'magic'); };
  /* a piece's part of the DEF, slash, pierce, blunt and magic, as the game adds it up: only the sum of all pieces is rounded */
  WL.share = function (e, st, up) {
    var R = WL.rules, one = e;
    if (!e.b && up) { one = Object.assign({}, e, { b: e.zb * up }); }
    var n = ceil(WL.rating(one, st, one === e ? up : 0, 0.075, R.smithArmour) * 0.25);
    return e.r.map(function (p, i) { return n * p * (1 + (e.pb ? e.pb[i === 3 ? 1 : 0] : 0) / 100); });
  };
  WL.whole = function (d) { return Math.ceil(d - 1e-4); };
  WL.defence = function (e, st, up) { return WL.share(e, st, up).map(WL.whole); };
  /* one blow of a move on a target with no DEF: b {p its power, c 1 when charged, y slash 0, pierce 1, blunt 2, magic 3}; two: held in both hands */
  WL.blow = function (e, st, up, b, two) {
    var h = plain(e, st, up, e.ft[b.y], b.y === 3);
    return times(b.c ? Math.ceil(h * 1.25) : h, f(f(b.p) * (two ? f(WL.rules.grip) : 1)));
  };
  WL.wobble = function (e, hit, two) { return Math.ceil(f(f(hit * 0.75) * f(e.p))) + (two ? Math.ceil(f(hit * f(WL.rules.gripPoise))) : 0); };
  /* everything a page shows about a weapon at these stats and this smith level */
  WL.weapon = function (e, st, up, two) {
    var h = WL.hit(e, st, up), g = two ? WL.rules.grip : 1, hit = times(h, g);
    return { rating: WL.rating(e, st, up), hit: hit, charged: times(Math.ceil(h * 1.25), g), second: Math.round(times(h, f(f(e.m) * f(g))) * e.k / e.w * 10) / 10,
             stagger: WL.wobble(e, hit, two), swing: Math.round(e.w * 100) / 100 };
  };
  /* a damage spell with a staff of that smith level in hand; e.f: what it does more as magic (its own data) */
  WL.spell = function (e, st, up) { return !e.b ? 0 : plain({ b: e.b, s: e.s, a: e.a }, st, up, e.f, true); };
})();
