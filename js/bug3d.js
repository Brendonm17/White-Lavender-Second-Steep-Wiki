/* the bug of the dressing table, in three dimensions. The models come from dress3d.py (data/dress/), put together as the game
   puts them together (UnitVisuals: UpdateArms, UpdateEquipment; PortParts: Pose) and drawn as the wiki's pictures are (models.draw):
   flat colours, one step of light, stripes in the shade, few colours. No library, nothing from the network.
     WL.figure.shape(wears, look, both)   the triangles, 12 numbers each: three corners, one colour. check.py measures them against bodies.py
     WL.figure.mount(canvas)              false where the browser draws no 3D
     WL.figure.dress(wears, look, both)   shows it; every id must have come in (WL.figure.has) */
(function () {
  var WL = window.WL = window.WL || {}, H = null, things = {}, F = WL.figure = {}, PI = Math.PI;
  WL.hero = function (d) { H = d; F.hero = d; };
  WL.piece = function (id, d) { things[id] = d; };
  F.has = function (id) { return !!things[id]; };

  /* ------------------------------------------------------------------------------------------------ vectors: Unity's axes, x is the bug's right, z its front */
  function add(a, b, k) { k = k === undefined ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function less(a, b) { return add(a, b, -1); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function size(a) { return Math.sqrt(dot(a, a)); }
  function unit(a) { var n = size(a); return n > 1e-9 ? [a[0] / n, a[1] / n, a[2] / n] : [0, 0, 0]; }
  function mix(a, b, t) { return add(a, less(b, a), t); }
  var X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  function look(f, u) { f = unit(f); var r = unit(cross(u, f)); if (!size(r)) r = X; return [r, cross(f, r), f]; }      // Quaternion.LookRotation, as three columns
  function put(m, v) { return [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]]; }

  /* ------------------------------------------------------------------------------------------------ shapes */
  function open(m) {        // a packed mesh: its corners, nine numbers a triangle, and its colours
    if (m.p) return m;
    var s = atob(m.d.slice(7)), n = s.length, b = new Uint8Array(n), i, k = m.e / 65535;
    for (i = 0; i < n; i++) b[i] = s.charCodeAt(i);
    var pts = new Float32Array(m.n * 3), at = m.n * 6, wide = m.n > 256;
    for (i = 0; i < m.n * 3; i++) pts[i] = (b[i * 2] + b[i * 2 + 1] * 256) * k + m.o[i % 3];
    var c = (n - at) / (wide ? 2 : 1), p = m.p = new Float32Array(c * 3);
    for (i = 0; i < c; i++) { var q = 3 * (wide ? b[at + i * 2] + b[at + i * 2 + 1] * 256 : b[at + i]); p[i * 3] = pts[q]; p[i * 3 + 1] = pts[q + 1]; p[i * 3 + 2] = pts[q + 2]; }
    delete m.d;
    return m;
  }
  function mesh(out, m, colour, turn, at, big) {      // colour: instead of its own. turn, at, big: how it is carried
    open(m);
    var p = m.p, i = 0;
    m.c.forEach(function (c) {
      var col = colour || c;
      for (var n = c[3]; n--; i += 9) {
        for (var k = 0; k < 9; k += 3) {
          var v = [p[i + k], p[i + k + 1], p[i + k + 2]];
          if (big) v = [v[0] * big, v[1] * big, v[2] * big];
          if (turn) v = put(turn, v);
          if (at) v = add(v, at);
          out.push(v[0], v[1], v[2]);
        }
        out.push(col[0], col[1], col[2]);
      }
    });
  }
  function three(out, a, b, c, way, col) {        // one triangle that looks along way
    var n = cross(less(b, a), less(c, a)), s = size(n);
    if (s < 1e-9) return;
    if (dot(n, way) < 0) { var t = a; a = c; c = t; }
    out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], col[0], col[1], col[2]);
  }
  function ball(out, at, r, n, m, col) {
    function p(i, j) { var a = PI * i / m, b = 2 * PI * j / n; return [at[0] + r * Math.sin(a) * Math.cos(b), at[1] + r * Math.cos(a), at[2] + r * Math.sin(a) * Math.sin(b)]; }
    function face(a, b, c) { three(out, a, b, c, less([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], at), col); }
    for (var i = 0; i < m; i++) for (var j = 0; j < n; j++) { face(p(i, j), p(i, j + 1), p(i + 1, j + 1)); face(p(i, j), p(i + 1, j + 1), p(i + 1, j)); }
  }
  function tube(out, pts, radii, sides, col, first, last) {     // first, last: the size of the ball at either end, 0 for none
    var i, k;
    for (i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], d = unit(less(b, a));
      if (!size(d)) continue;
      var s = unit(cross(d, Math.abs(d[1]) < .9 ? Y : X)), t = cross(d, s), ring = [];
      for (k = 0; k <= sides; k++) ring.push(add([s[0] * Math.cos(2 * PI * k / sides), s[1] * Math.cos(2 * PI * k / sides), s[2] * Math.cos(2 * PI * k / sides)], t, Math.sin(2 * PI * k / sides)));
      for (k = 0; k < sides; k++) {
        var p = ring[k], q = ring[k + 1], way = add(p, q), a1 = add(a, p, radii[i]), b1 = add(b, p, radii[i + 1]), b2 = add(b, q, radii[i + 1]), a2 = add(a, q, radii[i]);
        three(out, a1, b1, b2, way, col); three(out, a1, b2, a2, way, col);
      }
    }
    for (i = 0; i < pts.length; i++) {
      var r = i === 0 ? first : i === pts.length - 1 ? last : radii[i];
      if (r === undefined) r = radii[i];
      if (r) ball(out, pts[i], r, sides, 4, col);
    }
  }
  function bent(a, b, length, bulge) {        // the middle of a limb: out along bulge while it is not stretched
    var d = size(less(b, a)), p = length * .5, q = d * length * .75;
    return add(mix(a, b, .5), bulge, p > q ? 2 * Math.sqrt(p * p - q * q) : 0);
  }

  /* ------------------------------------------------------------------------------------------------ the bug */
  var ROLE = { face: 0, shell: 1, belly: 2, eyes: 3, limbs: 4, lips: 5 };
  /* l: the numbers of the game's look code: six colours, eyes, mouth, feelers, how far these turn out and lean */
  function colour(l, role, band) {
    var c = H.colours[role][l[ROLE[role]] || 0] || H.colours[role][0];
    return band && c.length > 4 ? c.slice(4, 7) : c.slice(1, 4);
  }
  function feelers(out, l) {
    var st = H.feelers[l[8] || 0] || H.feelers[0], col = colour(l, 'limbs'), out_ = (l[9] || 0) * H.step * PI / 180, lean = (l[10] || 0) * H.step * PI / 180;
    [1, -1].forEach(function (s, n) {
      var a = add(H.head, [s * st.startSpread, st.startHeight, 0]), v = [s * st.endSpread, st.length, st.forwardSpread], c = Math.cos(lean), d = Math.sin(lean);
      v = [v[0], v[1] * c - v[2] * d, v[1] * d + v[2] * c];
      c = Math.cos(-out_ * s); d = Math.sin(-out_ * s);
      v = [v[0] * c - v[1] * d, v[0] * d + v[1] * c - st.sag, v[2]];
      var b = add(a, v), far = size(v), pts;
      if (st.t) {
        var ax = unit(v), u = unit(cross(ax, X)), e = cross(u, ax);
        pts = st.t.map(function (t, k) { return add(add(add(a, ax, t * far), e, st.side[k] * s * far), u, st.bend[k] * far); });
      } else pts = [a, add(bent(a, b, st.length, cross(v, X)), Z, -.05), b];
      tube(out, pts, st.radii, 6, col, st.capStart, st.tip ? 0 : st.capEnd);
      if (st.tip) mesh(out, st.tip[n], col, st.turned ? look(v, dot(unit(v), Z) > Math.cos(PI / 18) ? Y : Z) : null, b, st.capEnd);
    });
  }
  F.shape = function (w, l, both) {
    var out = [], on = {};
    ['weapon', 'off', 'head', 'body', 'feet'].forEach(function (k) { if (w[k] && things[w[k]]) on[k] = things[w[k]]; });
    l = Array.isArray(l) ? l : [];
    /* its own body */
    var swap = {};
    [[H.eyes, l[6]], [H.mouths, l[7]]].forEach(function (q) { var m = q[0].m[q[1] - 1]; if (m) q[0].at.forEach(function (at, k) { swap[at] = m[k]; }); });
    H.parts.forEach(function (p, i) {
      if (p.foot && on.feet && on.feet.feet === 0) return;
      mesh(out, swap[i] || p.m, p.r in ROLE ? colour(l, p.r, p.hl) : p.m.c[0]);
    });
    if (!on.head || on.head.feelers !== 0) feelers(out, l);
    /* the arms, and what they hold */
    var two = !!on.weapon && (!!on.weapon.two || !!both && !on.off), coat = on.body && on.body.sleeve, wide = H.shoulder[0] * H.arm[0] + (coat ? coat.out : 0), hands = [], col = colour(l, 'limbs');
    [1, -1].forEach(function (s, i) {
      var a = add(H.body, [s * H.shoulder[0], H.shoulder[1], 0]), b = add(H.body, [s * wide, H.arm[1], 0]);
      if (!i && on.weapon && on.weapon.heeds && on.head && on.head.off) b = add(b, on.head.off);
      if (!i && two) b = add(b, [-.225, .325, .425]);
      if (i && two) b = hands[0].at;
      var d = less(b, a), m = mix(a, b, .5), p = H.arm[2] * .5, q = size(d) * H.arm[2] * .75;
      if (i && two) m = add(m, [.1 * s, 0, .175]);
      if (p > q) m = add(m, cross(d, X), -2 * Math.sqrt(p * p - q * q));
      tube(out, [a, m, b], [H.arm[3], H.arm[3], H.arm[3]], 8, col);
      if (coat) {
        var r0 = coat.r[0] * H.arm[3], r1 = coat.r[1] * H.arm[3];
        tube(out, coat.long === 2 ? [a, m, mix(m, b, .5)] : [a, mix(a, m, .5), m], [r0, r0 + (r1 - r0) / 3, r0 + (r1 - r0) * 2 / 3], 8, coat.c, undefined, 0);
      }
      var up = unit(less(m, b));
      hands.push({ at: b, turn: look(unit(cross(up, X)), up) });
    });
    if (on.weapon) mesh(out, on.weapon.m, null, hands[0].turn, hands[0].at);
    if (on.off) mesh(out, on.off.m, null, hands[1].turn, hands[1].at);
    ['head', 'body', 'feet'].forEach(function (k) { if (on[k]) mesh(out, on[k].m); });
    return out;
  };
  /* a colour as the page shows it (models.colour) */
  F.shown = function (c) {
    var d = H.draw, y = c[0] * .299 + c[1] * .587 + c[2] * .114;
    return 'rgb(' + c.map(function (x) { return Math.round(255 * Math.round(Math.max(0, Math.min(1, y + (x + d.lit - y - d.lit) * d.sat + d.lit)) * d.levels) / d.levels); }).join(',') + ')';
  };

  /* ------------------------------------------------------------------------------------------------ the picture */
  var PIXEL = 2, FAR = 7, DISC = .62, LIGHT = [-.45, .75, .5];
  var VERT = 'attribute vec3 p,n,c;uniform vec3 r,u,b,l;uniform vec4 v;uniform vec3 k;uniform float what;varying vec3 vn,vc,vp;' +
    'void main(){vec3 q=p;if(what>1.5)q=vec3(p.xz-l.xz*(p.y/l.y),.0).xzy+vec3(0.,.004,0.);vp=q;vn=n;vc=c;q.y-=v.w;' +       // what 2: its shadow, laid on the ground
    'float x=dot(q,r),y=dot(q,u),z=dot(q,b),w=(v.z-z)/v.z;gl_Position=vec4(x*v.x,y*v.y,k.x*w+k.y,w);}';
  var FRAG = 'precision highp float;uniform vec3 r,u,b,l;uniform vec3 d;uniform float what,tall;uniform vec3 floor_;varying vec3 vn,vc,vp;' +
    'void main(){vec3 c=vc;bool lit=true;if(what>.5){float a=atan(vp.z,vp.x);if(length(vp.xz)>' + DISC + '*(1.+.02*sin(a*3.+1.)+.012*sin(a*7.)))discard;c=floor_;lit=what<1.5;}' +
    'else{lit=gl_FrontFacing&&dot(normalize(vn),l)>0.;}' +
    'float s=ceil(abs(sin((tall-gl_FragCoord.y)*.42+.5*sin(gl_FragCoord.x*.12)))*2.);c=lit?c+(what>.5?0.:d.x):max(c-.0375*s,0.);' +
    'float y=dot(c,vec3(.299,.587,.114));c=clamp(y+(c-y)*d.y,0.,1.);gl_FragColor=vec4(floor(c*d.z+.5)/d.z,1.);}';
  var V = F.view = { yaw: 18, pitch: 8, zoom: 1, high: 0, spin: true }, stage, gl, solid, buf, count = 0, box = { r: .6, lo: 0, hi: 1.6 }, now = null, asked = 0, last = 0, seen = true;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function program(v, f, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) {
      var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    var o = { p: p };
    names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); });
    return o;
  }
  function start() {
    solid = program(VERT, FRAG, ['r', 'u', 'b', 'l', 'v', 'k', 'd', 'what', 'tall', 'floor_']);
    solid.at = ['p', 'n', 'c'].map(function (n) { return gl.getAttribLocation(solid.p, n); });
    buf = gl.createBuffer(); solid.floor = gl.createBuffer();
    var g = [];
    [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { g.push(q[0], 0, q[1], 0, 1, 0, 0, 0, 0); });
    gl.bindBuffer(gl.ARRAY_BUFFER, solid.floor); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
  }
  function room() {       // the canvas has as many pixels as fit, each PIXEL of the page's
    var w = Math.max(40, Math.round(stage.clientWidth / PIXEL)), h = Math.max(40, Math.round(stage.clientHeight / PIXEL));
    if (stage.width !== w) stage.width = w;
    if (stage.height !== h) stage.height = h;
  }
  function fill(t) {        // the triangles into the graphics chip: corner, the way it looks, colour
    var n = t.length / 12, d = new Float32Array(n * 27), k = 0, r = .4, lo = 0, hi = 1;
    for (var i = 0; i < t.length; i += 12) {
      var a = [t[i], t[i + 1], t[i + 2]], b = [t[i + 3], t[i + 4], t[i + 5]], c = [t[i + 6], t[i + 7], t[i + 8]], m = unit(cross(less(b, a), less(c, a)));
      [a, b, c].forEach(function (p) {
        d.set(p, k); d.set(m, k + 3); d[k + 6] = t[i + 9]; d[k + 7] = t[i + 10]; d[k + 8] = t[i + 11]; k += 9;
        r = Math.max(r, Math.sqrt(p[0] * p[0] + p[2] * p[2])); lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]);
      });
    }
    count = n * 3; box = { r: r, lo: lo, hi: hi };
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  }
  function frame() {        // what must be in the picture: the whole outfit from every side; closer in, the height the reader asks for
    var w = stage.width / 2, h = stage.height / 2, tall = (box.hi - box.lo) / 2, k = Math.min(h * .94 / (tall + .08), w * .92 / box.r) * (1 - .3 / FAR), mid = (box.hi + box.lo) / 2;
    return { k: Math.min(k, h * .94 / .85) * V.zoom, y: Math.max(.1, Math.min(box.hi, mid + V.high + .5 * (1 - 1 / V.zoom))) };
  }
  function attributes(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    solid.at.forEach(function (at, i) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12); });
  }
  function paint(time) {
    asked = 0;
    if (!stage || !count || gl.isContextLost()) return;
    var dt = Math.min(.1, (time - last) / 1000 || 0), going = V.spin && !still && seen && !document.hidden, to;
    last = time;
    if (going) V.yaw += 14 * dt;
    room();
    to = frame();
    if (!now || still) now = to;
    else { var s = 1 - Math.pow(.0005, dt); now = { k: now.k + (to.k - now.k) * s, y: now.y + (to.y - now.y) * s }; if (Math.abs(now.k / to.k - 1) + Math.abs(now.y - to.y) < .002) now = to; }
    var a = V.yaw * PI / 180, p = V.pitch * PI / 180, back = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], right = unit(cross(back, Y)), up = cross(right, back);
    var l = unit(add(add([right[0] * LIGHT[0], right[1] * LIGHT[0], right[2] * LIGHT[0]], up, LIGHT[1]), back, LIGHT[2])), deep = Math.max(2.5, box.r + 1.2, box.hi), n = (FAR - deep) / FAR, f = (FAR + deep) / FAR, B = -2 / (1 / n - 1 / f), A = -1 - B / n;
    gl.viewport(0, 0, stage.width, stage.height); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CW);        // Unity's front is clockwise, and its axes are left-handed: right is back x up (models.view)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(solid.p);
    gl.uniform3fv(solid.r, right); gl.uniform3fv(solid.u, up); gl.uniform3fv(solid.b, back); gl.uniform3fv(solid.l, l);
    gl.uniform4f(solid.v, now.k / stage.width * 2, now.k / stage.height * 2, FAR, now.y); gl.uniform3f(solid.k, A, B, 0);
    gl.uniform3f(solid.d, H.draw.lit, H.draw.sat, H.draw.levels); gl.uniform1f(solid.tall, stage.height); gl.uniform3fv(solid.floor_, F.floor);
    attributes(solid.floor); gl.uniform1f(solid.what, 1); gl.drawArrays(gl.TRIANGLES, 0, 6);
    attributes(buf); gl.uniform1f(solid.what, 2); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.uniform1f(solid.what, 0); gl.drawArrays(gl.TRIANGLES, 0, count);
    if (going || now !== to) ask();
  }
  function ask() { if (!asked && stage) asked = requestAnimationFrame(paint); }
  F.floor = [.5, .43, .36];

  var worn = null;
  F.dress = function (w, l, both) { worn = [w, l, both]; if (!gl || gl.isContextLost()) return; fill(F.shape(w, l, both)); ask(); };
  F.turn = function (x, y) { V.spin = false; V.yaw = (V.yaw + x) % 360; V.pitch = Math.max(-4, Math.min(60, V.pitch + (y || 0))); ask(); };
  F.closer = function (k) { V.spin = false; V.zoom = Math.max(1, Math.min(4, V.zoom * k)); if (V.zoom === 1) V.high = 0; stage.style.touchAction = V.zoom > 1 ? 'none' : ''; ask(); };
  F.reset = function () { V.yaw = 18; V.pitch = 8; V.zoom = 1; V.high = 0; V.spin = true; stage.style.touchAction = ''; ask(); };

  F.mount = function (canvas) {
    var set = { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false };
    try { gl = canvas.getContext('webgl', set) || canvas.getContext('experimental-webgl', set); } catch (e) { gl = null; }
    if (!gl) return false;
    stage = canvas;
    try { start(); } catch (e) { gl = stage = null; return false; }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    canvas.addEventListener('webglcontextrestored', function () { start(); if (worn) F.dress.apply(null, worn); });

    /* mouse and fingers: across turns it; up and down tilts it, or moves along it when it is close. Two fingers come closer */
    var held = {}, gap = 0;
    function fingers() { return Object.keys(held).map(function (k) { return held[k]; }); }
    canvas.addEventListener('pointerdown', function (e) {
      V.spin = false; held[e.pointerId] = [e.clientX, e.clientY]; gap = 0;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('held');
    });
    canvas.addEventListener('pointermove', function (e) {
      var was = held[e.pointerId], to = [e.clientX, e.clientY];
      if (!was) return;
      held[e.pointerId] = to;
      var all = fingers();
      if (all.length === 2) { var g = Math.hypot(all[0][0] - all[1][0], all[0][1] - all[1][1]); if (gap) F.closer(g / gap); gap = g; return; }
      if (all.length > 2) return;
      var dy = to[1] - was[1], down = e.pointerType !== 'touch' || V.zoom > 1;
      if (V.zoom > 1) { V.high = Math.max(-.9, Math.min(1.2, V.high + dy / PIXEL / now.k)); dy = 0; }
      F.turn((was[0] - to[0]) * -.6, down ? dy * .35 : 0);
    });
    function gone(e) { delete held[e.pointerId]; gap = 0; if (!fingers().length) canvas.classList.remove('held'); }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { canvas.addEventListener(n, gone); });
    canvas.addEventListener('wheel', function (e) { if (document.activeElement !== canvas) return; e.preventDefault(); F.closer(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });      // only once it was clicked: the page must still scroll
    canvas.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (k && k[1] && V.zoom > 1) { V.high = Math.max(-.9, Math.min(1.2, V.high - k[1] * .02)); V.spin = false; ask(); }
      else if (k) F.turn(k[0], k[1]);
      else if (e.key === '+' || e.key === '=') F.closer(1.25);
      else if (e.key === '-') F.closer(.8);
      else if (e.key === 'Home') F.reset();
      else return;
      e.preventDefault();
    });
    if (window.ResizeObserver) new ResizeObserver(function () { ask(); }).observe(canvas); else addEventListener('resize', ask);
    if (window.IntersectionObserver) new IntersectionObserver(function (l) { seen = l[l.length - 1].isIntersecting; if (seen) ask(); }).observe(canvas);
    document.addEventListener('visibilitychange', function () { last = 0; ask(); });
    return true;
  };
})();
