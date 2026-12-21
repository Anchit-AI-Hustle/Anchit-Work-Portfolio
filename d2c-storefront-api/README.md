# NOOKMORPH order API

Runs inside the site's Cloudflare Worker on `/d2c-storefront/api/*` (see `worker.js`
and the `run_worker_first` list in `wrangler.jsonc`). It is the only place an order
is priced, created, or marked paid.

## What it guarantees

- **Prices come from the server.** Every amount is recomputed from
  `d2c-storefront-src/data.mjs`, the same catalogue the pages are built from. A
  tampered cart changes nothing.
- **A payment is never trusted from the browser.** An order is marked paid only
  after the Razorpay signature verifies **and** Razorpay's own payment record shows
  that order, that amount and a captured status.
- **Razorpay's webhook is the record of truth.** The browser callback gives the
  shopper an immediate answer; the webhook is what makes the record true if the tab
  closes. A duplicate delivery is idempotent: the paid transition only applies to a
  row that is not already paid.
- **Authorised is not paid.** A payment that is only authorised is recorded as
  `authorized`, never as money received.
- **No invented state.** Every status written is one the system observed.

## Storage

D1 database `nookmorph-orders`, binding `ORDERS_DB`. Tables: `orders`,
`order_items`, `order_addresses`, `order_events`. The schema is created by the
handler on first use, so a deploy needs no migration step.

## Configuration

Worker secrets (Cloudflare dashboard → Workers & Pages → anchit-work-portfolio →
Production → Settings → Runtime variables and secrets):

| Secret | Meaning |
| --- | --- |
| `RAZORPAY_KEY_ID` | Key ID from the Razorpay merchant dashboard. Mode is derived from its prefix: `rzp_test_…` is test, `rzp_live_…` is live. |
| `RAZORPAY_KEY_SECRET` | The matching Key Secret. |
| `RAZORPAY_WEBHOOK_SECRET` | The secret the webhook endpoint verifies `X-Razorpay-Signature` against. |

Switching from test to live is a change of these values, not a change of code.

## Webhook

Register this URL in the Razorpay dashboard (Settings → Webhooks) with the same
secret as `RAZORPAY_WEBHOOK_SECRET`:

```
https://anchit-tandon.com/d2c-storefront/api/razorpay/webhook
```

Events used: `payment.captured`, `payment.authorized`, `payment.failed`. Anything
else is acknowledged and ignored.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/config` | Public key id, mode, COD limits. Never the secret. |
| POST | `/order` | Price the cart server-side, write the order, open the Razorpay order. |
| POST | `/order/verify` | Signature check, then Razorpay's payment record, then mark paid. |
| GET | `/order?ref=&token=` | The order as the server holds it, for the status page. |
| POST | `/razorpay/webhook` | Authoritative payment state from Razorpay. |

## Tests

`node scripts/nookmorph-orders-test.mjs` (also `npm run test:orders`) runs the real
handler against SQLite behind a D1-shaped shim with Razorpay's HTTP API stubbed:
server-side pricing, a forged signature, an amount mismatch, the paid path, an
idempotent retry, cash on delivery, the webhook path including a duplicate
delivery, and authorised-but-not-captured.
