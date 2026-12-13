/* Sends the site's forms to the form handler (src/worker.js → /api/form),
   which saves them in Cloudflare and emails Lucas a copy.
   A form with data-download="/path/file.pdf" shows that download link after a successful send.
   Spam check: Cloudflare Turnstile, invisible, site key in config.js. */
(function () {
  var cfg = window.TABLEMCW || {};
  var ENDPOINT = cfg.FORM_ENDPOINT || '/api/form';
  var forms = document.querySelectorAll('form[data-form]');
  if (!forms.length) return;

  // Turnstile: one invisible check per form. Loaded only on pages that have a form.
  var widgets = new Map();
  if (cfg.TURNSTILE_SITE_KEY) {
    window.tablemcwTurnstile = function () {
      forms.forEach(function (form) {
        var box = document.createElement('div');
        box.className = 'ts-box';
        form.appendChild(box);
        try { widgets.set(form, window.turnstile.render(box, { sitekey: cfg.TURNSTILE_SITE_KEY, action: form.getAttribute('data-form') })); } catch (e) {}
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=tablemcwTurnstile';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  }

  function token(form) {
    var id = widgets.get(form);
    if (id === undefined || !window.turnstile) return Promise.resolve('');
    return new Promise(function (resolve) {
      var tries = 0;
      (function check() {
        var t = window.turnstile.getResponse(id);
        if (t || tries++ > 40) return resolve(t || '');
        setTimeout(check, 150);
      })();
    });
  }

  function status(form, msg, ok) {
    var s = form.querySelector('.form-status');
    if (!s) return;
    s.textContent = msg;
    s.className = s.className.replace(/\s*is-(ok|err)/g, '') + (ok ? ' is-ok' : ' is-err');
  }

  function showDownload(form) {
    var href = form.getAttribute('data-download');
    var s = form.querySelector('.form-status');
    if (!href || !s) return;
    var a = document.createElement('a');
    a.href = href;
    a.setAttribute('download', '');
    a.className = 'btn btn-ink form-download';
    a.textContent = form.getAttribute('data-download-label') || 'Download';
    s.appendChild(a);
  }

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    if (!form.reportValidity()) return;
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    status(form, 'Sending…', true);

    token(form).then(function (t) {
      var data = new FormData(form);
      data.set('form', form.getAttribute('data-form'));
      if (t) data.set('cf-turnstile-response', t);
      return fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (out) {
        if (!r.ok || !out.ok) throw new Error(out.error || r.status);
      });
    }).then(function () {
      form.reset();
      status(form, form.getAttribute('data-thanks') || 'Thanks! I’ll be in touch soon.', true);
      showDownload(form);
    }).catch(function (err) {
      var msg = String(err && err.message || '');
      status(form, /email address/.test(msg) ? 'Please check your email address.' :
        'That didn’t go through. Please try again, or email ' + (cfg.CONTACT_EMAIL || 'me') + '.', false);
    }).then(function () {
      if (btn) btn.disabled = false;
      var id = widgets.get(form);
      if (id !== undefined && window.turnstile) try { window.turnstile.reset(id); } catch (e) {}
    });
  });
})();
