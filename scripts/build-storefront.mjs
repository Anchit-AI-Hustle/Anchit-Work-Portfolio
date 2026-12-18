#!/usr/bin/env node
/* Builds the NOOKMORPH storefront into d2c-storefront/.
 *
 * Output is plain static HTML: one file per URL, so every product page is real
 * markup with its own title, description, canonical and structured data. The
 * cart, coupons, pincode check and checkout states are client-side, and the
 * pages say so rather than implying a server.
 *
 * Run: node scripts/build-storefront.mjs
 */
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { products, collections, policies } from '../d2c-storefront-src/data.mjs';
import { tile } from '../d2c-storefront-src/drawings.mjs';
import * as R from '../d2c-storefront-src/render.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, 'd2c-storefront');

const files = [];
async function emit(relPath, contents) {
  const full = join(out, relPath);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, contents);
  files.push([relPath, Buffer.byteLength(contents)]);
}

await rm(out, { recursive: true, force: true });

/* Pages. */
await emit('index.html', R.homePage());
await emit('shop/index.html', R.shopPage());
await emit('collections/index.html', R.collectionsPage());
for (const c of collections) {
  await emit(`collections/${c.slug}/index.html`, R.shopPage({ collectionSlug: c.slug }));
}
for (const p of products) {
  await emit(`p/${p.sku}/index.html`, R.productPage(p));
}
await emit('cart/index.html', R.cartPage());
await emit('checkout/index.html', R.checkoutPage());
await emit('order/index.html', R.orderPage());
await emit('wishlist/index.html', R.wishlistPage());
await emit('account/index.html', R.accountPage());
await emit('about/index.html', R.aboutPage());
await emit('faqs/index.html', R.faqsPage());
await emit('contact/index.html', R.contactPage());
for (const key of Object.keys(policies)) {
  await emit(`policies/${key}/index.html`, R.policyPage(key));
}

/* Assets: stylesheet, client, and the catalogue the client filters over. */
const { readFile } = await import('node:fs/promises');
await emit('assets/store.css', await readFile(join(root, 'd2c-storefront-src/store.css'), 'utf8'));
await emit('assets/store.js', await readFile(join(root, 'd2c-storefront-src/client.js'), 'utf8'));

const catalogue = products.map((p) => ({
  sku: p.sku, name: p.name, collection: p.collection, collectionSlug: p.collectionSlug,
  problem: p.problem, problemTag: p.problemTag, problemSlug: p.problemSlug, useCase: p.useCase,
  price: p.price, status: p.status, measure: p.measure, measureLabels: p.measureLabels,
  thumb: tile(p).replace(/\s+/g, ' ')
}));
await emit('assets/catalogue.js', 'window.NM_CATALOGUE=' + JSON.stringify(catalogue).replace(/</g, '\\u003c') + ';');

/* A tiny sitemap of the storefront's own URLs, for the site sitemap to include. */
const urls = ['/d2c-storefront/', '/d2c-storefront/shop/', '/d2c-storefront/collections/', '/d2c-storefront/about/', '/d2c-storefront/faqs/', '/d2c-storefront/contact/']
  .concat(collections.map((c) => '/d2c-storefront/collections/' + c.slug + '/'))
  .concat(products.map((p) => '/d2c-storefront/p/' + p.sku + '/'))
  .concat(Object.keys(policies).map((k) => '/d2c-storefront/policies/' + k + '/'));
await emit('sitemap-urls.txt', urls.join('\n') + '\n');

const total = files.reduce((s, [, b]) => s + b, 0);
console.log(`storefront: ${files.length} files, ${(total / 1024).toFixed(0)} KB`);
console.log(`  pages: 1 home, 1 shop, ${collections.length} collections, ${products.length} products, ${Object.keys(policies).length} policies, 6 support`);
console.log(`  sitemap urls: ${urls.length}`);
