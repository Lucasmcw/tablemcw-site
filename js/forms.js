/* Sends the site's forms. With FORM_ENDPOINT set in config.js, answers go
   to your form service. Without it, the visitor's email app opens instead. */
(function () {
  var cfg = window.TABLEMCW || {};

  function status(form, msg, ok) {
    var s = form.querySelector('.form-status');
    if (!s) return;
    s.textContent = msg;
    s.className = 'form-status ' + (ok ? 'is-ok' : 'is-err');
  }

  function summary(form) {
    var lines = [];
    new FormData(form).forEach(function (v, k) {
      if (k.charAt(0) === '_' || !String(v).trim()) return;
      lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v);
    });
    return lines.join('\n');
  }

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    if (!form.reportValidity()) return;
    var hp = form.querySelector('[name="_gotcha"]');
    if (hp && hp.value) return;
    var subject = form.getAttribute('data-subject') || 'Message from tablemcw.com';

    if (!cfg.FORM_ENDPOINT) {
      var href = 'mailto:' + (cfg.CONTACT_EMAIL || '') +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(summary(form));
      window.location.href = href;
      status(form, 'Your email app should open with the message ready to send.', true);
      return;
    }

    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    var data = new FormData(form);
    data.append('_subject', subject);
    data.append('form', form.getAttribute('data-form'));
    fetch(cfg.FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        status(form, form.getAttribute('data-thanks') || 'Thanks! I’ll be in touch soon.', true);
      })
      .catch(function () {
        status(form, 'That didn’t go through. Please email ' + (cfg.CONTACT_EMAIL || 'me') + ' instead.', false);
      })
      .then(function () { if (btn) btn.disabled = false; });
  });
})();
