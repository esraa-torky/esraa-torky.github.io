// Home page: show the newest approved note on the little desk, if there is one.
(function () {
  var desk = document.querySelector('.say-desk .sheet.c');
  if (!desk) return;
  NOTES.load().then(function (notes) {
    var n = notes.filter(function (x) { return x && x.note; })[0];
    if (!n) return;
    var rel = NOTES.relLabel(n.rel) + (n.project ? ' · ' + n.project : '');
    desk.innerHTML = '<span class="tape"></span>' +
      '<span class="pn-rel" style="color:' + (NOTES.INK[n.rel] || '#A8481F') + '">' + NOTES.esc(rel) + '</span>' +
      '<span class="say-quote">“' + NOTES.esc(n.note) + '”</span>' +
      (n.words && n.words.length ? '<span class="pn-words">' + NOTES.esc(n.words.join(', ').toLowerCase()) + '</span>' : '');
    var read = document.querySelector('[data-say-read]');
    if (read) read.hidden = false;
    // The desk becomes real content once it shows a real note.
    desk.parentNode.removeAttribute('aria-hidden');
  }).catch(function () { /* keep the "be the first" note */ });
})();
