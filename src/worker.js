/* TableMCW form handler.
   Every form on the site posts to /api/form. This file:
     1. checks the visitor is human (Cloudflare Turnstile),
     2. saves the answers in the "tablemcw-forms" D1 database (table: submissions),
     3. emails Lucas a copy, once email sending is set up (see README → Forms).
   Everything else on the site is served straight from /public and never runs this code.
   Plain JavaScript, no packages, no build step. */

// The forms the site has. A post naming any other form is refused.
const FORMS = {
  publisher: 'Publisher demo request (home page)',
  'game-request': 'Publisher request (game page)',
  signup: 'Stay up to date sign-up',
  academy: 'Prototype Academy help request',
  toolkit: 'Prototype Academy Toolkit download',
  contact: 'Contact page message'
};

const MAX_BODY = 20000;   // bytes; real submissions are far smaller
const MAX_FIELD = 2000;   // characters kept per answer
const MAX_FIELDS = 20;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/form') return handleForm(request, env, ctx);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'Not found' }, 404);
    return env.ASSETS.fetch(request);
  }
};

async function handleForm(request, env, ctx) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Use POST' }, 405);
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return json({ ok: false, error: 'Too large' }, 413);

  let data;
  try { data = await request.formData(); } catch (e) { return json({ ok: false, error: 'Bad form' }, 400); }

  // Bots fill in the hidden "_gotcha" box. Pretend it worked and keep nothing.
  if (String(data.get('_gotcha') || '').trim()) return json({ ok: true });

  const form = String(data.get('form') || '');
  if (!FORMS[form]) return json({ ok: false, error: 'Unknown form' }, 400);

  // A failed check is still saved (marked "failed") so a real person is never turned away.
  // Filter with: SELECT * FROM submissions WHERE spam_check = 'passed';
  let spamCheck = 'off';
  if (env.TURNSTILE_SECRET) {
    spamCheck = await checkTurnstile(String(data.get('cf-turnstile-response') || ''), env.TURNSTILE_SECRET, request.headers.get('CF-Connecting-IP')) ? 'passed' : 'failed';
  }

  const fields = {};
  let count = 0;
  for (const [key, value] of data.entries()) {
    if (key.charAt(0) === '_' || key === 'form' || key === 'cf-turnstile-response' || typeof value !== 'string') continue;
    const v = value.trim().slice(0, MAX_FIELD);
    if (!v) continue;
    if (++count > MAX_FIELDS) break;
    fields[key.slice(0, 60)] = v;
  }

  const email = (fields.email || '').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ ok: false, error: 'Please check your email address' }, 400);

  await env.DB.prepare('INSERT INTO submissions (form, email, name, page, fields, spam_check) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(form, email, fields.name || null, request.headers.get('Referer') || null, JSON.stringify(fields), spamCheck)
    .run();

  // Email Lucas a copy without making the visitor wait. Skipped until email sending is set up,
  // and for anything that failed the spam check.
  if (spamCheck !== 'failed') ctx.waitUntil(notify(env, form, fields).catch(e => console.log('notify failed', String(e))));

  return json({ ok: true });
}

async function checkTurnstile(token, secret, ip) {
  if (!token) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json();
    return !!out.success;
  } catch (e) { return false; }
}

async function notify(env, form, fields) {
  if (!env.EMAIL || !env.NOTIFY_TO || !env.NOTIFY_FROM) return;
  const lines = Object.entries(fields).map(([k, v]) => k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v);
  await env.EMAIL.send({
    to: env.NOTIFY_TO,
    from: { email: env.NOTIFY_FROM, name: 'tablemcw.com' },
    replyTo: fields.email,
    subject: FORMS[form] + (fields.name ? ' from ' + fields.name : ''),
    text: lines.join('\n') + '\n\nSaved in Cloudflare → D1 → tablemcw-forms.'
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
