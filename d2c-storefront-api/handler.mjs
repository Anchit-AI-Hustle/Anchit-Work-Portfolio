/* NOOKMORPH order API.
 *
 * Runs in the Cloudflare Worker (worker.js) under the store's /api path, so the
 * storefront's checkout has a server behind it. Three rules this file exists
 * to enforce:
 *
 *  1. Prices are never taken from the browser. Every amount is recomputed here
 *     from the same catalogue the pages are built from, so a tampered cart
 *     changes nothing.
 *  2. An order is marked paid only after Razorpay's own signature verifies AND
 *     Razorpay's own API reports the payment against that order for that
 *     amount. No client-side success is trusted, ever.
 *  3. Every state written here is one the system actually observed. There is no
 *     "assume it worked" path.
 *
 * Storage is D1 (binding ORDERS_DB). The schema is created on first use, so a
 * deploy never needs a separate migration step.
 */
import { products, coupons, shippingRules, setsNeeded, measurementError } from '../d2c-storefront-src/data.mjs';
import { site } from '../nookmorph.config.mjs';

const API_BASE = 'https://api.razorpay.com/v1';
const CURRENCY = 'INR';
const MAX_QTY = 9;
const MAX_LINES = 20;

const BY_SKU = new Map(products.map((p) => [p.sku, p]));

