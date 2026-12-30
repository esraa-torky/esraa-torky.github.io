// Counts one visit per browser visit: the page and the time zone only.
// The sheet turns the time zone into a country. Nothing else is sent.
// Open the site once with ?me (esraa-torky.github.io/?me) to stop counting
// your own visits in that browser.
(function () {
  var url = window.FEEDBACK_URL;
  if (!url || !/github\.io$/.test(location.hostname) || navigator.webdriver) return;
  var first;
  try {
    if (/[?&]me(=|&|$)/.test(location.search)) localStorage.setItem('visit-me', '1');
    if (localStorage.getItem('visit-me') || sessionStorage.getItem('visit-sent')) return;
    sessionStorage.setItem('visit-sent', '1');
    first = !localStorage.getItem('visit-seen');
    localStorage.setItem('visit-seen', '1');
  } catch (e) { return; }
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var body = JSON.stringify({ type: 'visit', tz: tz, page: location.pathname.split('/').pop() || 'index.html', first: first });
  var sent = false;
  try { sent = navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' })); } catch (e) {}
  if (!sent && window.fetch) {
    fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: body }).catch(function () {});
  }
})();
