/**
 * Feedback cards — the small backend for esraa-torky.github.io
 *
 * Paste this whole file into a Google Sheet's Apps Script editor
 * (Extensions > Apps Script) and deploy it as a web app.
 * Step-by-step setup is in feedback/SETUP.md.
 *
 * What it does
 *  - POST: saves one note as a new row in the "Notes" tab.
 *  - GET:  returns only the notes you approved (ticked in the "Approved"
 *          column) and that the person allowed you to show.
 *          Notes marked "just for you" are never returned.
 */

var SHEET_NAME = 'Notes';
var HEADERS = ['Received', 'Approved', 'Show', 'Relationship', 'Project', 'Note',
  'Words', 'Own word', 'Agreed with', 'Last statement', 'Answers', 'Name', 'Role', 'LinkedIn'];

// Must match the cards in js/feedback.js. The server rebuilds "Agreed with"
// from the answers, so nobody can post words that aren't on the cards.
var SHORT = {
  client: ['Business understanding', 'Reliable delivery', 'Practical solutions', 'Clear communication', 'Support after go-live', 'Would work with me again'],
  team: ['High-quality work', 'Clear explanations', 'Constructive code reviews', 'Shared knowledge', 'Useful tools', 'Would work with me again'],
  manager: ['Ownership', 'High-quality work', 'Strong client relationships', 'Fast learning', 'Open communication', 'Would recommend me'],
  volunteer: ['Patience and support', 'Clear explanations', 'Good organisation', 'Engaging sessions', 'Respect for everyone', 'Made a difference']
};
var TRAITS = ['Patient', 'Curious', 'Organised', 'Calm', 'Detail-minded', 'Friendly', 'Honest', 'Reliable', 'Quick learner'];
var SHOWS = ['named', 'anon', 'private'];
var LINKEDIN = /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s\/]+\/?$/i;
var MAX_PER_10_MIN = 30;   // a simple brake against floods
var LIST_CACHE_SECONDS = 300;

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Bots fill every field; people never see this one.
    if (data.website) return json_({ ok: true });

    var rel = String(data.rel || '');
    if (!SHORT[rel]) return json_({ ok: false, error: 'bad_rel' });
    var show = SHOWS.indexOf(data.show) >= 0 ? data.show : 'private';

    var answers = (Array.isArray(data.answers) ? data.answers : []).slice(0, 6).map(function (a) {
      return a === 'yes' || a === 'no' ? a : 'skip';
    });
    while (answers.length < 6) answers.push('skip');
    var agreed = [];
    for (var i = 0; i < 5; i++) if (answers[i] === 'yes') agreed.push(SHORT[rel][i]);
    var last = answers[5] === 'yes';

    var words = (Array.isArray(data.words) ? data.words : []).filter(function (w) {
      return TRAITS.indexOf(w) >= 0;
    }).slice(0, 3);
    var li = clean_(data.linkedin, 200);
    if (li && !LINKEDIN.test(li)) li = '';

    var cache = CacheService.getScriptCache();
    var count = Number(cache.get('posts') || 0);
    if (count >= MAX_PER_10_MIN) return json_({ ok: false, error: 'busy' });
    cache.put('posts', String(count + 1), 600);

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = sheet_();
      sheet.appendRow([
        new Date(), false, show, rel,
        safe_(clean_(data.project, 60)), safe_(clean_(data.note, 500)),
        words.join(', '), safe_(clean_(data.own, 30)), agreed.join(', '), last ? 'Yes' : 'No',
        answers.join(','), safe_(clean_(data.name, 80)), safe_(clean_(data.role, 80)), safe_(li)
      ]);
      sheet.getRange(sheet.getLastRow(), 2).insertCheckboxes();
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

function doGet() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('list');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);

  var rows = sheet_().getDataRange().getValues().slice(1);
  var notes = [];
  rows.forEach(function (r) {
    var approved = r[1] === true, show = r[2], rel = r[3];
    if (!approved || show === 'private' || !SHORT[rel]) return;
    var named = show === 'named';
    var own = plain_(r[7]);
    notes.push({
      date: r[0] instanceof Date ? r[0].toISOString().slice(0, 10) : '',
      rel: rel,
      project: plain_(r[4]),
      note: plain_(r[5]),
      words: splitList_(r[6]).concat(own ? [own] : []),
      agreed: splitList_(r[8]),
      last: r[9] === 'Yes',
      name: named ? plain_(r[11]) : '',
      role: named ? plain_(r[12]) : '',
      linkedin: named ? plain_(r[13]) : ''
    });
  });
  notes.reverse(); // newest first
  var out = JSON.stringify({ ok: true, notes: notes });
  cache.put('list', out, LIST_CACHE_SECONDS);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

// Ticking a box clears the cached list, so approved notes show up right away.
function onEdit() {
  CacheService.getScriptCache().remove('list');
}

function sheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, max);
}
// Text that starts with = + - @ would run as a formula in the sheet.
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function plain_(v) {
  return String(v == null ? '' : v).replace(/^'/, '');
}
function splitList_(v) {
  return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
