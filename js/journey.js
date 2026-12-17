// The journey: as you scroll, the character walks along the path to the stop in view.
// Clicking a stop or the arrows scrolls there. "Look closer" opens details; photo stacks shuffle.
(function () {
  var stops = Array.prototype.slice.call(document.querySelectorAll('.stop'));
  var map = document.getElementById('map');
  var walker = document.getElementById('walker');
  var progress = document.getElementById('progress');
  var num = document.getElementById('stop-num');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 1241px)');
  var current = -1;
  var openIdx = null;
  var ticking = false;
  // Viewport height, kept steady: phone address bars and embedded previews change the
  // height without any scrolling, and the walker must not react to that.
  var vh = window.innerHeight, vw = window.innerWidth;
  var band = null; // visible slice of the page when it sits inside a frame that does not scroll itself
  function framed() { return document.documentElement.scrollHeight - window.innerHeight < 4; }
  function focusAt() {
    if (band && framed()) return band;
    return vh * 0.45;
  }

  // Stop centres on the path, in map coordinates.
  var PTS = stops.map(function (s) { return [+s.dataset.x, +s.dataset.y]; });
  var FIRST = PTS[0][1], LAST = PTS[PTS.length - 1][1];

  // Path position by height, sampled once (the path only goes down).
  var table = [];
  var total = progress.getTotalLength();
  for (var i = 0; i <= 400; i++) {
    var pt = progress.getPointAtLength(total * i / 400);
    table.push([pt.y, pt.x, i / 400]);
  }
  function onPath(y) {
    for (var j = 1; j < table.length; j++) {
      if (table[j][0] >= y) {
        var a = table[j - 1], b = table[j], t = (y - a[0]) / ((b[0] - a[0]) || 1);
        return { x: a[1] + (b[1] - a[1]) * t, f: a[2] + (b[2] - a[2]) * t };
      }
    }
    var z = table[table.length - 1];
    return { x: z[1], f: 1 };
  }
  function side(i) { return i % 2 === 0 ? 40 : -110; }

  function setCurrent(k) {
    if (k === current) return;
    current = k;
    stops.forEach(function (el, n) {
      el.classList.toggle('is-current', n === k);
      el.classList.toggle('is-done', n < k);
    });
    num.textContent = k + 1;
  }

  function update() {
    ticking = false;
    var r = map.getBoundingClientRect();
    var focusY = focusAt();
    if (wide.matches) {
      var y = Math.max(FIRST, Math.min(LAST, focusY - r.top));
      var k = 0;
      while (k < PTS.length - 1 && PTS[k + 1][1] <= y) k++;
      var t = k < PTS.length - 1 ? (y - PTS[k][1]) / (PTS[k + 1][1] - PTS[k][1]) : 0;
      var s = k < PTS.length - 1 ? side(k) + (side(k + 1) - side(k)) * t : side(k);
      var p = onPath(y);
      walker.style.left = (p.x + s) + 'px';
      walker.style.top = (y - 46) + 'px';
      walker.classList.toggle('is-walking', t > 0.05 && t < 0.95);
      progress.setAttribute('stroke-dasharray', (p.f * 100).toFixed(2) + ' 100');
      setCurrent(t > 0.5 ? k + 1 : k);
    } else if (road.ok) {
      road.target = Math.max(road.ys[0], Math.min(road.ys[road.ys.length - 1], focusY - r.top));
      if (reduce || road.y === null) { road.y = road.target; placeRoadWalker(); }
      else if (!road.anim) { road.anim = true; requestAnimationFrame(stepRoad); }
    } else {
      var best = 0, bestD = Infinity;
      stops.forEach(function (st, n) {
        var m = st.querySelector('.marker').getBoundingClientRect();
        var d = Math.abs(m.top + m.height / 2 - focusY);
        if (d < bestD) { bestD = d; best = n; }
      });
      setCurrent(best);
    }
  }

  // Phone and tablet: a winding road down the left side, and the character walks it as you scroll.
  var roadSvg = document.getElementById('road');
  var road = { ok: false, ys: [], table: [], y: null, target: 0, anim: false, moved: 0 };
  var CX = 24, SWAY = 18;
  function buildRoad() {
    road.ok = false;
    if (wide.matches || !roadSvg) { map.classList.remove('has-road'); walker.style.transform = ''; return; }
    var top = map.getBoundingClientRect().top;
    road.ys = stops.map(function (st) {
      var m = st.querySelector('.marker').getBoundingClientRect();
      return m.top - top + m.height / 2;
    });
    var h = map.offsetHeight;
    road.h = h;
    var d = 'M' + CX + ' 0 L' + CX + ' ' + road.ys[0].toFixed(1);
    for (var n = 1; n < road.ys.length; n++) {
      var y0 = road.ys[n - 1], y1 = road.ys[n], g = y1 - y0, sw = n % 2 ? SWAY : -SWAY;
      d += ' C' + (CX + sw) + ' ' + (y0 + g * 0.3).toFixed(1) + ' ' + (CX + sw) + ' ' + (y0 + g * 0.7).toFixed(1) + ' ' + CX + ' ' + y1.toFixed(1);
    }
    roadSvg.setAttribute('width', 60);
    roadSvg.setAttribute('height', h);
    roadSvg.setAttribute('viewBox', '0 0 60 ' + h);
    Array.prototype.forEach.call(roadSvg.querySelectorAll('path'), function (pth) { pth.setAttribute('d', d); });
    var done = roadSvg.querySelector('.road-done');
    var len = done.getTotalLength();
    road.table = [];
    for (var q = 0; q <= 600; q++) {
      var pt = done.getPointAtLength(len * q / 600);
      road.table.push([pt.y, pt.x, q / 600]);
    }
    map.classList.add('has-road');
    road.ok = true;
    road.y = null;
  }
  function roadAt(y) {
    var tb = road.table;
    for (var j = 1; j < tb.length; j++) {
      if (tb[j][0] >= y) {
        var a = tb[j - 1], b = tb[j], t = (y - a[0]) / ((b[0] - a[0]) || 1);
        return { x: a[1] + (b[1] - a[1]) * t, f: a[2] + (b[2] - a[2]) * t, dx: (b[1] - a[1]) / ((b[0] - a[0]) || 1) };
      }
    }
    var z = tb[tb.length - 1];
    return { x: z[1], f: 1, dx: 0 };
  }
  function placeRoadWalker() {
    var p = roadAt(road.y);
    walker.style.left = (p.x - 22) + 'px';
    walker.style.top = Math.min(road.y - 50, road.h - 60) + 'px';
    // Lean a little into the bends, like walking a winding path.
    walker.style.setProperty('--lean', Math.max(-12, Math.min(12, p.dx * 40)).toFixed(1) + 'deg');
    roadSvg.querySelector('.road-done').setAttribute('stroke-dasharray', (p.f * 100).toFixed(2) + ' 100');
    var k = 0;
    while (k < road.ys.length - 1 && road.ys[k + 1] <= road.y + 30) k++;
    setCurrent(k);
  }
  function stepRoad() {
    var gap = road.target - road.y;
    if (Math.abs(gap) < 0.6) {
      road.y = road.target; road.anim = false;
      walker.classList.remove('is-walking');
      placeRoadWalker();
      return;
    }
    // Walk at a steady pace towards where you scrolled, never teleport.
    var stepLen = Math.max(1.5, Math.min(Math.abs(gap) * 0.14, 26));
    road.y += gap > 0 ? Math.min(stepLen, gap) : Math.max(-stepLen, gap);
    walker.classList.add('is-walking');
    walker.classList.toggle('is-back', gap < 0);
    placeRoadWalker();
    requestAnimationFrame(stepRoad);
  }
  function rebuild() { buildRoad(); onScroll(); }
  var lastW = -1, lastH = -1;
  function mapChanged() {
    var w = map.offsetWidth, h = map.offsetHeight;
    if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
    lastW = w; lastH = h;
    rebuild();
  }
  if (window.ResizeObserver) new ResizeObserver(mapChanged).observe(map);
  window.addEventListener('load', mapChanged);
  // Inside a preview frame that grows to the page's full height, scroll events never fire.
  // There, follow which part of the page is on screen instead.
  if (window.IntersectionObserver) {
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = stops.indexOf(en.target);
        if (en.isIntersecting) seen[i] = [en.intersectionRect.top, en.intersectionRect.bottom];
        else delete seen[i];
      });
      var lo = Infinity, hi = -Infinity;
      Object.keys(seen).forEach(function (k) { lo = Math.min(lo, seen[k][0]); hi = Math.max(hi, seen[k][1]); });
      band = hi > lo ? lo + (hi - lo) * 0.45 : null;
      if (framed()) onScroll();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    stops.forEach(function (st) { io.observe(st); });
  }
  else window.addEventListener('load', rebuild);
  if (wide.addEventListener) wide.addEventListener('change', function () { walker.classList.remove('is-walking', 'is-back'); rebuild(); });
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    if (window.innerWidth === vw) return; // height-only change: no scrolling happened
    vw = window.innerWidth; vh = window.innerHeight;
    onScroll();
  });

  function scrollToStop(k) {
    k = Math.max(0, Math.min(stops.length - 1, k));
    var top = wide.matches
      ? window.scrollY + map.getBoundingClientRect().top + PTS[k][1]
      : window.scrollY + stops[k].querySelector('.marker').getBoundingClientRect().top + 24;
    window.scrollTo({ top: Math.max(0, top - focusAt()), behavior: reduce ? 'auto' : 'smooth' });
  }

  function setOpen(k) {
    var prev = openIdx;
    if (prev !== null) {
      document.getElementById('pop-' + prev).hidden = true;
      document.getElementById('more-' + prev).setAttribute('aria-expanded', 'false');
    }
    openIdx = k;
    if (k !== null) {
      document.getElementById('pop-' + k).hidden = false;
      document.getElementById('more-' + k).setAttribute('aria-expanded', 'true');
      document.getElementById('close-' + k).focus({ preventScroll: true });
    } else if (prev !== null) {
      document.getElementById('more-' + prev).focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-open],[data-stack],[data-close]');
    if (!el) return;
    if (el.hasAttribute('data-go')) { if (openIdx !== null) setOpen(null); scrollToStop(+el.dataset.go); }
    else if (el.hasAttribute('data-open')) { var k = +el.dataset.open; setOpen(openIdx === k ? null : k); }
    else if (el.hasAttribute('data-stack')) { if (el.querySelectorAll('.polaroid').length > 1) el.classList.toggle('flipped'); scrollToStop(+el.dataset.stack); }
    else if (el.hasAttribute('data-close')) setOpen(null);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openIdx !== null) setOpen(null);
  });

  document.getElementById('prev').addEventListener('click', function () { if (openIdx !== null) setOpen(null); scrollToStop(Math.max(current, 0) - 1); });
  document.getElementById('next').addEventListener('click', function () { if (openIdx !== null) setOpen(null); scrollToStop(Math.max(current, 0) + 1); });

  update();
})();
