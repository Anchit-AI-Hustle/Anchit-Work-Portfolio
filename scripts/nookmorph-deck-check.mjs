#!/usr/bin/env node
/* Opens every tab of the business workspace at three widths, through the real
 * handler with a signed test token, and fails on a console error, a broken
 * figure, sideways overflow, or a page served without a session. */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdir } from 'node:fs/promises';
import { site } from '../nookmorph.config.mjs';
import { GOOGLE_CLIENT_ID, ROLES, emailKey } from '../d2c-business-deck/auth.mjs';
import { handleBusinessDeck } from '../d2c-business-deck/handler.mjs';

const shots = process.env.SHOTS;
let bad = 0;
const ok = (n, c, x) => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' :: ' + JSON.stringify(x))); if (!c) bad++; };

/* A throwaway signing key stands in for Google's; the verification is real. */
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'test', alg: 'RS256', use: 'sig' };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, i) => String(u).includes('oauth2/v3/certs') ? new Response(JSON.stringify({ keys: [jwk] })) : realFetch(u, i);
const b64 = (x) => Buffer.from(x).toString('base64url');
async function token(email) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', kid: 'test', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT_ID, email, email_verified: true, name: 'Test Owner', iat: now, exp: now + 3600 }));
  return head + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(head))));
}
const db = new DatabaseSync(':memory:');
const st = (sql, a) => { const s = { get: (...x) => db.prepare(sql).get(...x), all: (...x) => db.prepare(sql).all(...x), run: (...x) => db.prepare(sql).run(...x) }; return { first: async () => s.get(...a) ?? null, all: async () => ({ results: s.all(...a) }), run: async () => ({ meta: s.run(...a) }) }; };
const env = { ORDERS_DB: { prepare: (q) => ({ ...st(q, []), bind: (...a) => st(q, a) }), batch: async (l) => { for (const x of l) await x.run(); } } };

const server = createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const r = await handleBusinessDeck(new Request('http://localhost:8123' + req.url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8123);
const ask = (p, i) => handleBusinessDeck(new Request('http://localhost:8123' + site.deck + p, i), env);

console.log('Who gets in');
ROLES[await emailKey('owner@example.com')] = 'owner';
const owner = await token('owner@example.com'), stranger = await token('someone@example.com');
const signIn = await (await ask('')).text();
ok('no session: sign-in page, no figures', !/contribution|₹|NMEngine/i.test(signIn));
ok('no session: workspace redirects', (await ask('/app')).status === 303);
ok('no session: orders refused', (await ask('/ops')).status === 401);
ok('a stranger with a real Google account is refused', (await ask('/ops', { headers: { cookie: 'nm_deck=' + stranger } })).status === 401);
ok('a forged token is refused', (await ask('/app', { headers: { cookie: 'nm_deck=' + owner.slice(0, -8) + 'AAAAAAAA' } })).status === 303);
ok('another site cannot post a change', (await ask('/ops', { method: 'POST', headers: { cookie: 'nm_deck=' + owner, origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' })).status === 403);
ok('a crafted sign-in link cannot inject markup', !/<img/.test(await (await ask('?error=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E')).text()));
ok('never indexed, never cached', /noindex/.test((await ask('')).headers.get('x-robots-tag')) && /no-store/.test((await ask('')).headers.get('cache-control')));

console.log('Every tab');
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
if (shots) await mkdir(shots, { recursive: true });
for (const width of [390, 820, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addCookies([{ name: 'nm_deck', value: owner, domain: 'localhost', path: site.deck || '/' }]);
  const page = await ctx.newPage(); const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text())); page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:8123' + site.deck + '/app');
  const tabs = await page.$$eval('[data-tab]', (b) => b.map((x) => x.dataset.tab));
  const faults = [];
  for (const t of tabs) {
    await page.click(`#rail [data-tab="${t}"]`); await page.waitForTimeout(60);
    const f = await page.evaluate(() => {
      const t = document.getElementById('main').innerText;
      return { h1: document.querySelector('#main h1')?.textContent, bad: (t.match(/.{0,30}(NaN|undefined|Infinity|\[object|Something broke).{0,20}/) || [])[0], over: document.documentElement.scrollWidth - innerWidth };
    });
    if (!f.h1 || f.bad || f.over > 0) faults.push([t, f]);
    if (shots && ['overview', 'methods', 'flow', 'scheduler', 'desk', 'orderops', 'compliance', 'setup'].includes(t)) await page.screenshot({ path: `${shots}/deck-${t}-${width}.png` });
  }
  ok(`${tabs.length} tabs clean at ${width}`, tabs.length === 30 && !faults.length && !errs.length, { n: tabs.length, faults, errs });
  if (width === 1440) {
    await page.click('[data-tab="unit"]');
    const before = await page.innerText('#main .kpi .v');
    const inp = page.locator('[data-path="inputs.price.price"]');
    await inp.fill(''); await inp.pressSequentially('749.5', { delay: 40 });
    ok('typing a decimal survives', (await inp.inputValue()) === '749.5', await inp.inputValue());
    await page.waitForTimeout(900);
    ok('figures follow the typing', (await page.innerText('#main .kpi .v')) !== before);
    ok('focus stays in the field', await page.evaluate(() => document.activeElement.dataset.path === 'inputs.price.price'));
    await page.click('[data-tab="roadmap"]'); await page.locator('[data-check]').first().click();
    ok('a tick stays ticked', await page.locator('[data-check]').first().isChecked());
    await page.click('[data-tab="overview"]');
    ok('overview shows a real order value', !/₹0 AOV/.test(await page.innerText('#main')));
  }
  await ctx.close();
}
await browser.close(); server.close();
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
