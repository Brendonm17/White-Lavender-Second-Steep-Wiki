/* every number of a whole bug: its eight stats and what it has on. For the dressing table (dress.js) and the page "your bug" (mybug.js).
   WL.levels: the game's own constants (parts/things.py, levels), WL.dress: the things */
(function () {
  var WL = window.WL = window.WL || {}, L = WL.levels, D = WL.dress || {};
  var EIGHT = WL.eight = ['vigor', 'fortitude', 'might', 'agility', 'witchcraft', 'willpower', 'faith', 'luck'];
  var WORN = WL.worn = ['weapon', 'off', 'head', 'body', 'feet', 'amulet', 'ring', 'spell1', 'spell2', 'spell3', 'spell4'];
  function ceil(x) { return Math.ceil(x - 1e-6); }
  function round(x, n) { var p = Math.pow(10, n || 0); return Math.round(x * p) / p; }
  /* the chance that a common creature leaves something, at a luck */
  WL.leaves = function (luck) {
    var n = 1 - L.common, left = n * Math.max(L.nothingFloor, 1 - L.luck[luck] / L.nothingCut);
    return 1 - left / (left + 1 - n);
  };

  WL.dressed = function (bug) {
    var on = WORN.filter(function (k) { return bug.w[k] && D[bug.w[k]]; }), worn = on.filter(function (k) { return k.indexOf('spell') !== 0; }), t = {}, add = {}, r = { def: [0, 0, 0, 0], res: {}, fx: [], spells: [] };
    function thing(k) { return D[bug.w[k]]; }
    worn.forEach(function (k) { var a = thing(k).ad || {}; Object.keys(a).forEach(function (n) { add[n] = (add[n] || 0) + a[n]; }); });
    EIGHT.forEach(function (k) { t[k] = bug.s[k] + (add[k] || 0); });
    r.total = t;
    /* a thing's own might is in its own sum already: st is the bug with everything else on */
    function five(k) { var a = (k && thing(k).ad) || {}; return WL.five.map(function (n) { return t[n] - (a[n] || 0); }); }
    r.level = 6 + EIGHT.reduce(function (n, k) { return n + bug.s[k] - 1; }, 0);
    r.pollen = 0;
    for (var l = 7; l <= r.level; l++) r.pollen += L.cost[l] !== undefined ? L.cost[l] : Math.round(Math.pow(0.02 * l, 3) + Math.pow(3 * l, 2) + 100 * l - 1000);
    r.health = L.first.health[0] + L.first.health[1] * (t.vigor - 1) + (add.health || 0);
    r.will = L.first.mana[0] + L.first.mana[1] * (t.witchcraft - 1);
    r.stamina = L.first.stamina[0] + L.first.stamina[1] * (t.fortitude - 1) + (add.stamina || 0);
    r.poise = ceil(r.stamina * L.poiseHalf);
    r.load = 0; r.max = L.loadBase + t.might + t.fortitude;
    var fxn = function (key) { var n = 0; worn.forEach(function (k) { thing(k).fx.forEach(function (f) { if (f[2] === key) n += parseFloat(f[1]) || 0; }); }); return n; };
    worn.forEach(function (k) {
      var e = thing(k), up = Math.min(bug.u[k] || 0, e.top || 0);
      r.load += e.l || 0;
      if (e.r) { WL.share(Object.assign({}, e, { pb: 0 }), five(k), up).forEach(function (d, i) { r.def[i] += d; }); if (k !== 'off') r.poise += e.poise[up]; }
      Object.keys(e.res || {}).forEach(function (s) { r.res[s] = Math.min(L.resistMax, (r.res[s] || 0) + e.res[s]); });
      e.fx.forEach(function (f) { r.fx.push([f[0], f[1], e.n]); });
    });
    r.max += fxn('fx225');
    var phys = 1 + (add.pf || 0) / 100, mag = 1 + (add.mf || 0) / 100, flat = fxn('fx181');
    r.def = r.def.map(function (d, i) { return WL.whole(d * (i === 3 ? mag : phys) + flat); });
    var share = r.load / r.max, f = 1 - t.agility * L.rollAgility, m = 1;
    if (share > L.loadHalf) { f += L.rollStep; m -= L.loadSlow; if (share >= 1) { f += L.rollStep; m -= L.loadSlow; } } else if (share <= L.loadQuarter) f -= L.rollStep;
    f = Math.max(L.rollLeast, Math.min(L.rollMost, f));
    r.share = share; r.roll = L.rollTicks / 60 * f * L.rollLonger; r.walk = L.walk * L.step * 100 * m; r.run = L.run * L.step * 100 * m;
    r.cls = share <= L.loadQuarter ? 'light: the quickest roll' : share <= L.loadHalf ? 'medium' : share < 1 ? 'heavy: a slower roll, slower feet' : 'too much: the slowest roll and feet';
    r.crit = L.crit[Math.min(99, t.luck)]; r.critx = round(L.critMult + L.critStrong * t.luck / (L.luckHalf + t.luck), 2);
    r.staminaBack = 60 / L.staminaEvery * L.staminaBack; r.willBack = Math.round(L.manaBack + bug.s.willpower * L.manaWill) * 60 / L.manaEvery;
    var w = bug.w.weapon && thing('weapon'), o = bug.w.off && thing('off'), staff = w && w.sx ? w.sx[Math.min(bug.u.weapon || 0, w.top)] : 1, tome = o && o.sx ? o.sx[Math.min(bug.u.off || 0, o.top)] : 1;
    r.spellx = Math.max(staff, tome);
    if (w && w.sx && o && o.sx) r.spellx *= 1 + (w.wt || o.wt || 0);
    if (w) {
      var up = Math.min(bug.u.weapon || 0, w.top), two = !!bug.g && w.h === 1 && !o, boosted = Object.assign({}, w, { pb: [add.pd || 0, add.md || 0] });
      r.weapon = WL.weapon(boosted, five('weapon'), up, two); r.two = two; r.w = boosted;
      r.weapon.charged = ceil(r.weapon.charged * (1 + fxn('fx184') / 100));
      Object.keys(w.bu || {}).forEach(function (s) { r.builds = [s, w.bu[s], Math.ceil(100 / w.bu[s])]; });
    }
    if (o && o.gd) r.guard = o.gd[Math.min(bug.u.off || 0, o.top)];
    ['spell1', 'spell2', 'spell3', 'spell4'].forEach(function (k) {
      if (!bug.w[k] || !D[bug.w[k]]) return;
      var e = thing(k), hit = e.sb ? WL.plain({ b: e.b, s: e.s, a: e.a }, five(), 0, e.f, true, 1, [r.spellx]) : 0;
      r.spells.push([e.n, hit ? ceil(hit * (1 + (add.md || 0) / 100)) : 0, e.mana, Math.floor(r.will / e.mana), e.u, e.fx]);
    });
    return r;
  };

})();
