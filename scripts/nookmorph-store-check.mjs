#!/usr/bin/env node
/* Shops the built store in a real browser at phone, tablet and desktop, against
 * the real order handler with an in-memory database and a stubbed Razorpay.
 *
 * Run after `npm run build:store`: node scripts/nookmorph-store-check.mjs */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../nookmorph.config.mjs';
import { products } from '../d2c-storefront-src/data.mjs';
import { handleStorefrontApi, ordersDesk, ordersDeskUpdate } from '../d2c-storefront-api/handler.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = process.env.STORE_DIR || join(root, 'd2c-storefront');
const shots = process.env.SHOTS; if (shots) await mkdir(shots, { recursive: true });
let bad = 0;
const ok = (n, c, x) => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' :: ' + JSON.stringify(x))); if (!c) bad++; };

const db = new DatabaseSync(':memory:');
const st = (q, a) => { const s = { get: (...x) => db.prepare(q).get(...x), all: (...x) => db.prepare(q).all(...x), run: (...x) => db.prepare(q).run(...x) }; return { first: async () => s.get(...a) ?? null, all: async () => ({ results: s.all(...a) }), run: async () => ({ meta: s.run(...a) }) }; };
const env = { RAZORPAY_KEY_ID: 'rzp_test_storecheck', RAZORPAY_KEY_SECRET: 'not-a-real-key', ORDERS_DB: { prepare: (q) => ({ ...st(q, []), bind: (...a) => st(q, a) }), batch: async (l) => { for (const x of l) await x.run(); } } };
/* The gateway is stubbed at its own address, so nothing leaves this machine. */
const realFetch = globalThis.fetch; let gatewayDown = false;
globalThis.fetch = async (u, i) => String(u).startsWith('https://api.razorpay.com/') ? gatewayDown ? new Response('{}', { status: 500 }) : new Response(JSON.stringify({ id: 'order_CHECK' + Math.random().toString(36).slice(2, 8), amount: JSON.parse(i.body).amount, currency: 'INR' })) : realFetch(u, i);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://localhost:8124');
  if (u.pathname.startsWith(site.base + '/api')) {
    const c = []; for await (const x of q) c.push(x);
    const o = await handleStorefrontApi(new Request(u, { method: q.method, headers: q.headers, body: c.length ? Buffer.concat(c) : undefined }), env);
    r.writeHead(o.status, Object.fromEntries(o.headers)); return r.end(Buffer.from(await o.arrayBuffer()));
  }
  let p = u.pathname.slice(site.base.length); if (p.endsWith('/')) p += 'index.html';
  try { if (!u.pathname.startsWith(site.base)) throw 0; const b = await readFile(join(dir, p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'text/plain' }); r.end(b); }
  catch { r.writeHead(404, { 'content-type': 'text/html' }); r.end(await readFile(join(dir, '404.html'))); }
}).listen(8124);
const at = (p) => 'http://localhost:8124' + site.base + p;

