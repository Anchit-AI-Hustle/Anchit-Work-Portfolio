/* HTTP surface for the NOOKMORPH business workspace.
 *
 * Routes (all under site.deck in nookmorph.config.mjs):
 *   GET  /                     sign-in page, or a redirect into the workspace
 *   POST /session              exchange a Google credential for a session cookie
 *   GET  /app                  the workspace itself, only with a verified session
 *   GET  /signout              clear the session
 *   GET  /ops, POST /ops       orders and messages, only with a verified session
 *
 * Nothing here is cached and nothing is indexable. The workspace markup is
 * generated per request inside this Worker, so no business number ever exists
 * as a public file or a public API response.
 */
import { verifyGoogleIdToken, readCookie, GOOGLE_CLIENT_ID } from './auth.mjs';
import { renderDeckPage } from './page.mjs';
import { ordersDesk, ordersDeskUpdate } from '../d2c-storefront-api/handler.mjs';
import { site } from '../nookmorph.config.mjs';

const COOKIE = 'nm_deck';
const BASE = site.deck;
const LOGIN_URI = site.origin + BASE + '/session';

const SECURITY_HEADERS = {
  'cache-control': 'no-store, no-cache, must-revalidate, private',
  'x-robots-tag': 'noindex, nofollow, noarchive, nosnippet',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://lh3.googleusercontent.com",
    "connect-src 'self' https://accounts.google.com",
    "frame-src https://accounts.google.com",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'"
  ].join('; ')
};

function html(body, status, extra) {
  return new Response(body, {
    status: status || 200,
    headers: Object.assign({ 'content-type': 'text/html; charset=utf-8' }, SECURITY_HEADERS, extra || {})
  });
}
function json(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'content-type': 'application/json' }, SECURITY_HEADERS, extra || {})
  });
}
function redirect(to, extra) {
  return new Response(null, { status: 303, headers: Object.assign({ location: to }, SECURITY_HEADERS, extra || {}) });
}

