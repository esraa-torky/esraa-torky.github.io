// Work page: the deck of approved feedback notes, with a filter.
// Only notes ticked "Approved" in the sheet arrive here (see feedback/apps-script.gs).
(function () {
  var box = document.getElementById('notes');
  if (!box) return;
  var deck = box.querySelector('.notes-deck');
  var filter = box.querySelector('.notes-filter');
  var swipe = box.querySelector('.notes-swipe');
  var nav = box.querySelector('.notes-nav');
  var count = box.querySelector('.notes-count');
  var prev = nav.querySelector('[data-move="-1"]');
  var next = nav.querySelector('[data-move="1"]');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KINDS = [['all', 'All'], ['client', 'Clients'], ['team', 'Team'], ['manager', 'Managers'], ['volunteer', 'Volunteering']];
  var ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var all = [], list = [], at = 0, kind = 'all', busy = false;

  function paper(cls, inner) { return '<article class="pnote ' + cls + '">' + inner + '</article>'; }
  function message(h, p, action) {
    deck.innerHTML = paper('back', '') + paper('back', '<span class="tape" aria-hidden="true"></span>') +
      paper('top empty', '<span class="tape" aria-hidden="true"></span><h3>' + h + '</h3><p>' + p + '</p>' +
        (action ? '<button type="button" class="say-ghost" data-act="' + action[0] + '">' + action[1] + '</button>' : ''));
    var b = deck.querySelector('[data-act]');
    if (b) b.onclick = action[2];
  }

  function show() {
    var n = list.length;
    nav.hidden = swipe.hidden = n < 2;
    if (!n) {
      var label = kind === 'all' ? '' : KINDS.filter(function (k) { return k[0] === kind; })[0][1].toLowerCase();
      if (kind === 'all') message('No notes here yet.', 'If we’ve worked together, yours could be the first one.');
      else message('No notes from ' + (label === 'team' ? 'teammates' : label) + ' yet.', 'Notes from the other groups are a tap away.', ['all', 'Show all notes', function () { pick('all'); filter.querySelector('[data-kind="all"]').focus(); }]);
      return;
    }
    var backs = Math.min(2, n - 1), h = '';
    for (var b = 0; b < 2; b++) h += paper('back', b === 1 ? '<span class="tape" aria-hidden="true"></span>' : '').replace('class="pnote back"', 'class="pnote back"' + (b >= backs ? ' hidden' : ''));
    h += '<article class="pnote top" aria-label="Note ' + (at + 1) + ' of ' + n + '"><span class="tape" aria-hidden="true"></span>' + NOTES.noteHTML(list[at], true) + '</article>';
    deck.innerHTML = h;
    fit();
    count.textContent = (at + 1) + ' of ' + n;
    prev.disabled = at === 0;
    next.disabled = at === n - 1;
    // A button that just turned off can't keep focus: hand it to the other arrow.
    if (document.activeElement === next && next.disabled) prev.focus();
    if (document.activeElement === prev && prev.disabled) next.focus();
    drag(deck.querySelector('.pnote.top'));
  }

  // Size the paper to the longest note in this group, so long notes never spill
  // out and the arrows stay put while you move between notes.
  var fitFor = '';
  function fit() {
    var key = kind + '|' + deck.clientWidth + '|' + list.length;
    if (!list.length) { deck.style.height = ''; fitFor = ''; return; }
    if (key === fitFor) return;
    var probe = document.createElement('article');
    probe.className = 'pnote top probe';
    probe.setAttribute('aria-hidden', 'true');
    deck.appendChild(probe);
    var tallest = 0;
    list.forEach(function (n) {
      probe.innerHTML = '<span class="tape"></span>' + NOTES.noteHTML(n, true);
      tallest = Math.max(tallest, probe.offsetHeight);
    });
    deck.removeChild(probe);
    deck.style.height = tallest + 'px';
    fitFor = key;
  }
  window.addEventListener('resize', function () { if (list.length) fit(); });

  function step(d) {
    var to = at + d;
    if (busy || to < 0 || to >= list.length) return;
    var top = deck.querySelector('.pnote.top');
    if (calm || !top) { at = to; show(); return; }
    busy = true;
    top.style.transition = 'transform .28s ease-in, opacity .28s ease-in';
    top.style.transform = 'translate(' + (-d * 560) + 'px, 20px) rotate(' + (-d * 14) + 'deg)';
    top.style.opacity = '0';
    setTimeout(function () { busy = false; at = to; show(); }, 280);
  }

  function drag(el) {
    el.addEventListener('pointerdown', function (e) {
      if (list.length < 2 || (e.button !== undefined && e.button !== 0) || e.target.closest('a, button')) return;
      var x0 = e.clientX, dx = 0;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      el.style.transition = 'none';
      function move(ev) { dx = ev.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 30 + 'deg)'; }
      function up() {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (dx < -90 && at < list.length - 1) return step(1);
        if (dx > 90 && at > 0) return step(-1);
        el.style.transition = calm ? 'none' : 'transform .28s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
      }
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }

  function pick(k) {
    kind = k; at = 0;
    list = k === 'all' ? all : all.filter(function (n) { return n.rel === k; });
    filter.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind') === k); });
    show();
  }

  function buildFilter() {
    filter.innerHTML = KINDS.map(function (k) {
      var c = k[0] === 'all' ? all.length : all.filter(function (n) { return n.rel === k[0]; }).length;
      return '<button type="button" data-kind="' + k[0] + '" aria-pressed="' + (k[0] === 'all') + '">' + k[1] + ' <span>' + c + '</span></button>';
    }).join('');
    filter.querySelectorAll('button').forEach(function (b) { b.onclick = function () { pick(b.getAttribute('data-kind')); }; });
    filter.hidden = all.length === 0;
  }

  prev.onclick = function () { step(-1); };
  next.onclick = function () { step(1); };
  box.addEventListener('keydown', function (e) {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  // Loading: blank paper lines in the same frame, only if it takes a moment.
  var wait = setTimeout(function () {
    deck.innerHTML = paper('back', '') + paper('back', '') + paper('top loading', '<span class="sr-only">Loading notes…</span><i style="width:40%"></i><i style="width:90%"></i><i style="width:75%"></i><i style="width:55%"></i>');
  }, 300);
  function start() {
  NOTES.load().then(function (notes) {
    clearTimeout(wait);
    all = notes.filter(function (n) { return n && (n.note || (n.agreed && n.agreed.length) || (n.words && n.words.length)); });
    buildFilter(); pick('all');
  }).catch(function () {
    clearTimeout(wait);
    message('The notes didn’t load.', 'It might be the connection. Nothing is lost, they’re all still saved.', ['retry', 'Try again', function () { deck.innerHTML = ''; start(); }]);
  });
  }
  start();
})();
