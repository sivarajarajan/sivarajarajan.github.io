// A single field of dots that morphs into a different scene for each section.
// Sections opt in with data-scene="name"; the scene is drawn inside the
// section's .viz element when it has one, otherwise across the section.
(function () {
  var canvas = document.getElementById('dots');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  var W = 0, H = 0, dpr = 1, N = 0;
  var dots = [];
  var color = '13, 148, 136';
  var pointer = { x: -1e4, y: -1e4 };
  var sections = [].slice.call(document.querySelectorAll('[data-scene]'));

  function rand(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // Spread points evenly through a unit disk
  function sunflower(i, n) {
    var r = Math.sqrt((i + .5) / n), a = i * 2.39996;
    return [r * Math.cos(a), r * Math.sin(a)];
  }

  // Walk a set of polylines and return the point at fraction u of total length
  function makePath(lines) {
    var segs = [], total = 0;
    lines.forEach(function (pts) {
      for (var k = 0; k < pts.length - 1; k++) {
        var a = pts[k], b = pts[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segs.push([a, b, total, len]); total += len;
      }
    });
    return function (u) {
      var d = (u % 1) * total;
      for (var s = 0; s < segs.length; s++) {
        var g = segs[s];
        if (d <= g[2] + g[3]) { var f = (d - g[2]) / g[3]; return [g[0][0] + (g[1][0] - g[0][0]) * f, g[0][1] + (g[1][1] - g[0][1]) * f]; }
      }
      var last = segs[segs.length - 1]; return last[1].slice();
    };
  }

  function roundRect(x0, y0, x1, y1, r) {
    var pts = [], steps = 6;
    var corners = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
    corners.forEach(function (c) {
      for (var k = 0; k <= steps; k++) {
        var a = c[2] + (k / steps) * Math.PI / 2;
        pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
      }
    });
    pts.push(pts[0]);
    return pts;
  }

  var browserPath = makePath([
    roundRect(-.95, -.68, .95, .68, .08),
    [[-.95, -.46], [.95, -.46]],
    [[-.75, -.25], [.55, -.25]], [[-.75, -.05], [.75, -.05]], [[-.75, .15], [.35, .15]], [[-.75, .38], [.1, .38]]
  ]);
  var phonePath = makePath([
    roundRect(-.48, -.95, .48, .95, .14),
    [[-.12, -.83], [.12, -.83]],
    [[-.05, .84], [.05, .84]]
  ]);
  var chipLines = [roundRect(-.45, -.45, .45, .45, .05), roundRect(-.22, -.22, .22, .22, .03)];
  for (var p = -3; p <= 3; p++) {
    var o = p * .11;
    chipLines.push([[o, -.45], [o, -.85]], [[o, .45], [o, .85]], [[-.45, o], [-.85, o]], [[.45, o], [.85, o]]);
  }
  var chipPath = makePath(chipLines);

  // Gear outline: 12 trapezoid teeth between a root and a tip radius
  var gearPts = [], teeth = 12, rootR = .84, tipR = .97;
  for (var g = 0; g < teeth; g++) {
    var a0 = g / teeth * TAU, step = TAU / teeth;
    [[rootR, 0], [rootR, .2], [tipR, .32], [tipR, .68], [rootR, .8]].forEach(function (q) {
      var a = a0 + q[1] * step; gearPts.push([q[0] * Math.cos(a), q[0] * Math.sin(a)]);
    });
  }
  gearPts.push(gearPts[0]);
  var gearPath = makePath([gearPts]);

  // Ray-cast from the centre to the edge of a cloud made of overlapping circles
  var blobs = [[-.42, .1, .32], [0, -.12, .42], [.42, .08, .3], [-.15, .2, .3], [.2, .2, .3]];
  function cloudEdge(a) {
    var dx = Math.cos(a), dy = Math.sin(a), r = 0;
    for (var d = 0; d < 1.4; d += .01) {
      var x = dx * d, y = dy * d, inside = false;
      for (var b = 0; b < blobs.length; b++) if (Math.hypot(x - blobs[b][0], y - blobs[b][1]) < blobs[b][2]) { inside = true; break; }
      if (inside) r = d;
    }
    return [dx * r, dy * r - .2];
  }
  var cloudCache = {};

  // Each scene maps (dot index, count, time) to [x, y, alpha] in a -1..1 box.
  // "fill" scenes stretch across the viewport width instead of keeping a square.
  var scenes = {
    gear: function (i, n, t) {
      var u = i / n, spin = t * .12;
      if (u < .72) {
        var g = gearPath(u / .72), c = Math.cos(spin), s = Math.sin(spin);
        return [g[0] * c - g[1] * s, g[0] * s + g[1] * c, .85];
      }
      var b = ((u - .72) / .28) * TAU - spin * 1.6;
      return [.7 * Math.cos(b), .7 * Math.sin(b), .45];
    },
    wave: { fill: true, fn: function (i, n, t) {
      var cols = 46, rows = Math.ceil(n / cols), c = i % cols, r = Math.floor(i / cols);
      var x = -1 + 2 * (c + .5) / cols, y = -.8 + 1.6 * (r + .5) / rows;
      var w = Math.sin(x * 3.2 + t * .9 + r * .35) * .18;
      return [x, y + w, .18 + .22 * (1 + Math.sin(x * 2 + t + r)) / 2];
    } },
    grid: { fill: true, fn: function (i, n, t) {
      var cols = 30, rows = Math.ceil(n / cols), c = i % cols, r = Math.floor(i / cols);
      var tw = .5 + .5 * Math.sin(t * 1.3 + rand(i) * TAU);
      return [-1 + 2 * (c + .5) / cols, -1 + 2 * (r + .5) / rows, .06 + .14 * tw];
    } },
    orbit: function (i, n, t) {
      var u = i / n;
      if (u < .42) { var s = sunflower(i, Math.floor(n * .42)); return [s[0] * .38, s[1] * .38, .55]; }
      var tilt = -.35, ct = Math.cos(tilt), st = Math.sin(tilt), x, y, a;
      if (u < .86) {
        a = ((u - .42) / .44) * TAU;
        x = .9 * Math.cos(a); y = .3 * Math.sin(a);
        var behind = Math.sin(a) < 0 && Math.abs(x) < .38;
        return [x * ct - y * st, x * st + y * ct, behind ? .12 : .6];
      }
      a = t * .5; var k = i - Math.floor(n * .86), m = n - Math.floor(n * .86);
      var sp = sunflower(k, m);
      x = .9 * Math.cos(a) + sp[0] * .08; y = .3 * Math.sin(a) + sp[1] * .08;
      return [x * ct - y * st, x * st + y * ct, 1];
    },
    stream: function (i, n, t) {
      var bars = 14, per = Math.floor(n / bars), b = Math.min(bars - 1, Math.floor(i / per)), k = i - b * per;
      var h = .25 + .7 * Math.abs(Math.sin(t * 1.4 + b * .7) * Math.cos(t * .6 + b * .3));
      var f = k / per, x = -.9 + 1.8 * (b + .5) / bars + ((k % 2) - .5) * .05;
      var on = f < h;
      return [x, .8 - Math.min(f, h) * 1.6, on ? .4 + .5 * f / h : 0];
    },
    cloud: function (i, n, t) {
      var u = i / n;
      if (u < .62) {
        var key = i + ':' + n;
        if (!cloudCache[key]) cloudCache[key] = cloudEdge((u / .62) * TAU);
        var e = cloudCache[key];
        return [e[0], e[1], .75];
      }
      var x = -.5 + rand(i) * 1, fall = (rand(i + 9) + t * .25) % 1;
      return [x, .35 + fall * .6, .7 * (1 - fall)];
    },
    browser: function (i, n, t) {
      var u = i / n;
      if (u < .03) { var d = Math.floor(u / .01); return [-.85 + d * .09, -.57, .9]; }
      var pt = browserPath((u - .03) / .97 + t * .01);
      return [pt[0], pt[1], .65];
    },
    phone: function (i, n, t) {
      var u = i / n;
      if (u < .62) { var pt = phonePath(u / .62); return [pt[0], pt[1], .75]; }
      if (u < .86) {
        var k = i - Math.floor(n * .62), cell = k % 12, c = cell % 3, r = Math.floor(cell / 3);
        var jx = (rand(k) - .5) * .1, jy = (rand(k + 3) - .5) * .1;
        return [-.24 + c * .24 + jx, -.5 + r * .27 + jy, .4];
      }
      var a = ((u - .86) / .14) * TAU, rr = .05 + ((t * .35) % 1) * .3;
      return [rr * Math.cos(a), .55 + rr * Math.sin(a), .9 * (1 - rr / .35)];
    },
    chip: function (i, n, t) {
      var u = i / n, pt = chipPath(u);
      var pulse = .5 + .5 * Math.sin(u * 60 - t * 3);
      return [pt[0], pt[1], .35 + .55 * pulse];
    },
    signal: function (i, n, t) {
      var rings = 7, per = Math.floor(n / rings), k = Math.min(rings - 1, Math.floor(i / per));
      var a = ((i - k * per) / per) * TAU, r = ((k / rings) + t * .08) % 1;
      return [-.1 + r * Math.cos(a) * 1.05, r * Math.sin(a) * 1.05, .9 * (1 - r)];
    }
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    var want = W < 700 ? 360 : 640;
    if (want !== N) {
      N = want; dots = [];
      for (var i = 0; i < N; i++) dots.push({ x: rand(i) * W, y: rand(i + 1) * H, a: 0, k: .05 + rand(i + 2) * .06 });
    }
  }

  function readColor() {
    color = getComputedStyle(document.documentElement).getPropertyValue('--dot').trim() || color;
  }

  // The active section is the one nearest the middle of the viewport
  function activeSection() {
    var best = null, bestD = Infinity, mid = H / 2;
    for (var s = 0; s < sections.length; s++) {
      var r = sections[s].getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) continue;
      var d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bestD) { bestD = d; best = sections[s]; }
    }
    return best;
  }

  var start = performance.now();
  function frame(now) {
    var t = reduced ? 0 : (now - start) / 1000;
    var sec = activeSection();
    var scene = sec && scenes[sec.dataset.scene];
    var fn = scene && (scene.fn || scene), fill = scene && scene.fill;
    var box = null;
    if (sec) {
      var viz = sec.querySelector('.viz');
      var vr = viz && viz.getBoundingClientRect();
      box = vr && vr.width > 0 && vr.height > 0 ? vr : sec.getBoundingClientRect();
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var size = W < 700 ? 1.5 : 1.8;

    for (var i = 0; i < N; i++) {
      var d = dots[i], tx = d.x, ty = d.y, ta = 0;
      if (fn && box) {
        var v = fn(i, N, t);
        if (fill) {
          tx = W / 2 + v[0] * W / 2;
          ty = box.top + box.height / 2 + v[1] * Math.min(box.height, H) / 2;
        } else {
          var s = Math.min(box.width, box.height) / 2 * .95;
          tx = box.left + box.width / 2 + v[0] * s;
          ty = box.top + box.height / 2 + v[1] * s;
        }
        ta = v[2];
      }
      var k = reduced ? 1 : d.k;
      d.x += (tx - d.x) * k; d.y += (ty - d.y) * k; d.a += (ta - d.a) * k;

      // Nudge dots away from the pointer
      var dx = d.x - pointer.x, dy = d.y - pointer.y, dist = dx * dx + dy * dy;
      var px = d.x, py = d.y;
      if (dist < 6400 && !reduced) { var push = (1 - Math.sqrt(dist) / 80) * 14; var m = Math.sqrt(dist) || 1; px += dx / m * push; py += dy / m * push; }

      if (d.a < .02) continue;
      ctx.fillStyle = 'rgba(' + color + ',' + d.a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', function () { pointer.x = pointer.y = -1e4; });
  new MutationObserver(readColor).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  resize(); readColor();
  requestAnimationFrame(frame);
})();
