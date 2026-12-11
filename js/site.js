// Shared settings for every page.
// Put your email here and every "Get in touch" button will open an email to you.
var CONTACT_EMAIL = ''; // e.g. 'name@example.com'

(function () {
  if (!CONTACT_EMAIL) return;
  document.querySelectorAll('[data-contact]').forEach(function (a) {
    a.href = 'mailto:' + CONTACT_EMAIL;
  });
})();
