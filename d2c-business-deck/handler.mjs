/* HTTP surface for the NOOKMORPH business workspace.
 *
 * Routes (all under /d2c-business-deck):
 *   GET  /                     sign-in page, or a redirect into the workspace
 *   POST /session              exchange a Google credential for a session cookie
 *   GET  /app                  the workspace itself, only with a verified session
 *   GET  /signout              clear the session
 *
 * Nothing here is cached and nothing is indexable. The workspace markup is
 * generated per request inside this Worker, so no business number ever exists
 * as a public file or a public API response.
 */
import { verifyGoogleIdToken, readCookie, GOOGLE_CLIENT_ID } from './auth.mjs';
import { renderDeckPage } from './page.mjs';

const COOKIE = 'nm_deck';
const BASE = '/d2c-business-deck';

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
      ux_mode: 'popup',
      auto_select: true,
      callback: function (resp) {
        if (!resp || !resp.credential) { fail('No credential returned.'); return; }
        fetch('${BASE}/session', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ credential: resp.credential })
        }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (res) {
            if (res.ok && res.d.ok) { window.location.href = '${BASE}/app'; }
            else fail(res.d && res.d.message ? res.d.message : 'Sign-in was not accepted.');
          })
          .catch(function () { fail('Could not reach the sign-in service.'); });
      }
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
  const known = ['', '/', '/session', '/app', '/signout'];
  const sub = path.slice(BASE.length);
  if (known.indexOf(sub) < 0) return html('<h1>Not found</h1>', 404);

  const method = request.method.toUpperCase();

  if (sub === '/session') {
    if (method !== 'POST') return json({ ok: false, message: 'POST only' }, 405);
    let body;
    try { body = await request.json(); } catch (e) { return json({ ok: false, message: 'Bad request body' }, 400); }
    const result = await verifyGoogleIdToken(body && body.credential);
    if (!result.ok) {
      return json({
        ok: false,
        message: result.denied
          ? 'That Google account is not on the allowlist for this workspace.'
          : 'Sign-in could not be verified (' + result.reason + ').'
      }, result.denied ? 403 : 401);
    }
    const maxAge = Math.max(60, (result.user.exp || 0) - Math.floor(Date.now() / 1000));
    const cookie = `${COOKIE}=${encodeURIComponent(result.token)}; Path=${BASE}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
    return json({ ok: true, role: result.user.role }, 200, { 'set-cookie': cookie });
  }

  if (sub === '/signout') {
    return redirect('/', { 'set-cookie': `${COOKIE}=; Path=${BASE}; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }

  // Both the entry point and /app need a verified session.
  const token = readCookie(request, COOKIE);
  const session = token ? await verifyGoogleIdToken(token) : { ok: false };

  if (sub === '/app') {
    if (!session.ok) return redirect(BASE);
    if (method !== 'GET' && method !== 'HEAD') return json({ ok: false, message: 'GET only' }, 405);
    return html(renderDeckPage(session.user), 200, { 'x-robots-tag': 'noindex, nofollow, noarchive, nosnippet' });
  }

  // Entry point.
  if (session.ok) return redirect(BASE + '/app');
  const reason = request.url.indexOf('denied=1') > -1
    ? 'That Google account is not on the allowlist for this workspace.'
    : '';
  return html(signInPage(reason), 200);
}