function signInPage(message) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>NOOKMORPH · Business workspace sign-in</title>
<style>
:root{--bg:#0e1411;--panel:#141c18;--line:#26322c;--text:#e9f0ea;--muted:#93a49b;--accent:#d6e9ad}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px}
.card{max-width:420px;width:100%;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:28px}
.mark{font-weight:800;letter-spacing:-.04em;font-size:22px}
.mark span{color:var(--accent)}
h1{font-size:18px;margin:18px 0 6px}
p{color:var(--muted);margin:0 0 14px;font-size:14px}
.slot{min-height:44px}
.msg{font-size:13px;color:#d98b7a;min-height:18px;margin-top:12px}
small{display:block;color:#6d7f76;font-size:11px;margin-top:16px}
a{color:var(--accent)}
</style></head><body>
<div class="card">
  <div class="mark">nook<span>morph.</span></div>
  <h1>Business workspace</h1>
  <p>This is the internal planning workspace. Sign in with the Google account that owns it.</p>
  <div class="slot" id="slot"></div>
  <div class="msg" id="msg">${message ? message : ''}</div>
  <small>Not linked from the storefront. Access is limited to the owner.</small>
</div>
<script src="https://accounts.google.com/gsi/client" async defer></script>
<script>
(function(){
  var CLIENT_ID = ${JSON.stringify(GOOGLE_CLIENT_ID)};
  var msg = document.getElementById('msg');
  function fail(t){ msg.textContent = t; }
  function ready(){
    if (!window.google || !google.accounts || !google.accounts.id) { fail('Google sign-in could not load. A blocker or offline connection stops it.'); return; }
    google.accounts.id.initialize({
      client_id: CLIENT_ID,
      // Full-page redirect, not a popup. A popup depends on third-party cookies
      // and on the browser allowing a window that Google then navigates; when
      // either is blocked the window opens blank and the user sees nothing at
      // all, which is exactly what happened here. A top-level navigation has
      // neither dependency and fails visibly instead of silently.
      ux_mode: 'redirect',
      login_uri: '${LOGIN_URI}',
      auto_select: false
    });
    google.accounts.id.renderButton(document.getElementById('slot'), { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'pill' });
  }
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
})();
</script>
</body></html>`;
}

export async function handleBusinessDeck(request, env) {
  const url = new URL(request.url);
  let path = url.pathname;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  // Anything outside the known surface is a 404, not a redirect loop.
  const known = ['', '/', '/session', '/app', '/signout', '/ops'];
  const sub = path.slice(BASE.length);
  if (known.indexOf(sub) < 0) return html('<h1>Not found</h1>', 404);

  const method = request.method.toUpperCase();

  if (sub === '/session') {
    if (method !== 'POST') return json({ ok: false, message: 'POST only' }, 405);
    const type = (request.headers.get('content-type') || '').toLowerCase();
    const isForm = type.indexOf('application/x-www-form-urlencoded') > -1 || type.indexOf('multipart/form-data') > -1;

    // Google Identity Services posts the credential to login_uri as a form, and
    // sets a matching g_csrf_token cookie first. Checking the two agree is what
    // stops another site from posting a victim's credential here.
    let credential = null;
    if (isForm) {
      let form;
      try { form = await request.formData(); } catch (e) { return redirect(BASE + '?error=bad-form'); }
      const sent = form.get('g_csrf_token');
      const stored = readCookie(request, 'g_csrf_token');
      if (!sent || !stored || sent !== stored) return redirect(BASE + '?error=csrf');
      credential = form.get('credential');
    } else {
      let body;
      try { body = await request.json(); } catch (e) { return json({ ok: false, message: 'Bad request body' }, 400); }
      credential = body && body.credential;
    }

    const result = await verifyGoogleIdToken(credential);
    if (!result.ok) {
      if (isForm) return redirect(BASE + '?error=' + encodeURIComponent(result.reason || 'refused'));
      return json({
        ok: false,
        message: result.denied
          ? 'That Google account is not on the allowlist for this workspace.'
          : 'Sign-in could not be verified (' + result.reason + ').'
      }, result.denied ? 403 : 401);
    }
    const maxAge = Math.max(60, (result.user.exp || 0) - Math.floor(Date.now() / 1000));
    const cookie = `${COOKIE}=${encodeURIComponent(result.token)}; Path=${BASE}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
    if (isForm) return redirect(BASE + '/app', { 'set-cookie': cookie });
    return json({ ok: true, role: result.user.role }, 200, { 'set-cookie': cookie });
  }

  if (sub === '/signout') {
    return redirect(site.base + '/', { 'set-cookie': `${COOKIE}=; Path=${BASE}; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }

  // Both the entry point and /app need a verified session.
  const token = readCookie(request, COOKIE);
  const session = token ? await verifyGoogleIdToken(token) : { ok: false };

  if (sub === '/ops') {
    if (!session.ok) return json({ ok: false, error: 'Your session has ended. Sign in again.' }, 401);
    if (!env || !env.ORDERS_DB) return json({ ok: false, error: 'The order store is not connected here.' }, 503);
    if (method === 'GET') return json(await ordersDesk(env));
    if (method !== 'POST') return json({ ok: false, error: 'GET or POST only' }, 405);
    // A change must come from the workspace itself, as JSON, by the owner.
    const origin = request.headers.get('origin');
    if ((origin && origin !== url.origin) || !(request.headers.get('content-type') || '').startsWith('application/json')) return json({ ok: false, error: 'Refused' }, 403);
    if (session.user.role !== 'owner') return json({ ok: false, error: 'Only the owner can change an order.' }, 403);
    let body;
    try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'Bad request body' }, 400); }
    const out = await ordersDeskUpdate(env, body);
    return json(out, out.ok ? 200 : 400);
  }

  if (sub === '/app') {
    if (!session.ok) return redirect(BASE);
    if (method !== 'GET' && method !== 'HEAD') return json({ ok: false, message: 'GET only' }, 405);
    return html(renderDeckPage(session.user), 200, { 'x-robots-tag': 'noindex, nofollow, noarchive, nosnippet' });
  }

  // Entry point.
  if (session.ok) return redirect(BASE + '/app');
  const errorCode = url.searchParams.get('error');
  const MESSAGES = {
    csrf: 'The sign-in response could not be trusted (security token mismatch). Please try again.',
    'bad-form': 'The sign-in response arrived in an unexpected shape. Please try again.',
    expired: 'That sign-in had already expired. Please try again.',
    'wrong audience': 'This sign-in was issued for a different application.',
    'wrong issuer': 'This sign-in did not come from Google.',
    'bad signature': 'This sign-in could not be verified as coming from Google.',
    'not allowed': 'That Google account is not on the allowlist for this workspace.',
    'email not verified': 'That Google account has no verified email address.',
    'keys unavailable': 'Google\'s signing keys could not be reached. Try again in a moment.',
    'unknown signing key': 'Google\'s signing key for this token is not published. Try again in a moment.'
  };
  const reason = errorCode ? (MESSAGES[errorCode] || ('Sign-in failed (' + errorCode + ').')) : '';
  return html(signInPage(reason), 200);
}
