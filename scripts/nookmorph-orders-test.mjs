#!/usr/bin/env node
/* Tests for the NOOKMORPH order API (d2c-storefront-api/handler.mjs).
 *
 * Runs the real handler against a real SQLite database (node:sqlite) behind a
 * small D1-shaped shim, with Razorpay's HTTP API stubbed. What it proves:
 *
 *  - the server prices the cart itself, so a tampered price changes nothing;
 *  - an order is never marked paid without a valid Razorpay signature;
 *  - a valid signature is still checked against Razorpay's own payment record
 *    (right order, right amount, a status that means money moved);
 *  - a retried checkout reuses the order instead of creating a second one;
 *  - cash on delivery creates an order with nothing paid.
 *
 * Run: node scripts/nookmorph-orders-test.mjs
 */
import { DatabaseSync } from 'node:sqlite';
import { handleStorefrontApi, ordersDesk, ordersDeskUpdate } from '../d2c-storefront-api/handler.mjs';
import { site } from '../nookmorph.config.mjs';
import { products } from '../d2c-storefront-src/data.mjs';

const KEY_ID = 'rzp_test_nookmorphTEST';
const KEY_SECRET = 'test_secret_do_not_use';
let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failures += 1; console.log(`  FAIL ${name}${extra ? ` :: ${JSON.stringify(extra)}` : ''}`); }
}

/* ---------- D1-shaped shim over node:sqlite ---------- */
const db = new DatabaseSync(':memory:');
function statement(sql, args) {
  // Compiled when run, as the real database does, so a batch can create a table and then use it.
  const stmt = { get: (...a) => db.prepare(sql).get(...a), all: (...a) => db.prepare(sql).all(...a), run: (...a) => db.prepare(sql).run(...a) };
  return {
    first: async () => stmt.get(...args) ?? null,
    all: async () => ({ results: stmt.all(...args) }),
    run: async () => ({ success: true, meta: stmt.run(...args) }),
  };
}
const D1 = {
  prepare: (sql) => ({ ...statement(sql, []), bind: (...args) => statement(sql, args) }),
  batch: async (list) => {
    const out = [];
    for (const s of list) out.push(await s.run());
    return out;
  },
};
const WEBHOOK_SECRET = 'whsec_test_nookmorph';
const env = { ORDERS_DB: D1, RAZORPAY_KEY_ID: KEY_ID, RAZORPAY_KEY_SECRET: KEY_SECRET, RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET };

/* ---------- Razorpay stub ---------- */
let rzpOrders = 0;
let payments = new Map();
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u === 'https://api.razorpay.com/v1/orders') {
    rzpOrders += 1;
    const body = JSON.parse(init.body);
    const id = `order_TEST${String(rzpOrders).padStart(4, '0')}`;
    return jsonRes({ id, amount: body.amount, currency: body.currency, status: 'created', receipt: body.receipt });
  }
  const m = u.match(/^https:\/\/api\.razorpay\.com\/v1\/payments\/(.+)$/);
  if (m) {
    const p = payments.get(decodeURIComponent(m[1]));
    if (!p) return jsonRes({ error: { description: 'payment not found' } }, 404);
    return jsonRes(p);
  }
  throw new Error('unexpected fetch ' + u);
};
function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/* ---------- request helpers ---------- */
const call = (path, init) => handleStorefrontApi(new Request(site.origin + site.base + '/api' + path, init), env, {});
const post = (path, body) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

async function hmac(secret, msg) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const KITC = { 'Inside width': '240', 'Inside depth': '230', 'Usable height': '60' };
const DOCK = { 'Thickest cable': '6', 'Resting width': '90', 'Resting depth': '50' };
const baseOrder = () => ({
  method: 'upi',
  coupon: 'FIRST10',
  contact: { name: 'Test Buyer', email: 'buyer@example.com', phone: '9876543210' },
  address: { address: '12 Test Lane', city: 'New Delhi', state: 'Delhi', pincode: '110001' },
  items: [{ sku: 'NM-KITC-01', qty: 2, finish: 'PLA matte', measurements: KITC }],
});

