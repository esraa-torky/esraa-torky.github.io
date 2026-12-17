// Work page: the nine project steps and the client picker.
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