/* ---------------- storage ---------------- */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (
     id TEXT PRIMARY KEY,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     status TEXT NOT NULL,
     payment_method TEXT,
     mode TEXT NOT NULL,
     currency TEXT NOT NULL DEFAULT 'INR',
     subtotal INTEGER NOT NULL,
     discount INTEGER NOT NULL DEFAULT 0,
     shipping INTEGER NOT NULL DEFAULT 0,
     cod_fee INTEGER NOT NULL DEFAULT 0,
     total INTEGER NOT NULL,
     coupon TEXT,
     customer_name TEXT,
     email TEXT,
     phone TEXT,
     rzp_order_id TEXT,
     rzp_payment_id TEXT,
     rzp_signature TEXT,
     rzp_payment_status TEXT,
     paid_at TEXT,
     access_token TEXT NOT NULL,
     idempotency_key TEXT,
     notes TEXT
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency ON orders (idempotency_key)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_rzp_order ON orders (rzp_order_id)`,
  `CREATE TABLE IF NOT EXISTS order_items (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     order_id TEXT NOT NULL,
     sku TEXT NOT NULL,
     name TEXT NOT NULL,
     qty INTEGER NOT NULL,
     unit_price INTEGER NOT NULL,
     line_total INTEGER NOT NULL,
     finish TEXT,
     measurements TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS order_items_order ON order_items (order_id)`,
  `CREATE TABLE IF NOT EXISTS order_addresses (
     order_id TEXT PRIMARY KEY,
     name TEXT,
     line1 TEXT,
     line2 TEXT,
     city TEXT,
     state TEXT,
     pincode TEXT,
     phone TEXT,
     email TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS order_events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     order_id TEXT NOT NULL,
     ts TEXT NOT NULL,
     type TEXT NOT NULL,
     detail TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS order_events_order ON order_events (order_id)`,
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     topic TEXT NOT NULL,
     name TEXT NOT NULL,
     email TEXT NOT NULL,
     order_ref TEXT,
     body TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'open'
   )`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, ts INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_k ON hits (k, ts)`,
];

let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
  schemaReady = true;
}

/* ---------------- helpers ---------------- */
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const fail = (message, status = 400, extra = {}) => json({ ok: false, error: message, ...extra }, status);

const nowIso = () => new Date().toISOString();

function randomId(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* One address gets a fair share of the hour and no more. The address itself is
 * never stored, only a one-way code of it, and codes over an hour old are
 * cleared. Cloudflare sets the header, so a caller cannot choose it. */
async function tooMany(request, db, kind, perHour) {
  const ip = request.headers.get('cf-connecting-ip');
  if (!ip) return false;
  const from = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; // one IPv6 home is a /64
  const day = nowIso().slice(0, 10);
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${kind}|${day}|${from}`));
  const k = [...new Uint8Array(sum)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  const old = Date.now() - 3600e3;
  const seen = await db.prepare('SELECT COUNT(*) AS c FROM hits WHERE k = ? AND ts > ?').bind(k, old).first();
  if (seen && seen.c >= perHour) return true;
  await db.batch([db.prepare('DELETE FROM hits WHERE ts < ?').bind(old), db.prepare('INSERT INTO hits (k, ts) VALUES (?,?)').bind(k, Date.now())]);
  return false;
}

function orderRef() {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  return `NM-${t}${randomId(2).toUpperCase()}`;
}

function text(value, max = 200) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function digitsOnly(value) {
  return String(value == null ? '' : value).replace(/\D+/g, '');
}

/* ---------------- pricing (server of record) ---------------- */
function priceCart(rawItems, couponCode, method) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return { error: 'Your bag is empty.' };
  if (rawItems.length > MAX_LINES) return { error: 'Too many different items in one order.' };

  const items = [];
  for (const raw of rawItems) {
    const sku = text(raw && raw.sku, 40);
    const product = BY_SKU.get(sku);
    if (!product) return { error: `That design is not in the catalogue: ${sku || 'unknown'}.` };
    const qty = Math.floor(Number(raw && raw.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY) return { error: `Quantity for ${product.name} must be 1 to ${MAX_QTY}.` };
    // Only the measurements this design asks for, each inside the range it can
    // be made in. A part cut to a missing number is scrap.
    const given = (raw && raw.measurements) || {};
    const wrong = measurementError(product, given);
    if (wrong) return { error: wrong };
    const measurements = {};
    for (const f of product.fields) measurements[f.label] = f.type === 'text' ? text(given[f.label], 300) : String(Number(given[f.label]));
    const sets = setsNeeded(product, measurements);
    const finish = product.finishes.find((x) => x.name === text(raw && raw.finish, 40)) || product.finishes[0];
    items.push({
      sku: product.sku,
      name: sets > 1 ? `${product.name} (${sets} sets)` : product.name,
      qty,
      unitPrice: product.price * sets,
      lineTotal: product.price * sets * qty,
      finish: finish.name,
      measurements,
    });
  }

  const subtotal = items.reduce((s, l) => s + l.lineTotal, 0);
  const itemCount = items.reduce((s, l) => s + l.qty, 0);

  let discount = 0;
  let freeShip = subtotal >= shippingRules.freeAbove;
  let couponNote = '';
  let appliedCoupon = null;
  const code = text(couponCode, 20).toUpperCase();
  const coupon = code ? coupons.find((c) => c.code === code) : null;
  if (coupon) {
    if (coupon.minOrder && subtotal < coupon.minOrder) {
      couponNote = `Code needs a minimum order of ₹${coupon.minOrder}.`;
    } else if (coupon.kind === 'percent') {
      if (coupon.prepaidOnly && method === 'cod') {
        couponNote = 'This code is prepaid only, so it does not apply to cash on delivery.';
      } else {
        discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount || Infinity);
        appliedCoupon = coupon.code;
      }
    } else if (coupon.kind === 'bundle') {
      if (itemCount < coupon.minItems) {
        couponNote = `Needs at least ${coupon.minItems} items.`;
      } else {
        const prices = items.map((l) => l.unitPrice).sort((a, b) => a - b);
        discount = Math.round((prices[0] * coupon.value) / 100);
        appliedCoupon = coupon.code;
      }
    } else if (coupon.kind === 'shipping') {
      freeShip = true;
      appliedCoupon = coupon.code;
    }
  } else if (code) {
    couponNote = 'That code is not one of ours.';
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = itemCount === 0 ? 0 : freeShip ? 0 : shippingRules.flat;
  const codFee = method === 'cod' ? shippingRules.codFee : 0;
  const total = afterDiscount + shipping + codFee;
  const gstIncluded = Math.round(afterDiscount - afterDiscount / (1 + shippingRules.gstRate / 100));

  return {
    items,
    itemCount,
    subtotal,
    discount,
    shipping,
    codFee,
    total,
    gstIncluded,
    coupon: appliedCoupon,
    couponNote,
    codBlocked: total > shippingRules.codLimit,
  };
}

/* ---------------- razorpay ---------------- */
function razorpayKeys(env) {
  const keyId = env && env.RAZORPAY_KEY_ID;
  const keySecret = env && env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret, mode: String(keyId).startsWith('rzp_live_') ? 'live' : 'test' };
}