console.log('config');
{
  const res = await call('/config');
  const body = await res.json();
  check('config reports test mode and the public key id', body.payments.enabled && body.payments.mode === 'test' && body.payments.keyId === KEY_ID, body);
  check('config never returns the key secret', !JSON.stringify(body).includes(KEY_SECRET));
}

console.log('server pricing');
{
  const item = products.find((p) => p.sku === 'NM-KITC-01');
  const body = await (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-KITC-01', qty: 2, measurements: KITC, price: 1 }] })).json();
  const expectedSub = item.price * 2;
  const expectedDiscount = Math.min(Math.round(expectedSub * 0.1), 150);
  check('subtotal is recomputed from the catalogue, not the client price', body.order.totals.subtotal === expectedSub, body.order.totals);
  check('coupon applies server-side', body.order.totals.discount === expectedDiscount, body.order.totals);
  check('shipping is free above 499', body.order.totals.shipping === 0);
  check('total = subtotal - discount + shipping', body.order.totals.total === expectedSub - expectedDiscount, body.order.totals);
  check('a Razorpay order was created for the server total', body.payment.amount === (expectedSub - expectedDiscount) * 100, body.payment);
  check('order starts as awaiting_payment', body.order.status === 'awaiting_payment');
  check('an access token comes back for the status page', typeof body.accessToken === 'string' && body.accessToken.length >= 16);

  // a paid order must not exist yet
  const read = await (await call(`/order?ref=${encodeURIComponent(body.order.ref)}&token=${encodeURIComponent(body.accessToken)}`)).json();
  check('reading the order back shows it unpaid with no payment id', read.order.status === 'awaiting_payment' && read.order.payment.paymentId === null, read.order);
  check('reading with the wrong token is refused', (await call(`/order?ref=${encodeURIComponent(body.order.ref)}&token=wrong`)).status === 404);
}

console.log('forged payment callback');
{
  const created = await (await post('/order', baseOrder())).json();
  const ref = created.order.ref;
  const token = created.accessToken;
  const rzpOrder = created.payment.orderId;
  payments.set('pay_FORGED1', { id: 'pay_FORGED1', order_id: rzpOrder, amount: created.payment.amount, status: 'captured', method: 'upi' });
  const res = await post('/order/verify', { ref, token, razorpay_payment_id: 'pay_FORGED1', razorpay_order_id: rzpOrder, razorpay_signature: 'deadbeef' });
  const body = await res.json();
  check('a bad signature is refused', res.status === 400 && body.ok === false, body);
  const read = await (await call(`/order?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)).json();
  check('the order is still not paid after a refused callback', read.order.status === 'awaiting_payment', read.order.status);
}

console.log('amount mismatch');
{
  const created = await (await post('/order', baseOrder())).json();
  const rzpOrder = created.payment.orderId;
  const paymentId = 'pay_SHORT1';
  payments.set(paymentId, { id: paymentId, order_id: rzpOrder, amount: 100, status: 'captured', method: 'upi' });
  const sig = await hmac(KEY_SECRET, `${rzpOrder}|${paymentId}`);
  const res = await post('/order/verify', { ref: created.order.ref, token: created.accessToken, razorpay_payment_id: paymentId, razorpay_order_id: rzpOrder, razorpay_signature: sig });
  check('a valid signature for the wrong amount is refused', res.status === 409, await res.json());
  const read = await (await call(`/order?ref=${encodeURIComponent(created.order.ref)}&token=${encodeURIComponent(created.accessToken)}`)).json();
  check('order stays unpaid on an amount mismatch', read.order.status === 'awaiting_payment');
}

console.log('real payment path');
let paidOrder = null;
{
  const created = await (await post('/order', baseOrder())).json();
  const rzpOrder = created.payment.orderId;
  const paymentId = 'pay_REALTEST1';
  payments.set(paymentId, { id: paymentId, order_id: rzpOrder, amount: created.payment.amount, status: 'captured', method: 'upi' });
  const sig = await hmac(KEY_SECRET, `${rzpOrder}|${paymentId}`);
  const res = await post('/order/verify', { ref: created.order.ref, token: created.accessToken, razorpay_payment_id: paymentId, razorpay_order_id: rzpOrder, razorpay_signature: sig });
  const body = await res.json();
  check('a verified payment marks the order paid', body.ok === true && body.order.status === 'paid', body.order && body.order.status);
  check('the payment id and Razorpay status are recorded', body.order.payment.paymentId === paymentId && body.order.payment.status === 'captured', body.order && body.order.payment);
  check('paid_at is set', !!body.order.payment.paidAt);
  paidOrder = { ref: created.order.ref, token: created.accessToken };
}

console.log('idempotent retry');
{
  const key = 'nm-retry-test-1';
  const first = await (await post('/order', { ...baseOrder(), idempotencyKey: key })).json();
  const second = await (await post('/order', { ...baseOrder(), idempotencyKey: key })).json();
  check('a repeated checkout reuses the same order', second.reused === true && second.order.ref === first.order.ref, { first: first.order.ref, second: second.order.ref });
}

console.log('cash on delivery');
{
  const body = await (await post('/order', { ...baseOrder(), method: 'cod', items: [{ sku: 'NM-WORK-05', qty: 1, measurements: DOCK }] })).json();
  check('COD creates an order with no gateway payment', body.payment === null);
  check('COD order is placed and unpaid', body.order.status === 'cod_placed' && body.order.payment.paymentId === null);
  check('COD handling fee is added', body.order.totals.codFee === 35, body.order.totals);
}

console.log('validation');
{
  check('an empty bag is refused', (await post('/order', { ...baseOrder(), items: [] })).status === 400);
  check('an unknown SKU is refused', (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-NOPE', qty: 1, measurements: { w: '1' } }] })).status === 400);
  check('a missing measurement is refused', (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-KITC-01', qty: 1, measurements: {} }] })).status === 400);
  check('a partly filled measurement set is refused', (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-KITC-01', qty: 1, measurements: { 'Inside width': '240' } }] })).status === 400);
  check('a size we cannot make is refused', (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-KITC-01', qty: 1, measurements: { ...KITC, 'Inside width': '5000' } }] })).status === 400);
  const big = await (await post('/order', { ...baseOrder(), coupon: null, items: [{ sku: 'NM-KITC-01', qty: 1, measurements: { ...KITC, 'Inside width': '450', 'Inside depth': '500' } }] })).json();
  check('a drawer bigger than one set is priced in sets, by the server', big.order.totals.subtotal === 999 * 4 && /4 sets/.test(big.order.items[0].name), big.order);
  const other = await (await post('/order', { ...baseOrder(), items: [{ sku: 'NM-LASE-01', qty: 1, finish: 'PLA matte', measurements: { 'Inside width': '450', 'Inside depth': '500', 'Usable height': '70' } }] })).json();
  check('a finish the design does not come in falls back to one it does', other.order.items[0].finish === 'Birch ply', other);
  check('a bad phone number is refused', (await post('/order', { ...baseOrder(), contact: { name: 'X', email: 'x@y.co', phone: '12' } })).status === 400);
}

console.log('webhook is the record of truth');
{
  const created = await (await post('/order', baseOrder())).json();
  const ref = created.order.ref;
  const token = created.accessToken;
  const rzpOrder = created.payment.orderId;
  const amount = created.payment.amount;

  const payload = {
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_HOOK1', order_id: rzpOrder, amount, status: 'captured', method: 'upi' } } },
  };
  const body = JSON.stringify(payload);
  const hook = (sig, b = body) => call('/razorpay/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': sig },
    body: b,
  });

  const bad = await hook('deadbeef');
  check('a webhook with a bad signature is refused', bad.status === 400);
  const before = await (await call(`/order?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)).json();
  check('a refused webhook leaves the order unpaid', before.order.status === 'awaiting_payment');

  const good = await hook(await hmac(WEBHOOK_SECRET, body));
  check('a signed webhook is accepted', good.status === 200, await good.json());
  const after = await (await call(`/order?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)).json();
  check('a captured payment marks the order paid with no browser involved', after.order.status === 'paid', after.order.status);
  check('the webhook records the payment id', after.order.payment.paymentId === 'pay_HOOK1', after.order.payment);
  const eventsAfterFirst = after.order.events.length;

  const again = await hook(await hmac(WEBHOOK_SECRET, body));
  const againBody = await again.json();
  check('a duplicate delivery reports the order was already paid', againBody.alreadyPaid === true, againBody);
  const after2 = await (await call(`/order?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)).json();
  check('a duplicate delivery adds no second event', after2.order.events.length === eventsAfterFirst, { before: eventsAfterFirst, after: after2.order.events.length });
  check('the order total is unchanged by the duplicate', after2.order.totals.total === after.order.totals.total);

  const created2 = await (await post('/order', baseOrder())).json();
  const authPayload = JSON.stringify({
    event: 'payment.authorized',
    payload: { payment: { entity: { id: 'pay_HOOK2', order_id: created2.payment.orderId, amount: created2.payment.amount, status: 'authorized', method: 'card' } } },
  });
  const authRes = await call('/razorpay/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': await hmac(WEBHOOK_SECRET, authPayload) },
    body: authPayload,
  });
  check('an authorised webhook is accepted', authRes.status === 200);
  const authOrder = await (await call(`/order?ref=${encodeURIComponent(created2.order.ref)}&token=${encodeURIComponent(created2.accessToken)}`)).json();
  check('authorised is not treated as paid', authOrder.order.status === 'authorized', authOrder.order.status);

  const created3 = await (await post('/order', baseOrder())).json();
  const shortPayload = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_HOOK3', order_id: created3.payment.orderId, amount: 100, status: 'captured', method: 'upi' } } },
  });
  const shortRes = await call('/razorpay/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': await hmac(WEBHOOK_SECRET, shortPayload) },
    body: shortPayload,
  });
  check('a webhook for the wrong amount is refused', shortRes.status === 409, await shortRes.json());
  const shortOrder = await (await call(`/order?ref=${encodeURIComponent(created3.order.ref)}&token=${encodeURIComponent(created3.accessToken)}`)).json();
  check('the order stays unpaid on a webhook amount mismatch', shortOrder.order.status === 'awaiting_payment');
}

