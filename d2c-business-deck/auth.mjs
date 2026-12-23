/* Authentication for the NOOKMORPH business workspace.
 *
 * A Google ID token is a JWT signed by Google. Verifying the signature against
 * Google's published keys, plus the audience and issuer, is what makes the
 * email in it worth anything: decoding in the browser proves nothing, because
 * anyone can mint a JWT with any address in it.
 *
 * No secret is needed. The session cookie carries the Google token itself and
 * is re-verified on every request, so a forged cookie fails at the same check a
 * forged header would. Expiry comes from the token, not from a session table.
 */

/* Public identifiers, safe to ship in the bundle. This is the existing
 * "Web client 1" OAuth client in Anchit's Google project, whose authorised
 * JavaScript origin already includes https://anchit-tandon.com. */
export const GOOGLE_CLIENT_ID = '608774819914-9d1nam0c5ojn3dh1jtfbqgkvsrqio9cl.apps.googleusercontent.com';

/* Who may open the workspace, and what they may do. The owner can edit; a
 * viewer would get the same numbers with editing disabled. Adding someone is
 * one line here (the SHA-256 of their address, lower case, so no address is
 * written in the code), which is the point of role-based access rather than a shared
 * password. */
export const ROLES = {
  '0d074d11ddd73323cf8ca2491f86cff054674426edc4b2646f25c10e7fc70ed4': 'owner'
};

export async function emailKey(email) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

let keyCache = { keys: [], fetchedAt: 0 };
const KEY_TTL_MS = 60 * 60 * 1000;

function b64urlToBytes(s) {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function b64urlToString(s) {
  return new TextDecoder().decode(b64urlToBytes(s));
}
function jsonPart(s) {
  try { return JSON.parse(b64urlToString(s)); } catch (e) { return null; }
}

async function signingKeys(now) {
  if (keyCache.keys.length && now - keyCache.fetchedAt < KEY_TTL_MS) return keyCache.keys;
  const res = await fetch(CERTS_URL, { cf: { cacheTtl: 3600 } });
  if (!res.ok) throw new Error('could not fetch Google signing keys');
  const body = await res.json();
  keyCache = { keys: (body && body.keys) || [], fetchedAt: now };
  return keyCache.keys;
}

/* Returns { ok, user } or { ok:false, reason }. Never throws on bad input. */
export async function verifyGoogleIdToken(token, opts) {
  opts = opts || {};
  const clientId = opts.clientId || GOOGLE_CLIENT_ID;
  const now = Math.floor(Date.now() / 1000);
  if (!token || typeof token !== 'string') return { ok: false, reason: 'no token' };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'not a JWT' };

  const header = jsonPart(parts[0]);
  const payload = jsonPart(parts[1]);
  if (!header || !payload) return { ok: false, reason: 'unreadable token' };
  if (header.alg !== 'RS256') return { ok: false, reason: 'unexpected algorithm' };
  if (ISSUERS.indexOf(payload.iss) < 0) return { ok: false, reason: 'wrong issuer' };
  if (payload.aud !== clientId) return { ok: false, reason: 'wrong audience' };
  if (!payload.exp || payload.exp <= now) return { ok: false, reason: 'expired' };
  if (payload.iat && payload.iat > now + 300) return { ok: false, reason: 'issued in the future' };
  if (payload.email_verified === false) return { ok: false, reason: 'email not verified' };

  let keys;
  try { keys = await signingKeys(now); } catch (e) { return { ok: false, reason: 'keys unavailable' }; }
  const jwk = keys.filter((k) => k.kid === header.kid)[0] || (keys.length === 1 ? keys[0] : null);
  if (!jwk) return { ok: false, reason: 'unknown signing key' };

  let verified = false;
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    verified = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      b64urlToBytes(parts[2]),
      new TextEncoder().encode(parts[0] + '.' + parts[1])
    );
  } catch (e) {
    return { ok: false, reason: 'signature check failed' };
  }
  if (!verified) return { ok: false, reason: 'bad signature' };

  const email = String(payload.email || '').toLowerCase();
  const role = ROLES[await emailKey(email)];
  if (!role) return { ok: false, reason: 'not allowed', email: email, denied: true };

  return {
    ok: true,
    token,
    user: {
      email: email,
      name: payload.name || email.split('@')[0],
      picture: payload.picture || null,
      role,
      exp: payload.exp
    }
  };
}

export function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  const parts = header.split(';');
  for (const p of parts) {
    const idx = p.indexOf('=');
    if (idx < 0) continue;
    if (p.slice(0, idx).trim() === name) return decodeURIComponent(p.slice(idx + 1).trim());
  }
  return null;
}
