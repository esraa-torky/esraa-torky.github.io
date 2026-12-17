// Work page: the nine project steps, the client picker and the project cards.
(function () {
  var stepBtns = Array.prototype.slice.call(document.querySelectorAll('[data-step]'));
  var stepInfo = Array.prototype.slice.call(document.querySelectorAll('[data-step-info]'));
  var walker = document.getElementById('mini-walker');
  var step = 0;
  var scroller = document.querySelector('.steps-scroll');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setStep(i) {
    step = Math.max(0, Math.min(stepBtns.length - 1, i));
    stepBtns.forEach(function (b, k) {
      var li = b.parentNode;
      li.classList.toggle('is-current', k === step);
      li.classList.toggle('is-done', k < step);
      b.setAttribute('aria-pressed', k === step ? 'true' : 'false');
    });
    stepInfo.forEach(function (el, k) { el.hidden = k !== step; });
    document.querySelector('.step-panel').style.setProperty('--p', ((step + 1) * 100 / stepBtns.length).toFixed(2) + '%');
    walker.style.setProperty('--walk', ((step + 0.5) * 100 / stepBtns.length).toFixed(3) + '%');
    // On a narrow screen the steps scroll sideways: keep the current one in the middle.
    if (scroller.scrollWidth > scroller.clientWidth + 2) {
      var b = stepBtns[step].getBoundingClientRect(), s = scroller.getBoundingClientRect();
      scroller.scrollTo({ left: scroller.scrollLeft + (b.left + b.width / 2) - (s.left + s.width / 2), behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  stepBtns.forEach(function (b) { b.addEventListener('click', function () { setStep(+b.dataset.step); }); });
  document.getElementById('prev-step').addEventListener('click', function () { setStep(step - 1); });
  document.getElementById('next-step').addEventListener('click', function () { setStep(step + 1); });
  setStep(0);

  // Swipe left or right on the step panel to move between steps.
  function onSwipe(el, fn) {
    var x0 = null, y0 = 0;
    el.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) fn(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  var panel = document.querySelector('.step-panel');
  onSwipe(panel, function (d) {
    var before = step;
    setStep(step + d);
    if (step !== before && !reduce) {
      panel.classList.remove('slide-l', 'slide-r');
      void panel.offsetWidth;
      panel.classList.add(d > 0 ? 'slide-l' : 'slide-r');
    }
  });

  // On phones the project cards sit in a row you swipe through; the dots show where you are.
  var row = document.querySelector('.projects');
  var dotsBox = document.querySelector('.proj-dots');
  if (row && dotsBox) {
    var cards = Array.prototype.slice.call(row.children);
    cards.forEach(function () { dotsBox.appendChild(document.createElement('span')); });
    var dots = Array.prototype.slice.call(dotsBox.children);
    function markDot() {
      var r = row.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, bd = Infinity;
      cards.forEach(function (c, k) { var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd) { bd = d; best = k; } });
      dots.forEach(function (d, k) { d.classList.toggle('on', k === best); });
    }
    row.addEventListener('scroll', function () { window.requestAnimationFrame(markDot); }, { passive: true });
    window.addEventListener('resize', markDot);
    markDot();
  }

  var clientBtns = Array.prototype.slice.call(document.querySelectorAll('[data-client]'));
  var clientInfo = Array.prototype.slice.call(document.querySelectorAll('[data-client-info]'));
  clientBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.dataset.client;
      clientBtns.forEach(function (x, k) { x.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      clientInfo.forEach(function (el, k) { el.hidden = k !== i; });
      if (window.matchMedia('(max-width: 960px)').matches) clientInfo[i].scrollIntoView({ block: 'nearest' });
    });
  });
})();
