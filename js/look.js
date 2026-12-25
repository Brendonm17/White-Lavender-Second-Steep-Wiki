/* the game's own picture, lightly: its two split colours at the edges, the drifting lines of its menus and its dark corners.
   only on the drawn backgrounds, never on words or on screenshots (those have it from the game). a button at the foot of
   every page takes it away, and it stands still for whoever asked their computer for less motion */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function on() { try { return localStorage.getItem('wl.look') !== 'false'; } catch (e) { return true; } }
  if (doc.body) {
    var box = doc.createElement('div');
    box.className = 'crt-back';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<i></i><b></b><svg width="0" height="0"><filter id="split" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">' +
      '<feOffset in="SourceGraphic" dx="2" result="r0"/><feColorMatrix in="r0" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>' +
      '<feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>' +
      '<feOffset in="SourceGraphic" dx="-2" result="b0"/><feColorMatrix in="b0" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>' +
      '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="all"/>' +
      '<feComposite in="all" in2="SourceGraphic" operator="arithmetic" k2=".5" k3=".5"/></filter></svg>';
    doc.body.insertBefore(box, doc.body.firstChild);
  }
  function show() {
    root.classList.toggle('crt', on());
    [].forEach.call(doc.querySelectorAll('[data-look]'), function (b) { b.textContent = on() ? 'screen effect off' : 'screen effect on'; });
  }
  [].forEach.call(doc.querySelectorAll('[data-look]'), function (b) {
    b.addEventListener('click', function () { try { localStorage.setItem('wl.look', on() ? 'false' : 'true'); } catch (e) { } show(); });
  });
  show();
})();
