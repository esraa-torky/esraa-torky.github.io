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
    var focusY = window.innerHeight * 0.45;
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
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  function scrollToStop(k) {
    k = Math.max(0, Math.min(stops.length - 1, k));
    var top = wide.matches
      ? window.scrollY + map.getBoundingClientRect().top + PTS[k][1]
      : window.scrollY + stops[k].querySelector('.marker').getBoundingClientRect().top + 24;
    window.scrollTo({ top: Math.max(0, top - window.innerHeight * 0.45), behavior: reduce ? 'auto' : 'smooth' });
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
