/* the page "your bug": the eight stats and everything they give, with nothing on */
(function () {
  var WL = window.WL, $$ = WL.all, L = WL.levels;
  if (!WL.one('[data-my]')) return;
  function pct(x) { return Math.round(x * 100) + '%'; }
  WL.watch(function () {
    var s = WL.stats(), r = WL.dressed({ w: {}, u: {}, s: s, g: 0 }), v = {
      level: r.level, pollen: r.pollen, health: r.health, stamina: r.stamina, mana: r.will, poise: r.poise, staminaback: r.staminaBack, manaback: r.willBack, load: r.max,
      quarter: Math.floor(r.max * L.loadQuarter), half: Math.floor(r.max * L.loadHalf), roll: r.roll.toFixed(2) + ' s', crit: pct(r.crit), critx: 'x' + r.critx,
      two: pct(Math.min(L.twoMax, L.twoBase + L.twoLuck * L.luck[s.luck])), drop: pct(WL.leaves(s.luck)) };
    if (!r.pollen) v.pollen = 'none yet';
    WL.five.forEach(function (n) { v['w' + n] = pct(WL.rules.curve[Math.min(s[n], WL.rules.curve.length - 1)]); });
    $$('[data-my]').forEach(function (e) { e.textContent = v[e.dataset.my]; });
  });
})();