console.log('contact and orders desk');
{
  const good = { name: 'Test Buyer', email: 'buyer@example.com', topic: 'complaint', message: 'The tray I ordered has not arrived yet.' };
  check('a message is stored', (await post('/contact', good)).status === 200);
  check('a message with no email is refused', (await post('/contact', { ...good, email: '' })).status === 400);
  await post('/contact', { ...good, website: 'spam' });
  const desk = await ordersDesk(env);
  check('the owner sees it once, and the trapped one never', desk.messages.length === 1 && desk.messages[0].topic === 'complaint', desk.messages);
  check('the owner sees orders with who to call', desk.orders.length > 3 && desk.orders[0].customer.phone === '9876543210');
  check('an unpaid order cannot be moved', (await ordersDeskUpdate(env, { ref: desk.orders.find((o) => o.status === 'awaiting_payment').ref, stage: 'making' })).ok === false);
  check('a paid order moves, and the shopper sees it', (await ordersDeskUpdate(env, { ref: paidOrder.ref, stage: 'dispatched', note: 'Tracking TEST123' })).ok);
  const seen = await (await call(`/order?ref=${paidOrder.ref}&token=${paidOrder.token}`)).json();
  check('stage reaches the order page', seen.order.stage === 'dispatched' && seen.order.events.some((e) => /TEST123/.test(e.detail)), seen.order);
  check('the desk is not on the public API', (await call('/ops')).status === 404 && (await call('/desk')).status === 404);
}

