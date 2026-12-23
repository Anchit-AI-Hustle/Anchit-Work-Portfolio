# NOOKMORPH

Made-to-measure home pieces from low-cost workshop methods: 3D printing, laser
cutting, sewing, vinyl, printed cloth and casting. A concept business before its
first order: the designs, prices and costs are proposals, and every page says so.

The storefront is at `d2c.anchit-tandon.com`: 85 designs, live to-size models, bag,
checkout and order tracking. The planning workspace that runs beside it is private:
Google sign-in, allowlisted accounts only, never linked, listed or indexed.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm test` needs one build first, and a browser from `npx playwright install chromium`.

## How it fits together

- `nookmorph.config.mjs`: the address everything else reads.
- `d2c-business-deck/data.mjs`: the catalogue. The shop, the API and the workspace all price from it.
- `d2c-business-deck/operations.mjs`, `engine.js`: production methods, order flow and the money model.
- `d2c-storefront-src/`: pages, styles, the shopper script and the 3D viewer.
- `d2c-storefront-api/`: orders, payments and messages. Prices are always recomputed here.
- `worker.js`: routes the API and the workspace; everything else is a static file.

After changing a shape in `viewer.mjs` or adding a design, run `npm run models` and commit the new stills.

## Go live

1. Cloudflare dashboard, Workers & Pages, Create, import this repository. Build command `npm run build`, deploy command `npx wrangler deploy`. The first deploy creates the domain record and certificate.
2. Google Cloud, Credentials, the existing web client: add the origin `https://d2c.anchit-tandon.com` and the redirect address, which is `origin` + `deck` + `/session` from `nookmorph.config.mjs`.
3. Payments, when wanted: add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` as Worker secrets, and register `https://d2c.anchit-tandon.com/api/razorpay/webhook`. Until then checkout is closed and says so, cash on delivery included.
