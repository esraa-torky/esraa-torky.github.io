// Home page: on phones the three cards sit in a row you swipe through; the dots show where you are.
(function () {
  var row = document.querySelector('.doors');
  var dots = Array.prototype.slice.call(document.querySelectorAll('.door-dots span'));
  if (!row || !dots.length) return;
  var cards = Array.prototype.slice.call(row.children);
  function mark() {
    var r = row.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, bd = Infinity;
    cards.forEach(function (c, k) { var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd) { bd = d; best = k; } });
    dots.forEach(function (d, k) { d.classList.toggle('on', k === best); });
  }
  row.addEventListener('scroll', function () { window.requestAnimationFrame(mark); }, { passive: true });
  window.addEventListener('resize', mark);
  mark();
})();