console.log('retries, changes, cancelling and limits');
{
  const base = { items: [{ sku: 'NM-KITC-01', qty: 1, measurements: { 'Inside width': '240', 'Inside depth': '240', 'Usable height': '60' } }], method: 'upi', contact: { name: 'Retry Buyer', email: 'r@example.com', phone: '9876543211' }, address: { address: '1 Test Road', city: 'Pune', state: 'Maharashtra', pincode: '411001' }, idempotencyKey: 'retry-1' };
  const go = async (b, ip) => { const r = await call('/order', { method: 'POST', headers: { 'content-type': 'application/json', ...(ip ? { 'cf-connecting-ip': ip } : {}) }, body: JSON.stringify(b) }); return { code: r.status, ...(await r.json()) }; };
  const stub = globalThis.fetch; globalThis.fetch = async () => new Response('{}', { status: 500 });
  check('a gateway failure is reported', (await go(base)).code === 502);
  globalThis.fetch = stub;
  const again = await go(base);
  check('trying again opens a fresh payment', again.payment && again.order.status === 'awaiting_payment', again);
  const same = await go(base); check('a double press reuses it', same.reused && same.order.ref === again.order.ref);
  const cod = await go({ ...base, method: 'cod', address: { ...base.address, address: '2 New Road' } });
  check('switching to cash after closing the window makes a cash order', cod.order.status === 'cod_placed' && cod.order.ref !== again.order.ref && cod.order.totals.total === 1034, cod);
  const odd = await go({ ...base, idempotencyKey: 'odd', items: [{ sku: 'NM-KITC-01', qty: 1, measurements: { 'Inside width': '000000000000240', 'Inside depth': '2.4e2', 'Usable height': '60' } }] });
  check('odd number forms are stored as plain numbers', !odd.ok || (odd.order.items[0].measurements['Inside width'] === '240' && odd.order.items[0].measurements['Inside depth'] === '240'), odd);
  check('a cash order can be cancelled', (await ordersDeskUpdate(env, { ref: cod.order.ref, cancel: true })).ok && !(await ordersDeskUpdate(env, { ref: cod.order.ref, stage: 'making' })).ok);
  check('a dispatched order cannot', !(await ordersDeskUpdate(env, { ref: paidOrder.ref, cancel: true })).ok);
  check('an unpaid order has no refund to mark', !(await ordersDeskUpdate(env, { ref: cod.order.ref, refunded: true })).ok);
  await ordersDeskUpdate(env, { ref: paidOrder.ref, stage: 'packed' }); await ordersDeskUpdate(env, { ref: paidOrder.ref, cancel: true });
  const due = (await ordersDesk(env)).orders.find((o) => o.ref === paidOrder.ref); await ordersDeskUpdate(env, { ref: paidOrder.ref, refunded: true });
  check('a paid order cancelled is a refund due, then sent', due.refund === 'due' && (await ordersDesk(env)).orders.find((o) => o.ref === paidOrder.ref).refund === 'sent');
  const codes = []; for (let i = 0; i < 14; i++) codes.push((await go({ ...base, idempotencyKey: 'flood' + i }, '203.0.113.9')).code);
  check('one connection cannot flood the desk', codes.filter((c) => c === 200).length === 12 && codes[13] === 429, codes);
  check('someone else still can order', (await go({ ...base, idempotencyKey: 'other' }, '203.0.113.10')).code === 200);
  let n = 0; const counted = { ...env, ORDERS_DB: { ...D1, prepare: (q) => { n += 1; return D1.prepare(q); } } };
  const d = await ordersDesk(counted); check('the desk reads a fixed number of times', n < 10 && d.orders.length > 10, [n, d.orders.length]);
}

console.log('');
if (failures) { console.log(`${failures} check(s) failed`); process.exit(1); }
console.log('all order API checks passed');