/* Every link and asset in every page must exist in this build. */
console.log('Links');
const walk = async (d, b = '') => (await Promise.all((await readdir(join(d, b), { withFileTypes: true })).map((e) => e.isDirectory() ? walk(d, b + e.name + '/') : [b + e.name]))).flat();
const files = await walk(dir), have = new Set(files), dead = new Set(), outside = new Set(), deck = [];
for (const f of files.filter((x) => /\.(html|js|txt)$/.test(x))) {
  const t = await readFile(join(dir, f), 'utf8');
  if (t.includes('business-deck')) deck.push(f);
  if (!f.endsWith('.html')) continue;
  for (const [, h] of t.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(#|mailto:|data:)/.test(h)) continue;
    if (/^https?:/.test(h)) { if (!h.startsWith(site.origin + site.base + '/')) outside.add(h); continue; }
    let p = h.split(/[?#]/)[0]; if (!p.startsWith(site.base + '/')) { outside.add(f + ' ' + h); continue; }
    p = p.slice(site.base.length + 1); if (!p || p.endsWith('/')) p += 'index.html';
    if (!have.has(p)) dead.add(f + ' -> ' + h);
  }
}
ok('no dead links across ' + files.filter((f) => f.endsWith('.html')).length + ' pages', !dead.size, [...dead].slice(0, 5));
ok('every link stays inside the store', !outside.size, [...outside].slice(0, 5));
ok('the business workspace is not mentioned anywhere public', !deck.length, deck);
ok('no em dash, no placeholder copy', !(await Promise.all(files.filter((f) => f.endsWith('.html')).map(async (f) => /—|lorem ipsum/i.test(await readFile(join(dir, f), 'utf8')) && f))).filter(Boolean).length);

const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const RZP = `window.Razorpay=function(o){this.on=function(){};this.open=function(){window.__rzp=o}};`;
async function open(width, more = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, hasTouch: width < 900, ...more });
  await ctx.route('https://checkout.razorpay.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: RZP }));
  const page = await ctx.newPage(), errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text())); page.on('pageerror', (e) => errs.push(e.message));
  return { page, errs, ctx };
}
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function sizes(width) {
  const log = []; const ok2 = (n, c, x) => log.push([n + ' at ' + width, c, x]);
  const { page, errs, ctx } = await open(width);
  for (const p of ['/', '/shop/', '/collections/', '/collections/cut-and-slot/', '/p/NM-KITC-01/', '/p/NM-CLEA-02/', '/p/NM-STIT-01/', '/p/NM-LABL-01/', '/cart/', '/checkout/', '/order/', '/wishlist/', '/account/', '/about/', '/faqs/', '/contact/', '/policies/privacy/']) {
    await page.goto(at(p)); await page.waitForTimeout(p === '/' || p.startsWith('/p/') ? 700 : 120);
    const over = await fits(page); if (over > 0) ok2(p + ' overflows', false, over);
    if (shots) await page.screenshot({ path: join(shots, `store${p.replace(/\W+/g, '-')}${width}.png`) });
  }
  ok2('17 pages, no sideways scroll, no console errors', !errs.length, errs);

  await page.goto(at('/'));
  await page.locator('[data-dial="w"]').fill('450'); await page.locator('[data-dial="d"]').fill('500');
  ok2('hero price follows the drawer', (await page.innerText('[data-hero-price]')) === '₹3,996' && await page.locator('[data-hero-alt]').isVisible(), await page.innerText('.hero-form'));
  if (width === 390) ok2('phone draws the plan and no 3D until asked', await page.locator('#heroStage .stage-plan svg').isVisible() && !(await page.locator('canvas').count()));
  else { await page.waitForSelector('#heroStage.is-live', { timeout: 20000 }); ok2('live model on the hero', true); }

  await page.goto(at('/p/NM-KITC-01/'));
  if (width === 390) await page.click('.stage-load');
  await page.waitForSelector('#pdpStage.is-live', { timeout: 20000 });
  await page.click('.buy-row button[type=submit]');
  ok2('cannot add without sizes', /missing/.test(await page.innerText('#fitMsg')) && (await page.innerText('[data-cart-count]')) === '0');
  await page.fill('[data-role="w"]', '5000');
  ok2('an impossible size is refused in words', /between 80 and 900/.test(await page.innerText('#fitMsg')), await page.innerText('#fitMsg'));
  await page.fill('[data-role="w"]', '420'); await page.fill('[data-role="d"]', '240'); await page.fill('[data-role="h"]', '55');
  ok2('a good size says so, with its price', /We can make this. It takes 2 sets/.test(await page.innerText('#fitMsg')) && (await page.innerText('.pdp-info [data-price]')) === '₹1,998');
  await page.click('[data-finish="Charcoal matte"]');
  await page.click('[data-tool="apart"]'); ok2('takes apart', (await page.getAttribute('[data-tool="apart"]', 'aria-pressed')) === 'true');
  await page.waitForTimeout(1500);
  if (shots) await page.screenshot({ path: join(shots, `store-apart-${width}.png`) });
  await page.click('.buy-row button[type=submit]');
  const line = await page.innerText('#cartDrawerBody');
  ok2('bag keeps the finish, sizes and sets', /Charcoal matte/.test(line) && /420 mm × 240 mm × 55 mm/.test(line) && /2 sets/.test(line), line);
  ok2('focus moves into the bag, and Escape returns it', await page.evaluate(() => document.activeElement.closest('#cartDrawer') !== null) && (await page.keyboard.press('Escape'), await page.locator('#cartDrawer').isHidden()));
  if (shots) { await page.click('[data-open-cart]'); await page.screenshot({ path: join(shots, `store-bag-${width}.png`) }); await page.keyboard.press('Escape'); }

  await page.goto(at('/cart/')); await page.fill('#cartSummary [data-coupon]', 'FIRST10'); await page.click('#cartSummary [data-apply-coupon]');
  const off = await page.innerText('#cartSummary'); await page.fill('#cartSummary [data-coupon]', ''); await page.click('#cartSummary [data-apply-coupon]');
  ok2('a code typed on the bag page is the one used', /Coupon FIRST10/.test(off), off);
  await page.focus('#cartPageBody [data-qty-line="1"]'); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
  ok2('quantity keeps keyboard focus', await page.evaluate(() => document.activeElement.getAttribute('data-qty-line') === '1'));
  await page.click('#cartPageBody [data-qty-line="-1"]');
  await page.goto(at('/checkout/')); await page.waitForTimeout(300);
  ok2('no empty notice, and the button names the amount', await page.locator('#gatewayNote').isHidden() && /₹1,998/.test(await page.innerText('#payBtn')), await page.innerText('#payBtn'));
  ok2('checkout is prefilled with the sizes', (await page.inputValue('[data-measure="Inside width"]')) === '420');
  await page.fill('[data-measure="Inside width"]', '240');
  ok2('changing a size at checkout changes the total', /₹999/.test(await page.innerText('#checkoutSummary .total')), await page.innerText('#checkoutSummary'));
  for (const [k, v] of Object.entries({ name: 'Test Buyer', email: 'buyer@example.com', phone: '9876543210', address: '12 Test Lane', city: 'New Delhi', state: 'Delhi', pincode: '110001' })) await page.fill(`#checkoutForm [name=${k}]`, v);
  gatewayDown = true; await page.click('#payBtn'); await page.waitForFunction(() => /nothing was charged/i.test(document.getElementById('gatewayNote').textContent)); gatewayDown = false;
  await page.click('#payBtn'); await page.waitForFunction(() => window.__rzp);
  ok2('after a gateway failure, trying again opens payment and keeps the bag', (await page.evaluate(() => JSON.parse(localStorage.nm_cart).length)) === 1);
  await page.evaluate(() => window.__rzp.modal.ondismiss());
  errs.splice(0, errs.length, ...errs.filter((x) => !/502/.test(x)));
  await page.check('[value=cod]', { force: true });
  await page.click('#payBtn'); await page.waitForURL(/\/order\/\?ref=/); await page.waitForSelector('.track');
  const desk = await ordersDesk(env), mine = desk.orders.find((o) => page.url().includes(o.ref));
  ok2('the order holds exactly what was typed', mine.items[0].measurements['Inside width'] === '240' && mine.items[0].finish === 'Charcoal matte' && mine.totals.total === 1034, mine);
  await ordersDeskUpdate(env, { ref: mine.ref, stage: 'dispatched', note: 'Tracking TEST9' }); await page.reload(); await page.waitForSelector('.track [aria-current]');
  ok2('the shopper sees the workshop move it', /Dispatched[\s\S]*Tracking TEST9/.test(await page.innerText('.track')));
  if (shots) await page.screenshot({ path: join(shots, `store-order-${width}.png`), fullPage: true });

  await page.goto(at('/contact/?topic=complaint'));
  await page.fill('[name=name]', 'Test Buyer'); await page.fill('[name=email]', 'buyer@example.com'); await page.fill('[name=message]', 'Checking that this arrives.');
  await page.click('#contactForm [type=submit]'); await page.waitForFunction(() => /Sent/.test(document.getElementById('contactStatus').textContent));
  ok2('contact message stored', (await ordersDesk(env)).messages.some((m) => m.topic === 'complaint'));
  ok2('whole journey, no console errors', !errs.length, errs);
  await ctx.close(); return log;
}
console.log('Shopping');
for (const log of await Promise.all([390, 820, 1440].map(sizes))) log.forEach((l) => ok(...l));