function basicAuth(keyId, keySecret) {
  const raw = `${keyId}:${keySecret}`;
  let out = '';
  for (const ch of new TextEncoder().encode(raw)) out += String.fromCharCode(ch);
  return 'Basic ' + btoa(out);
}

async function razorpayFetch(env, path, init = {}) {
  const keys = razorpayKeys(env);
  if (!keys) throw new Error('Razorpay keys are not configured on this deployment.');
  const res = await fetch(API_BASE + path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: basicAuth(keys.keyId, keys.keySecret),
      ...(init.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason = (body && body.error && (body.error.description || body.error.reason)) || `Razorpay returned ${res.status}`;
    const err = new Error(reason);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  const x = String(a || '');
  const y = String(b || '');
  if (x.length !== y.length || x.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/* ---------------- workshop stages ---------------- */
/* What the workshop has actually done with an order. The owner sets it from the
 * business workspace; the shopper reads it on the order page. */
export const STAGES = ['received', 'measured', 'making', 'checked', 'packed', 'dispatched', 'delivered', 'returned'];
const stageOf = (events) => {
  const last = events.filter((e) => e.type === 'stage').pop();
  return last ? last.detail.split(' · ')[0] : 'received';
};

/* ---------------- views ---------------- */
function statusLabel(status) {
  return {
    awaiting_payment: 'Awaiting payment',
    paid: 'Payment received',
    authorized: 'Payment authorised, capture pending',
    failed: 'Payment failed',
    cod_placed: 'Placed, cash on delivery',
    cancelled: 'Cancelled',
  }[status] || status;
}

async function loadOrder(db, ref, token) {
  const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(ref).first();
  if (!row) return null;
  if (token && !safeEqual(row.access_token, token)) return null;
  const items = await db.prepare('SELECT sku, name, qty, unit_price, line_total, finish, measurements FROM order_items WHERE order_id = ? ORDER BY id').bind(ref).all();
  const address = await db.prepare('SELECT name, line1, line2, city, state, pincode, phone, email FROM order_addresses WHERE order_id = ?').bind(ref).first();
  const events = await db.prepare('SELECT ts, type, detail FROM order_events WHERE order_id = ? ORDER BY id').bind(ref).all();
  return { row, items: (items && items.results) || [], address: address || null, events: (events && events.results) || [] };
}

function publicOrder(order) {
  const { row, items, address, events } = order;
  return {
    ref: row.id,
    status: row.status,
    statusLabel: statusLabel(row.status),
    placedAt: row.created_at,
    updatedAt: row.updated_at,
    mode: row.mode,
    method: row.payment_method,
    currency: row.currency,
    totals: {
      subtotal: row.subtotal,
      discount: row.discount,
      shipping: row.shipping,
      codFee: row.cod_fee,
      total: row.total,
      coupon: row.coupon,
    },
    items: items.map((i) => ({
      sku: i.sku,
      name: i.name,
      qty: i.qty,
      unitPrice: i.unit_price,
      lineTotal: i.line_total,
      finish: i.finish,
      measurements: (() => {
        try { return JSON.parse(i.measurements || '{}'); } catch (e) { return {}; }
      })(),
    })),
    address: address && {
      name: address.name,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    },
    contact: { email: row.email, phone: row.phone },
    payment: {
      provider: row.rzp_payment_id || row.rzp_order_id ? 'razorpay' : null,
      orderId: row.rzp_order_id,
      paymentId: row.rzp_payment_id,
      status: row.rzp_payment_status,
      paidAt: row.paid_at,
    },
    stage: stageOf(events),
    refund: row.status === 'cancelled' && row.paid_at ? (row.rzp_payment_status === 'refunded' ? 'sent' : 'due') : null,
    events: events.map((e) => ({ at: e.ts, type: e.type, detail: e.detail })),
  };
}

/* ---------------- handlers ---------------- */
async function handleConfig(env) {
  const keys = razorpayKeys(env);
  return json({
    ok: true,
    store: 'nookmorph',
    payments: keys
      ? { enabled: true, provider: 'razorpay', mode: keys.mode, keyId: keys.keyId, currency: CURRENCY }
      : { enabled: false, provider: null, mode: null, currency: CURRENCY },
    cod: { limit: shippingRules.codLimit, fee: shippingRules.codFee },
  });
}

async function handleCreateOrder(request, env) {
  const keys = razorpayKeys(env);
  if (!keys) return fail('Payments are not switched on for this store yet.', 503);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return fail('Expected a JSON body.');
  }

  const method = text(body && body.method, 20).toLowerCase();
  if (!['upi', 'card', 'netbanking', 'cod'].includes(method)) return fail('Choose a payment method.');

  const contact = (body && body.contact) || {};
  const address = (body && body.address) || {};
  const name = text(contact.name, 120);
  const email = text(contact.email, 160);
  const phone = digitsOnly(contact.phone).slice(-10);
  const pincode = digitsOnly(address.pincode).slice(0, 6);
  if (name.length < 2) return fail('A name is needed for the order.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('That email address does not look right.');
  if (phone.length !== 10) return fail('A 10-digit phone number is needed.');
  if (pincode.length !== 6) return fail('A 6-digit pincode is needed.');
  if (!text(address.address, 240)) return fail('A delivery address is needed.');
  if (!text(address.city, 80) || !text(address.state, 80)) return fail('City and state are needed.');

  const priced = priceCart(body.items, body.coupon, method);
  if (priced.error) return fail(priced.error);
  if (method === 'cod' && priced.codBlocked) {
    return fail(`Cash on delivery is capped at ₹${shippingRules.codLimit} for one order. Pay online instead, or split the order.`);
  }

  const db = env.ORDERS_DB;
  await ensureSchema(db);

  /* A retry of the same checkout (double click, reload, network retry) reuses
   * the order it already created instead of charging twice. */
  const idempotency = text(body && body.idempotencyKey, 80);
  if (idempotency) {
    const existing = await db.prepare('SELECT * FROM orders WHERE idempotency_key = ?').bind(idempotency).first();
    const order = existing && await loadOrder(db, existing.id, null);
    /* A dead order, or an unpaid one whose details have since changed, is not
     * the order this shopper is placing now. It gives up the key and a new one
     * is made. */
    const a = (order && order.address) || {};
    const same = existing && !['failed', 'cancelled'].includes(existing.status) && (existing.status !== 'awaiting_payment' || (
      existing.rzp_order_id && existing.payment_method === method && existing.total === priced.total && existing.phone === phone && existing.email === email &&
      a.name === name && a.pincode === pincode && a.line1 === text(address.address, 240) && a.city === text(address.city, 80) && a.state === text(address.state, 80) &&
      JSON.stringify(order.items.map((i) => [i.sku, i.qty, i.finish, i.measurements])) === JSON.stringify(priced.items.map((i) => [i.sku, i.qty, i.finish, JSON.stringify(i.measurements)]))));
    if (existing && !same) await db.prepare('UPDATE orders SET idempotency_key = NULL WHERE id = ?').bind(existing.id).run();
    if (same) {
      return json({
        ok: true,
        reused: true,
        order: publicOrder(order),
        accessToken: existing.access_token,
        payment: existing.rzp_order_id && existing.status === 'awaiting_payment'
          ? { provider: 'razorpay', keyId: keys.keyId, orderId: existing.rzp_order_id, amount: existing.total * 100, currency: existing.currency }
          : null,
      });
    }
  }

  if (await tooMany(request, db, 'order', 12)) return fail('That is a lot of orders from one connection in an hour. Try again later, or write to us from the contact page.', 429);

  const ref = orderRef();
  const token = randomId(16);
  const ts = nowIso();
  const isCod = method === 'cod';
  const status = isCod ? 'cod_placed' : 'awaiting_payment';

  await db.batch([
    db.prepare(
      `INSERT INTO orders (id, created_at, updated_at, status, payment_method, mode, currency, subtotal, discount, shipping, cod_fee, total, coupon, customer_name, email, phone, access_token, idempotency_key)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(ref, ts, ts, status, method, keys.mode, CURRENCY, priced.subtotal, priced.discount, priced.shipping, priced.codFee, priced.total, priced.coupon, name, email, phone, token, idempotency || null),
    ...priced.items.map((l) =>
      db.prepare('INSERT INTO order_items (order_id, sku, name, qty, unit_price, line_total, finish, measurements) VALUES (?,?,?,?,?,?,?,?)')
        .bind(ref, l.sku, l.name, l.qty, l.unitPrice, l.lineTotal, l.finish, JSON.stringify(l.measurements))
    ),
    db.prepare('INSERT INTO order_addresses (order_id, name, line1, line2, city, state, pincode, phone, email) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(ref, name, text(address.address, 240), text(address.address2, 240), text(address.city, 80), text(address.state, 80), pincode, phone, email),
    db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
      .bind(ref, ts, 'order_created', `${isCod ? 'Cash on delivery' : 'Online'} order created for ₹${priced.total} (${keys.mode} mode)`),
  ]);

  if (isCod) {
    const order = await loadOrder(db, ref, token);
    return json({ ok: true, order: publicOrder(order), accessToken: token, payment: null });
  }

  let rzpOrder;
  try {
    rzpOrder = await razorpayFetch(env, '/orders', {
      method: 'POST',
      body: JSON.stringify({
        amount: priced.total * 100,
        currency: CURRENCY,
        receipt: ref,
        notes: { order_ref: ref, store: 'nookmorph' },
      }),
    });
  } catch (err) {
    const detail = `Razorpay order could not be created: ${err.message}`;
    await db.prepare('UPDATE orders SET status = ?, updated_at = ?, notes = ? WHERE id = ?').bind('failed', nowIso(), detail, ref).run();
    await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)').bind(ref, nowIso(), 'gateway_error', detail).run();
    return fail('The payment gateway did not accept the order, so nothing was charged. Try again in a moment.', 502);
  }

  await db.prepare('UPDATE orders SET rzp_order_id = ?, updated_at = ? WHERE id = ?').bind(rzpOrder.id, nowIso(), ref).run();
  await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
    .bind(ref, nowIso(), 'gateway_order', `Razorpay order ${rzpOrder.id} created for ${rzpOrder.amount} paise (${keys.mode} mode)`).run();

  const order = await loadOrder(db, ref, token);
  return json({
    ok: true,
    order: publicOrder(order),
    accessToken: token,
    payment: {
      provider: 'razorpay',
      keyId: keys.keyId,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      name: 'NOOKMORPH',
      description: priced.items.map((l) => `${l.name} × ${l.qty}`).join(', ').slice(0, 200),
      prefill: { name, email, contact: phone },
    },
  });
}

async function handleVerify(request, env) {
  const keys = razorpayKeys(env);
  if (!keys) return fail('Payments are not switched on for this store yet.', 503);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return fail('Expected a JSON body.');
  }

  const ref = text(body && body.ref, 40);
  const token = text(body && body.token, 80);
  const paymentId = text(body && body.razorpay_payment_id, 60);
  const rzpOrderId = text(body && body.razorpay_order_id, 60);
  const signature = text(body && body.razorpay_signature, 200);
  if (!ref || !token || !paymentId || !rzpOrderId || !signature) return fail('The payment callback is incomplete.');

  const db = env.ORDERS_DB;
  await ensureSchema(db);
  const order = await loadOrder(db, ref, token);
  if (!order) return fail('Order not found.', 404);
  if (order.row.rzp_order_id !== rzpOrderId) return fail('That payment is for a different order.', 409);
  if (order.row.paid_at) {
    return json({ ok: true, alreadyVerified: true, order: publicOrder(order) });
  }

  /* Step 1: the signature Razorpay signed with our key secret. A forged
   * callback cannot produce it, which is why nothing is written before it. */
  const expected = await hmacHex(keys.keySecret, `${rzpOrderId}|${paymentId}`);
  if (!safeEqual(expected, signature)) {
    await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
      .bind(ref, nowIso(), 'signature_rejected', 'A payment callback failed signature verification and was refused').run();
    return fail('That payment could not be verified, so the order is not marked paid.', 400);
  }

  /* Step 2: Razorpay's own record of the payment. The signature proves it came
   * from Razorpay; this proves what it actually is: the right order, the right
   * amount, and a status that means money moved. */
  let payment;
  try {
    payment = await razorpayFetch(env, `/payments/${encodeURIComponent(paymentId)}`);
  } catch (err) {
    await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
      .bind(ref, nowIso(), 'verify_error', `Razorpay payment lookup failed: ${err.message}`).run();
    return fail('Razorpay could not be reached to confirm the payment. Nothing has been marked paid.', 502);
  }

  if (payment.order_id !== rzpOrderId) return fail('That payment belongs to a different Razorpay order.', 409);
  if (Number(payment.amount) !== order.row.total * 100) {
    await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
      .bind(ref, nowIso(), 'amount_mismatch', `Payment amount ${payment.amount} paise does not match the order total ${order.row.total * 100} paise`).run();
    return fail('The amount paid does not match this order, so it is not marked paid.', 409);
  }

  const paidStatus = payment.status === 'captured' ? 'paid' : payment.status === 'authorized' ? 'authorized' : 'failed';
  const ts = nowIso();
  await db.prepare(
    'UPDATE orders SET status = ?, rzp_payment_id = ?, rzp_signature = ?, rzp_payment_status = ?, payment_method = ?, paid_at = ?, updated_at = ? WHERE id = ?'
  ).bind(paidStatus, paymentId, signature, payment.status, text(payment.method, 30) || order.row.payment_method, paidStatus === 'paid' ? ts : null, ts, ref).run();
  await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)')
    .bind(ref, ts, 'payment_verified', `Razorpay payment ${paymentId} verified, status ${payment.status}, amount ${payment.amount} paise`).run();

  const updated = await loadOrder(db, ref, token);
  return json({ ok: paidStatus !== 'failed', order: publicOrder(updated) });
}

async function handleGetOrder(request, env, url) {
  const ref = text(url.searchParams.get('ref'), 40);
  const token = text(url.searchParams.get('token'), 80);
  if (!ref || !token) return fail('An order reference and its link token are needed.', 400);
  const db = env.ORDERS_DB;
  await ensureSchema(db);
  const order = await loadOrder(db, ref, token);
  if (!order) return fail('No order matches that reference and link.', 404);
  return json({ ok: true, order: publicOrder(order) });
}

async function handleWebhook(request, env) {
  /* Razorpay's webhook is the record of truth for money. The browser callback
   * in handleVerify gives the shopper an immediate answer, but if they pay and
   * close the tab that callback never fires. This path does not depend on the
   * browser at all: Razorpay calls it, the signature proves the call is theirs,
   * and the row is written from it. A delivery Razorpay retries is idempotent
   * here: the paid transition only applies to a row that is not already paid,
   * so a retry cannot double-record or double-count an order. */
  const secret = env && env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return fail('Webhooks are not configured.', 503);

  const raw = await request.text();
  const signature = request.headers.get('x-razorpay-signature') || '';
  const expected = await hmacHex(secret, raw);
  if (!safeEqual(expected, signature)) return fail('Bad webhook signature.', 400);

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (e) {
    return fail('Bad webhook body.');
  }

  const event = payload && payload.event;
  const entity = (payload && payload.payload && payload.payload.payment && payload.payload.payment.entity) || null;
  if (!entity || !entity.order_id) return json({ ok: true, ignored: true });

  const db = env.ORDERS_DB;
  await ensureSchema(db);
  const row = await db.prepare('SELECT id, total, status FROM orders WHERE rzp_order_id = ?').bind(entity.order_id).first();
  if (!row) return json({ ok: true, ignored: true });

  const ts = nowIso();
  const eventRow = (type, detail) =>
    db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)').bind(row.id, ts, type, detail);

  /* Money that does not match the order is never accepted, whichever path it
   * arrives by. */
  if (Number(entity.amount) !== row.total * 100) {
    await eventRow('webhook_amount_mismatch', `Webhook ${event}: payment ${entity.id} amount ${entity.amount} paise does not match the order total ${row.total * 100} paise`).run();
    return json({ ok: false, error: 'amount_mismatch' }, 409);
  }

  const captured = event === 'payment.captured' && entity.status === 'captured';
  const authorised = event === 'payment.authorized' && entity.status === 'authorized';
  const failed = event === 'payment.failed';

  if (captured) {
    const res = await db
      .prepare(`UPDATE orders SET status = 'paid', rzp_payment_id = ?, rzp_payment_status = ?, payment_method = ?, paid_at = ?, updated_at = ? WHERE id = ? AND paid_at IS NULL`)
      .bind(entity.id, entity.status, text(entity.method, 30), ts, ts, row.id)
      .run();
    const changed = (res && res.meta && res.meta.changes) || 0;
    if (changed) await eventRow('webhook_payment_captured', `Razorpay webhook: payment ${entity.id} captured, order marked paid`).run();
    return json({ ok: true, alreadyPaid: !changed });
  }

  if (authorised) {
    const res = await db
      .prepare(`UPDATE orders SET status = 'authorized', rzp_payment_id = ?, rzp_payment_status = ?, payment_method = ?, updated_at = ? WHERE id = ? AND status NOT IN ('paid','authorized','cancelled')`)
      .bind(entity.id, entity.status, text(entity.method, 30), ts, row.id)
      .run();
    const changed = (res && res.meta && res.meta.changes) || 0;
    if (changed) await eventRow('webhook_payment_authorized', `Razorpay webhook: payment ${entity.id} authorised, capture pending`).run();
    return json({ ok: true, alreadyRecorded: !changed });
  }

  if (failed) {
    const res = await db
      .prepare(`UPDATE orders SET status = 'failed', rzp_payment_status = ?, updated_at = ? WHERE id = ? AND status NOT IN ('paid','authorized','cancelled')`)
      .bind(entity.status, ts, row.id)
      .run();
    const changed = (res && res.meta && res.meta.changes) || 0;
    if (changed) await eventRow('webhook_payment_failed', `Razorpay webhook: payment ${entity.id} failed`).run();
    return json({ ok: true, alreadyRecorded: !changed });
  }

  return json({ ok: true, ignored: true });
}

/* ---------------- contact ---------------- */
const TOPICS = ['question', 'order', 'complaint', 'trade'];
async function handleContact(request, env) {
  let body;
  try { body = await request.json(); } catch (e) { return fail('Expected a JSON body.'); }
  body = body || {};
  // A field people cannot see. Only a script fills it in.
  if (text(body.website, 20)) return json({ ok: true });
  const name = text(body.name, 120), email = text(body.email, 160), message = text(body.message, 2000);
  const topic = TOPICS.includes(body.topic) ? body.topic : 'question';
  if (name.length < 2) return fail('Add your name so we know who to answer.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('That email address does not look right.');
  if (message.length < 10) return fail('Tell us a little more, at least a sentence.');
  const db = env.ORDERS_DB;
  await ensureSchema(db);
  if (await tooMany(request, db, 'message', 5)) return fail('That is several messages in an hour. We have them, and will reply by email.', 429);
  const hourAgo = new Date(Date.now() - 3600e3).toISOString();
  const recent = await db.prepare('SELECT COUNT(*) AS c FROM messages WHERE created_at > ?').bind(hourAgo).first();
  if (recent && recent.c >= 300) return fail('The inbox is busy right now. Try again in an hour.', 429);
  await db.prepare('INSERT INTO messages (created_at, topic, name, email, order_ref, body) VALUES (?,?,?,?,?,?)')
    .bind(nowIso(), topic, name, email, text(body.order, 40) || null, message).run();
  return json({ ok: true });
}

/* ---------------- orders desk (owner only) ---------------- */
/* Called by the business workspace after it has verified the session. It is not
 * reachable from the public router below. */
export async function ordersDesk(env) {
  const db = env.ORDERS_DB;
  await ensureSchema(db);
  /* Orders to work on come first and cannot be pushed off the list by unpaid
   * ones. Four reads however many orders there are: a query per order would hit
   * Cloudflare's per-request limit within a couple of dozen. */
  const rank = "CASE WHEN status IN ('paid','authorized','cod_placed') THEN 0 ELSE 1 END";
  const page = `SELECT id FROM orders ORDER BY ${rank}, created_at DESC LIMIT 200`;
  const all = async (sql) => (await db.prepare(sql).all()).results || [];
  const rows = await all(`SELECT * FROM orders ORDER BY ${rank}, created_at DESC LIMIT 200`);
  const items = await all(`SELECT * FROM order_items WHERE order_id IN (${page}) ORDER BY id`);
  const addresses = await all(`SELECT * FROM order_addresses WHERE order_id IN (${page})`);
  const events = await all(`SELECT * FROM order_events WHERE order_id IN (${page}) ORDER BY id`);
  const count = await db.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('awaiting_payment','failed') THEN 1 ELSE 0 END) AS unpaid FROM orders").first();
  const by = (list) => list.reduce((m, x) => { (m[x.order_id] = m[x.order_id] || []).push(x); return m; }, {});
  const I = by(items), A = by(addresses), E = by(events);
  const orders = rows.map((row) => {
    const o = { row, items: I[row.id] || [], address: (A[row.id] || [])[0] || null, events: E[row.id] || [] };
    return { ...publicOrder(o), customer: { name: row.customer_name, email: row.email, phone: row.phone }, shipTo: o.address };
  });
  const messages = (await db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 100').all()).results || [];
  return { ok: true, stages: STAGES, total: count.total, unpaid: count.unpaid || 0, orders, messages };
}

export async function ordersDeskUpdate(env, body) {
  const db = env.ORDERS_DB;
  await ensureSchema(db);
  if (body && body.message) {
    await db.prepare('UPDATE messages SET status = ? WHERE id = ?').bind(body.done ? 'done' : 'open', Number(body.message)).run();
    return { ok: true };
  }
  const ref = text(body && body.ref, 40), stage = text(body && body.stage, 20);
  const say = (type, detail) => db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)').bind(ref, nowIso(), type, detail).run();
  if (body && body.cancel) {
    const o = await loadOrder(db, ref, null);
    if (!o) return { ok: false, error: 'No such order.' };
    if (o.row.status === 'cancelled') return { ok: true };
    if (['dispatched', 'delivered', 'returned'].includes(stageOf(o.events))) return { ok: false, error: 'That order has already left. Record it as returned instead.' };
    if (o.row.status === 'authorized') return { ok: false, error: 'That payment is authorised but not captured. Release or capture it in Razorpay first.' };
    await db.prepare("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?").bind(nowIso(), ref).run();
    await say('cancelled', o.row.paid_at ? 'Cancelled by the workshop, refund due' : 'Cancelled by the workshop');
    return { ok: true };
  }
  if (body && body.refunded) {
    const r = await db.prepare("UPDATE orders SET rzp_payment_status = 'refunded', updated_at = ? WHERE id = ? AND status = 'cancelled' AND paid_at IS NOT NULL").bind(nowIso(), ref).run();
    if (!r.meta || !r.meta.changes) return { ok: false, error: 'Only a cancelled order that was paid can be refunded.' };
    await say('refunded', 'Refund sent');
    return { ok: true };
  }
  if (!STAGES.includes(stage)) return { ok: false, error: 'Unknown stage.' };
  const row = await db.prepare('SELECT status FROM orders WHERE id = ?').bind(ref).first();
  if (!row) return { ok: false, error: 'No such order.' };
  // Nothing is made on an unpaid order. Cash orders are the one exception.
  if (!['paid', 'cod_placed'].includes(row.status)) return { ok: false, error: 'That order is not paid, so it cannot move.' };
  const note = text(body && body.note, 120);
  await db.prepare('INSERT INTO order_events (order_id, ts, type, detail) VALUES (?,?,?,?)').bind(ref, nowIso(), 'stage', stage + (note ? ' · ' + note : '')).run();
  return { ok: true };
}

/* ---------------- router ---------------- */
export async function handleStorefrontApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.slice((site.base + '/api').length).replace(/\/+$/, '') || '/';

  if (!env || !env.ORDERS_DB) return fail('The order store is not connected to this deployment.', 503);

  if (path === '/config' && request.method === 'GET') return handleConfig(env);
  if (path === '/contact' && request.method === 'POST') return handleContact(request, env);
  if (path === '/order' && request.method === 'POST') return handleCreateOrder(request, env);
  if (path === '/order/verify' && request.method === 'POST') return handleVerify(request, env);
  if (path === '/order' && request.method === 'GET') return handleGetOrder(request, env, url);
  if (path === '/razorpay/webhook' && request.method === 'POST') return handleWebhook(request, env);

  return fail('Not found.', 404);
}
