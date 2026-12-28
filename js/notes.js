// Feedback notes: how one note looks, and loading the approved ones.
// Used by the Work page (the notes deck), the home page card and the
// thank-you step of the feedback cards, so a note looks the same everywhere.
var NOTES = (function () {
  var REL = { client: 'Client', team: 'Team member', manager: 'Manager', volunteer: 'Volunteering' };
  var BADGE = { client: '#E8825F', team: '#3F78B5', manager: '#8E2F3C', volunteer: '#3E8A57' };
  var INK = { client: '#A8481F', team: '#2F5F8A', manager: '#9A3545', volunteer: '#336B3F' };
  var LAST = { client: 'Would work with me again', team: 'Would work with me again', manager: 'Would recommend me', volunteer: 'Made a difference' };
  var CACHE_KEY = 'fb-notes-v1', CACHE_MS = 5 * 60 * 1000;

  var QUOTE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';
  var CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>';
  var LIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11H3zM9.5 9.75h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4z"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function liHref(li) {
    var v = String(li || '').trim();
    if (!/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s\/]+\/?$/i.test(v)) return '';
    return /^https?:\/\//i.test(v) ? v : 'https://' + v;
  }
  function wordsLine(words) {
    return words.map(function (w, j) { return j ? String(w).toLowerCase() : w; }).join(', ').toLowerCase();
  }

  // The inside of one paper note. `live` makes the LinkedIn name a real link.
  function noteHTML(n, live) {
    var rel = REL[n.rel] ? n.rel : 'client';
    var head = REL[rel] + (n.project ? ' · ' + n.project : '');
    var h = '';
    h += '<span class="pn-badge" aria-hidden="true" style="background:' + BADGE[rel] + '">' + QUOTE + '</span>';
    h += '<span class="pn-rel" style="color:' + INK[rel] + '">' + esc(head) + '</span>';
    if (n.note) h += '<p class="pn-quote">“' + esc(n.note) + '”</p>';
    if (n.words && n.words.length) h += '<p class="pn-words">in a few words: ' + esc(wordsLine(n.words)) + '</p>';
    if (n.agreed && n.agreed.length) {
      h += '<div class="pn-agreed"><span>They agreed I bring</span><ul>' +
        n.agreed.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>';
    }
    if (n.last) h += '<span class="pn-last"><span style="color:' + INK[rel] + '">' + CHECK + '</span>' + esc(LAST[rel]) + '</span>';
    var name = n.name ? esc(n.name) : 'Name hidden';
    var href = live ? liHref(n.linkedin) : '';
    h += '<div class="pn-foot"><div class="pn-who"><b>' + name + '</b>' + (n.role ? '<span>' + esc(n.role) + '</span>' : '') + '</div>';
    if (n.name && n.linkedin) {
      h += href
        ? '<a class="pn-li" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + name + ' on LinkedIn (opens in a new tab)">' + LIN + ' LinkedIn</a>'
        : '<span class="pn-li">' + LIN + ' LinkedIn</span>';
    }
    h += '</div>';
    return h;
  }

  function relLabel(rel) { return REL[rel] || ''; }

  // Approved notes from the sheet. Cached for a few minutes per visit.
  function load() {
    if (typeof FEEDBACK_URL === 'undefined' || !FEEDBACK_URL) return Promise.resolve([]);
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return Promise.resolve(c.notes);
    } catch (e) { /* private mode: no cache */ }
    return fetch(FEEDBACK_URL, { method: 'GET' })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (d) {
        var notes = (d && d.ok && Array.isArray(d.notes)) ? d.notes : [];
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), notes: notes })); } catch (e) { /* ignore */ }
        return notes;
      });
  }

  return { noteHTML: noteHTML, load: load, esc: esc, relLabel: relLabel, BADGE: BADGE, INK: INK };
})();