console.log('Shop, stillness and fallbacks');
{
  const { page, errs, ctx } = await open(1440);
  await page.goto(at('/shop/?made=cast'));
  ok('filter by method from a link', (await page.innerText('#resultCount')) === '5');
  await page.click('#fReset'); ok('clear brings all ' + products.length + ' back', (await page.innerText('#resultCount')) === String(products.length));
  const first = await page.getAttribute('#productGrid .card', 'data-product');
  await page.selectOption('#fSort', 'low'); await page.selectOption('#fSort', 'featured');
  ok('featured order comes back after sorting', (await page.getAttribute('#productGrid .card', 'data-product')) === first);
  await page.goto(at('/')); await page.waitForSelector('#heroStage.is-live'); await page.waitForTimeout(2500);
  const f = () => page.evaluate(() => Number(document.querySelector('#heroStage .stage-live').dataset.frames));
  const a = await f(); await page.waitForTimeout(1500); ok('nothing draws while the page is still', (await f()) === a, [a, await f()]);
  for (const n of [1, 2, 3, 4, 5]) { await page.evaluate((n) => document.querySelector(`[data-scene="${n}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }), n); await page.waitForTimeout(2600); if (shots) await page.screenshot({ path: join(shots, `store-story-${n}.png`) }); }
  ok('story reaches its last step', await page.evaluate(() => document.querySelector('[data-scene="5"]').classList.contains('is-on')));
  ok('no console errors', !errs.length, errs); await ctx.close();

  const calm = await open(1440, { reducedMotion: 'reduce' });
  await calm.page.goto(at('/p/NM-LASE-01/')); await calm.page.waitForSelector('#pdpStage.is-live'); await calm.page.click('[data-tool="build"]');
  ok('reduced motion still works, without the animation', !calm.errs.length, calm.errs); await calm.ctx.close();

  const flat = await open(1440);
  await flat.page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await flat.page.goto(at('/p/NM-LASE-01/')); await flat.page.fill('[data-role="w"]', '300');
  ok('no 3D support: still, then a true-size plan', await flat.page.locator('.stage-plan svg').isVisible() && !flat.errs.length, flat.errs); await flat.ctx.close();

  const off = await open(1440, { javaScriptEnabled: false }); await off.page.goto(at('/p/NM-LASE-01/'));
  ok('without JavaScript the page still reads', /899/.test(await off.page.innerText('main'))); await off.ctx.close();
}
/* The number the shopper sees and the number the server charges. */
{
  const { page, ctx } = await open(1440); const wrong = []; let checked = 0;
  for (const coupon of [null, 'FIRST10', 'BUNDLE2']) {
    const pick = [products[0], products.find((p) => p.sku === 'NM-LABL-01'), products.find((p) => p.sku === 'NM-CAST-02')];
    const cart = pick.map((p, i) => ({ id: 'l' + i, sku: p.sku, qty: i + 1, finish: p.finishes[0].name, m: Object.fromEntries(p.fields.map((f) => [f.label, f.type === 'text' ? 'Rice, dal' : String(i ? f.def : Math.min(f.max, 420))])) }));
    cart[0].m['Usable height'] = '60';
    await page.goto(at('/')); await page.evaluate(([c, k]) => { localStorage.setItem('nm_cart', JSON.stringify(c)); localStorage.setItem('nm_coupon', JSON.stringify(k)); }, [cart, coupon]);
    await page.goto(at('/cart/')); const seen = Number((await page.innerText('#cartSummary .total .num')).replace(/\D/g, ''));
    const api = await (await page.request.post(at('/api/order'), { data: { method: 'upi', coupon, contact: { name: 'Test Buyer', email: 'b@example.com', phone: '9876543210' }, address: { address: '12 Test Lane', city: 'Delhi', state: 'Delhi', pincode: '110001' }, items: cart.map((l) => ({ sku: l.sku, qty: l.qty, finish: l.finish, measurements: l.m })) } })).json();
    if (!api.order || api.order.totals.total !== seen || (coupon && !api.order.totals.discount)) wrong.push([coupon, seen, api]);
    checked++;
  }
  ok('bag and server agree on the total', !wrong.length && checked === 3, wrong); await ctx.close();
}
await browser.close(); server.close();
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
