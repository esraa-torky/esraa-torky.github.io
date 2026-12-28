// Feedback cards: one card at a time, swipe right to agree, left for not quite.
// At the end the note is sent to the Google Sheet (see feedback/SETUP.md).
(function () {
  var DECK = {
    client: [['chat', 'I understood your business needs.'], ['check', 'I delivered what I promised.'], ['gear', 'I found practical solutions.'], ['bulb', 'I communicated clearly and professionally.'], ['clock', 'I supported your team after go-live.'], ['heart', 'You would work with me again.']],
    team: [['star', 'I delivered high-quality work.'], ['bulb', 'I explained things clearly.'], ['branch', 'My code reviews were constructive.'], ['people', 'I shared my knowledge with the team.'], ['gear', 'I built tools that made our work easier.'], ['heart', 'You would work with me again.']],
    manager: [['flag', 'I took ownership of my projects.'], ['star', 'I delivered high-quality work.'], ['people', 'Clients valued working with me.'], ['grow', 'I learned quickly.'], ['chat', 'I communicated openly and clearly.'], ['check', 'You would recommend me to other employers.']],
    volunteer: [['heart', 'I was patient and supportive.'], ['bulb', 'I explained things clearly.'], ['check', 'I was well organised.'], ['star', 'I made our sessions engaging.'], ['people', 'I treated everyone with respect.'], ['flag', 'My contribution made a difference.']]
  };
  // What an "agree" adds to the note. Keep in step with feedback/apps-script.gs.
  var SHORT = {
    client: ['Business understanding', 'Reliable delivery', 'Practical solutions', 'Clear communication', 'Support after go-live', 'Would work with me again'],
    team: ['High-quality work', 'Clear explanations', 'Constructive code reviews', 'Shared knowledge', 'Useful tools', 'Would work with me again'],
    manager: ['Ownership', 'High-quality work', 'Strong client relationships', 'Fast learning', 'Open communication', 'Would recommend me'],
    volunteer: ['Patience and support', 'Clear explanations', 'Good organisation', 'Engaging sessions', 'Respect for everyone', 'Made a difference']
  };
  var NOTEQ = {
    client: 'How did my work benefit your business?',
    team: 'How would you describe me as a colleague?',
    manager: 'Which project or achievement of mine stood out to you most?',
    volunteer: 'How did my contribution help the team or the people we served?'
  };
  var WHO = [['client', 'A client', 'I worked on your Odoo project'], ['team', 'A teammate', 'We built things together'], ['manager', 'My manager', 'You led a team I was on'], ['volunteer', 'A volunteer', 'We volunteered together']];
  var TRAITS = ['Patient', 'Curious', 'Organised', 'Calm', 'Detail-minded', 'Friendly', 'Honest', 'Reliable', 'Quick learner'];
  var SHOWS = [['named', 'Yes, with my name'], ['anon', 'Yes, without my name'], ['private', 'No, just for you']];
  var LI = /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s\/]+\/?$/i;
  var LI_ERR = 'Use a profile link like linkedin.com/in/your-name, or leave this empty.';
  var NEED = 110, FAR = 560, STEPS = 12;

  var P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    chat: '<path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-6 3-12 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    grow: '<path d="M4 18l6-6 4 4 6-8M14 8h6v6"/>'
  };
  var ARROW = '<svg class="arrow" viewBox="0 0 24 24" ' + P.replace('2"', '2.2"') + ' aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function icon(k) { return '<svg width="26" height="26" viewBox="0 0 24 24" ' + P + ' aria-hidden="true">' + ICONS[k] + '</svg>'; }

  var esc = NOTES.esc;
  function phone() { return window.matchMedia && window.matchMedia('(max-width: 600px)').matches; }
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var root = document.getElementById('fb');
  if (!root) return;
  var stage = root.querySelector('.fb-stage');
  var card = root.querySelector('.fb-card.top');
  var backs = root.querySelectorAll('.fb-card.back');
  var dots = root.querySelector('.fb-dots');
  var acts = root.querySelector('.fb-acts');
  var hints = root.querySelectorAll('.fb-hint, .fb-phone-hint');
  var endHead = root.querySelector('.fb-endhead');
  var endActs = root.querySelector('.fb-endacts');
  var psst = root.querySelector('.fb-psst');
  var live = root.querySelector('[role="status"]');

  var s, busy = false, touched = false;
  function blank() {
    return { i: 0, rel: '', answers: [], picks: [], own: '', note: '', name: '', role: '', project: '', li: '', liErr: '', show: '', website: '', status: '' };
  }
  // Answers are kept on this device until the note is sent, so a refresh loses nothing.
  var DRAFT = 'fb-draft-v1', DRAFT_DAYS = 14;
  function save() {
    if (!s.rel || kind(s.i) === 'end') return;
    try {
      localStorage.setItem(DRAFT, JSON.stringify({ t: Date.now(), i: s.i, rel: s.rel, answers: s.answers, picks: s.picks, own: s.own, note: s.note, name: s.name, role: s.role, project: s.project, li: s.li }));
    } catch (e) { /* storage off: nothing to keep */ }
  }
  function forget() { try { localStorage.removeItem(DRAFT); } catch (e) { /* ignore */ } }
  function restore() {
    var d;
    try { d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { d = null; }
    var b = blank();
    if (!d || !DECK[d.rel] || Date.now() - d.t > DRAFT_DAYS * 864e5) { forget(); return b; }
    Object.keys(b).forEach(function (k) { if (k in d && typeof d[k] === typeof b[k]) b[k] = d[k]; });
    b.i = Math.max(1, Math.min(10, d.i | 0));
    b.answers = b.answers.slice(0, 6); b.picks = b.picks.filter(function (t) { return TRAITS.indexOf(t) >= 0; }).slice(0, 3);
    return b;
  }
  s = blank();

  function kind(i) {
    if (i === 0) return 'who';
    if (i <= 6) return 'stmt';
    return ['traits', 'note', 'about', 'show', 'end'][i - 7];
  }
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  function mine() {
    var agreed = [];
    for (var j = 0; j < 5; j++) if (s.answers[j] === 'yes') agreed.push(SHORT[s.rel][j]);
    var named = s.show === 'named';
    return {
      rel: s.rel, project: s.project.trim(), note: s.note.trim(),
      words: s.picks.concat(s.own.trim() ? [s.own.trim()] : []),
      agreed: agreed, last: s.answers[5] === 'yes',
      name: named ? s.name.trim() : '', role: named ? s.role.trim() : '', linkedin: named ? s.li.trim() : ''
    };
  }

  // ---------- Card contents ----------
  function body() {
    var k = kind(s.i);
    if (k === 'who') {
      return '<p class="kick">Card 1</p><h2 id="fb-say" class="fb-q" tabindex="-1">Hi, I’m Esraa! How do we know each other?</h2>' +
        '<div class="fb-opts">' + WHO.map(function (w) {
          return '<button type="button" class="fb-opt" data-who="' + w[0] + '"><span><b>' + w[1] + '</b><span>' + w[2] + '</span></span>' + ARROW + '</button>';
        }).join('') + '</div>';
    }
    if (k === 'stmt') {
      var j = s.i - 1, c = DECK[s.rel][j];
      return '<span class="fb-stamp yes" aria-hidden="true">agree</span><span class="fb-stamp no" aria-hidden="true">not quite</span>' +
        '<span class="fb-ico" aria-hidden="true" style="background:' + NOTES.BADGE[s.rel] + '">' + icon(c[0]) + '</span>' +
        '<p class="kick">' + NOTES.relLabel(s.rel) + ' · card ' + (j + 1) + ' of 6</p>' +
        '<button type="button" class="fb-back" data-act="back"><svg width="16" height="16" viewBox="0 0 24 24" ' + P + ' aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back</button>' +
        '<p class="fb-ask">Do you agree?</p><h2 id="fb-say" class="fb-say" tabindex="-1">' + c[1] + '</h2>' +
        (s.answers[j] ? '<p class="fb-was">Your answer: <b>' + { yes: 'agree', no: 'not quite', skip: 'skipped' }[s.answers[j]] + '</b>. Swipe again to change it.</p>' : '') +
        '<p class="fb-hand fb-honest">be honest, I can take it</p>';
    }
    if (k === 'traits') {
      var full = s.picks.length >= 3;
      return '<p class="kick">A few words</p><h2 id="fb-say" class="fb-q" tabindex="-1">Which words describe me?</h2>' +
        '<p id="fb-tr-hint" class="fb-hint-line">' + (full ? 'That’s three. Tap a picked word to remove it.' : 'Pick up to three.' + (s.picks.length ? ' ' + s.picks.length + ' picked.' : '')) + '</p>' +
        '<div class="fb-traits" role="group" aria-label="Words that describe Esraa" aria-describedby="fb-tr-hint">' + TRAITS.map(function (t) {
          var on = s.picks.indexOf(t) >= 0;
          return '<button type="button" class="fb-trait" data-trait="' + t + '" aria-pressed="' + on + '" aria-disabled="' + (!on && full) + '">' + t + '</button>';
        }).join('') + '</div>' +
        '<label class="fb-lbl" for="fb-own">Your own word <span>(optional)</span></label><input id="fb-own" class="fb-fld" type="text" maxlength="30" value="' + esc(s.own) + '">' +
        nav((s.picks.length || s.own.trim()) ? 'Next' : 'Skip', 'next');
    }
    if (k === 'note') {
      return '<p class="kick">Almost done</p><h2 id="fb-say" class="fb-q" tabindex="-1">' + NOTEQ[s.rel] + '</h2>' +
        '<label class="fb-lbl" for="fb-note">Your note <span>(optional)</span></label><textarea id="fb-note" class="fb-fld" rows="5" maxlength="500">' + esc(s.note) + '</textarea>' +
        nav(s.note.trim() ? 'Next' : 'Skip', 'next');
    }
    if (k === 'about') {
      return '<p class="kick">Almost done</p><h2 id="fb-say" class="fb-q" tabindex="-1">Who is this feedback from?</h2>' +
        '<div class="fb-fields"><div class="fb-two">' +
        field('fb-name', 'Name', s.name, 'type="text" autocomplete="name" maxlength="80"') +
        field('fb-role', 'Role', s.role, 'type="text" autocomplete="organization-title" maxlength="80"') + '</div>' +
        field('fb-project', 'Project or organisation', s.project, 'type="text" maxlength="60"') +
        '<div><label class="fb-lbl" for="fb-li">LinkedIn profile <span>(optional)</span></label><input id="fb-li" class="fb-fld" type="url" inputmode="url" autocomplete="url" placeholder="linkedin.com/in/your-name" aria-describedby="fb-li-err" aria-invalid="' + !!s.liErr + '" value="' + esc(s.li) + '">' +
        '<p id="fb-li-err" class="fb-err">' + esc(s.liErr) + '</p></div>' +
        '<div class="fb-trap" aria-hidden="true"><label for="fb-website">Website</label><input id="fb-website" type="text" tabindex="-1" autocomplete="off" value="' + esc(s.website) + '"></div>' +
        '</div>' + nav('Next', 'about');
    }
    if (k === 'show') {
      if (s.status === 'sending') {
        return '<p class="kick">Sending</p><h2 id="fb-say" class="fb-q" tabindex="-1">Sending your note…</h2><p class="fb-sub">This takes a few seconds.</p><span class="fb-bar" aria-hidden="true"><i></i></span>';
      }
      if (s.status === 'error' || s.status === 'off') {
        var off = s.status === 'off';
        return '<p class="kick">Not sent yet</p><h2 id="fb-say" class="fb-q" tabindex="-1">' + (off ? 'The feedback cards aren’t switched on yet.' : 'Your note didn’t send.') + '</h2>' +
          '<p class="fb-sub">' + (off ? 'Sorry about that. You can still email me your note, and your answers stay here.' : 'It might be the connection. Your answers are still here, so you can try again.') + '</p>' +
          '<div class="fb-nav"><button type="button" class="fb-skip" data-act="back">Back</button>' +
          (off ? '<a class="fb-go" href="#" data-contact>Email me instead ' + ARROW + '</a>' : '<button type="button" class="fb-go" data-act="retry">Try again ' + ARROW + '</button>') + '</div>';
      }
      return '<p class="kick">Last card</p><h2 id="fb-say" class="fb-q" tabindex="-1">May I publish your feedback on my website?</h2>' +
        '<div class="fb-opts">' + SHOWS.map(function (o) {
          return '<button type="button" class="fb-opt" data-show="' + o[0] + '"><b>' + o[1] + '</b>' + ARROW + '</button>';
        }).join('') + '</div><button type="button" class="fb-skip fb-back-only" data-act="back">Back</button>';
    }
    // end
    if (s.show === 'private') {
      return '<span class="pn-badge" aria-hidden="true" style="background:' + NOTES.BADGE[s.rel] + '">' + icon('chat') + '</span>' +
        '<span class="pn-rel" style="color:' + NOTES.INK[s.rel] + '">Just for me</span>' +
        '<p class="fb-private">Your note stays between us.</p><p class="fb-sub">It won’t appear on my site. I’ll still read every word.</p>' +
        '<p class="fb-private-end">That means a lot, really.</p>';
    }
    return NOTES.noteHTML(mine(), false);
  }
  function field(id, label, val, attrs) {
    return '<div><label class="fb-lbl" for="' + id + '">' + label + ' <span>(optional)</span></label><input id="' + id + '" class="fb-fld" ' + attrs + ' value="' + esc(val) + '"></div>';
  }
  function nav(label, act) {
    return '<div class="fb-nav"><button type="button" class="fb-skip" data-act="back">Back</button><button type="button" class="fb-go" data-act="' + act + '">' + label + ' ' + ARROW + '</button></div>';
  }

  // ---------- Render ----------
  function render(focus) {
    var k = kind(s.i);
    card.className = 'fb-card top' + (k === 'stmt' ? ' grab' : '') + (k === 'end' ? ' end' : '');
    card.style.transition = 'none'; card.style.transform = ''; card.style.opacity = '';
    card.innerHTML = (k === 'end' ? '' : '<span class="tape" aria-hidden="true"></span>') + body();
    void card.offsetWidth; card.style.transition = '';
    stage.classList.toggle('is-end', k === 'end');
    var left = s.rel ? STEPS - 1 - s.i : 2;
    backs.forEach(function (b, n) { b.hidden = n >= Math.min(2, left); b.style.transform = ''; });
    dots.hidden = k === 'end';
    dots.innerHTML = '';
    for (var j = 0; j < STEPS; j++) {
      var d = document.createElement('i');
      d.className = j < s.i ? 'done' : (j === s.i ? 'now' : '');
      dots.appendChild(d);
    }
    acts.hidden = k !== 'stmt';
    hints.forEach(function (h) { h.hidden = k !== 'stmt'; });
    // Phones: once someone starts, the intro steps aside so the card fills the screen.
    document.body.classList.toggle('fb-going', s.i > 0);
    endHead.hidden = endActs.hidden = k !== 'end';
    if (k === 'end') {
      var first = s.show === 'named' ? (s.name.trim().split(/\s+/)[0] || '') : '';
      endHead.querySelector('h2').textContent = 'Thank you' + (first ? ', ' + first : '') + '!';
      endHead.querySelector('p').textContent = s.show === 'private' ? 'your note is just for me' : 'here’s how your note will look on my site';
      var cta = endActs.querySelector('.fb-cta');
      cta.href = s.show === 'private' ? 'work.html' : 'work.html#feedback';
      cta.firstChild.textContent = s.show === 'private' ? 'See my work ' : 'See where it goes ';
    }
    psst.textContent = k === 'end' ? 'thank you, that made my day!' : 'psst, it’s anonymous if you want';
    wire();
    if (typeof CONTACT_EMAIL !== 'undefined' && CONTACT_EMAIL) {
      root.querySelectorAll('[data-contact]').forEach(function (a) { a.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Feedback for Esraa'); });
    }
    save();
    if (focus && touched) {
      var f = k === 'end' ? endHead.querySelector('h2') : document.getElementById('fb-say');
      if (f) f.focus({ preventScroll: phone() });
      if (phone()) root.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    }
  }

  function wire() {
    card.querySelectorAll('[data-who]').forEach(function (b) {
      b.onclick = function () {
        var w = b.getAttribute('data-who');
        leave(1, function () { if (w !== s.rel) { var keep = s.website; s = blank(); s.website = keep; s.rel = w; } s.i = 1; say(b.querySelector('b').textContent + '. Card 2 of ' + STEPS + '.'); });
      };
    });
    card.querySelectorAll('[data-trait]').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-trait'), at = s.picks.indexOf(t);
        if (at >= 0) { s.picks.splice(at, 1); say(t + ' removed.'); }
        else if (s.picks.length < 3) { s.picks.push(t); say(t + ' picked.'); }
        else return;
        render(false);
        var again = card.querySelector('[data-trait="' + t + '"]'); if (again) again.focus();
      };
    });
    card.querySelectorAll('[data-show]').forEach(function (b) {
      b.onclick = function () { s.show = b.getAttribute('data-show'); send(); };
    });
    card.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function (e) {
        var a = b.getAttribute('data-act');
        if (a === 'back') { s.status = ''; go(-1); }
        if (a === 'next') leave(1, function () { s.i++; });
        if (a === 'about') {
          if (s.li.trim() && !LI.test(s.li.trim())) { s.liErr = LI_ERR; render(false); var f = document.getElementById('fb-li'); if (f) f.focus(); return; }
          leave(1, function () { s.i++; });
        }
        if (a === 'retry') send();
        e.preventDefault();
      };
    });
    bind('fb-own', 'own', function () { setNavLabel((s.picks.length || s.own.trim()) ? 'Next' : 'Skip'); });
    bind('fb-note', 'note', function () { setNavLabel(s.note.trim() ? 'Next' : 'Skip'); });
    bind('fb-name', 'name'); bind('fb-role', 'role'); bind('fb-project', 'project'); bind('fb-website', 'website');
    var li = document.getElementById('fb-li');
    if (li) {
      li.oninput = function () { s.li = li.value; save(); if (s.liErr) { s.liErr = ''; li.setAttribute('aria-invalid', 'false'); document.getElementById('fb-li-err').textContent = ''; } };
      li.onblur = function () { if (s.li.trim() && !LI.test(s.li.trim())) { s.liErr = LI_ERR; li.setAttribute('aria-invalid', 'true'); document.getElementById('fb-li-err').textContent = LI_ERR; } };
    }
  }
  function bind(id, key, after) {
    var el = document.getElementById(id);
    if (el) el.oninput = function () { s[key] = el.value; if (after) after(); save(); };
  }
  function setNavLabel(t) {
    var g = card.querySelector('.fb-go'); if (g) g.firstChild.textContent = t + ' ';
  }

  // ---------- Moving between cards ----------
  function go(d) { touched = true; s.i = Math.max(0, Math.min(STEPS - 1, s.i + d)); render(true); }
  function leave(dir, then, down) {
    if (busy) return;
    touched = true;
    if (calm) { then(); render(true); return; }
    busy = true;
    card.style.transition = 'transform .3s ease-in, opacity .3s ease-in';
    card.style.transform = down ? 'translateY(' + FAR + 'px)' : 'translate(' + dir * FAR + 'px, 20px) rotate(' + dir * 18 + 'deg)';
    card.style.opacity = '0';
    setTimeout(function () { busy = false; then(); render(true); }, 300);
  }
  function answer(v) {
    if (kind(s.i) !== 'stmt' || busy) return;
    var j = s.i - 1;
    leave(v === 'no' ? -1 : 1, function () {
      s.answers[j] = v; s.i++;
      say((v === 'yes' ? 'Agree' : v === 'no' ? 'Not quite' : 'Skipped') + '. Card ' + (s.i + 1) + ' of ' + STEPS + '.');
    }, v === 'skip');
  }

  // ---------- Saving ----------
  function send() {
    if (typeof FEEDBACK_URL === 'undefined' || !FEEDBACK_URL) { s.status = 'off'; render(true); return; }
    s.status = 'sending'; render(true);
    var payload = {
      rel: s.rel, answers: s.answers.slice(0, 6), words: s.picks.slice(0, 3), own: s.own.trim(),
      note: s.note.trim(), name: s.name.trim(), role: s.role.trim(), project: s.project.trim(),
      linkedin: s.li.trim(), show: s.show, website: s.website
    };
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    fetch(FEEDBACK_URL, {
      method: 'POST', body: JSON.stringify(payload),
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (d) {
      clearTimeout(timer);
      if (!d || !d.ok) throw new Error('not ok');
      s.status = ''; s.i = STEPS - 1; forget(); say('Sent. Thank you!'); render(true);
    }).catch(function () {
      clearTimeout(timer); s.status = 'error'; say('Your note didn’t send.'); render(true);
    });
  }

  // ---------- Swiping ----------
  card.addEventListener('pointerdown', function (e) {
    if (kind(s.i) !== 'stmt' || busy || (e.button !== undefined && e.button !== 0)) return;
    if (e.target.closest('button, a, input, textarea')) return;
    var x0 = e.clientX, y0 = e.clientY, dx = 0, dy = 0;
    var yes = card.querySelector('.fb-stamp.yes'), no = card.querySelector('.fb-stamp.no');
    var need = phone() ? 80 : NEED;
    var btnYes = root.querySelector('[data-say="yes"]'), btnNo = root.querySelector('[data-say="no"]');
    card.setPointerCapture && card.setPointerCapture(e.pointerId);
    card.style.transition = 'none';
    function move(ev) {
      dx = ev.clientX - x0; dy = ev.clientY - y0;
      var pull = Math.min(1, Math.abs(dx) / need);
      card.style.transform = 'translate(' + dx + 'px, ' + dy * 0.25 + 'px) rotate(' + (dx / 22 - 1) + 'deg)';
      yes.style.opacity = dx > 0 ? pull : 0; no.style.opacity = dx < 0 ? pull : 0;
      // Show which answer this swipe will give: the card edge and the matching button light up.
      var lean = Math.abs(dx) < 24 ? '' : dx > 0 ? 'yes' : 'no';
      card.classList.toggle('lean-yes', lean === 'yes'); card.classList.toggle('lean-no', lean === 'no');
      btnYes.classList.toggle('is-hot', lean === 'yes'); btnNo.classList.toggle('is-hot', lean === 'no');
      backs.forEach(function (b, n) { b.style.transform = 'translate(0,0) rotate(' + ((n ? 4.5 : -3.5) * (1 - pull * 0.5)) + 'deg)'; });
    }
    function up() {
      card.removeEventListener('pointermove', move); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up);
      btnYes.classList.remove('is-hot'); btnNo.classList.remove('is-hot');
      if (Math.abs(dx) > need) { answer(dx > 0 ? 'yes' : 'no'); return; }
      card.classList.remove('lean-yes', 'lean-no');
      card.style.transition = calm ? 'none' : 'transform .3s cubic-bezier(.2,.8,.2,1)';
      card.style.transform = ''; yes.style.opacity = 0; no.style.opacity = 0;
      backs.forEach(function (b) { b.style.transform = ''; });
    }
    card.addEventListener('pointermove', move); card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
  });

  document.addEventListener('keydown', function (e) {
    if (kind(s.i) !== 'stmt' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); answer('yes'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); answer('no'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); answer('skip'); }
  });
  root.querySelector('[data-say="no"]').onclick = function () { answer('no'); };
  root.querySelector('[data-say="skip"]').onclick = function () { answer('skip'); };
  root.querySelector('[data-say="yes"]').onclick = function () { answer('yes'); };
  root.querySelector('[data-act="restart"]').onclick = function () { forget(); s = blank(); touched = true; render(true); };

  s = restore();
  if (s.rel) say('Welcome back. Your answers are still here.');
  render(false);
})();
