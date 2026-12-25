/* white lavender wiki, the story: how far you are in each act, and folds that open when a link leads into them.
   Without this file every page still says everything. */
(function () {
  var doc = document, ticks = {};
  try { ticks = JSON.parse(localStorage.getItem('wl.ticks')) || {}; } catch (e) { }
  Array.prototype.forEach.call(doc.querySelectorAll('[data-steps]'), function (e) {
    var n = Object.keys(ticks).filter(function (k) { return k.indexOf(e.dataset.steps + '#') === 0; }).length;
    if (n) e.textContent = Math.min(n, +e.dataset.n) + ' of ' + e.dataset.n + ' steps done';
  });
  function open() {
    var t = location.hash.length > 1 && doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!t) return;
    if (t.tagName === 'DETAILS') t.open = true;
    for (var up = t.parentNode; up && up !== doc; up = up.parentNode) if (up.tagName === 'DETAILS') up.open = true;
    if (t.classList.contains('end')) { var d = t.querySelector('details'); if (d) d.open = true; }
    t.scrollIntoView();
  }
  addEventListener('hashchange', open);
  open();
})();
