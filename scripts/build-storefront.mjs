#!/usr/bin/env node
/* Builds the NOOKMORPH storefront into d2c-storefront/.
 *
 * Output is plain static HTML: one file per URL, so every product page is real
 * markup with its own title, description, canonical and structured data. The
 * bag lives in the browser; orders go to the store's API.
 *
 * Run: node scripts/build-storefront.mjs
 */
import { mkdir, writeFile, rm, readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { products, collections, policies } from '../d2c-storefront-src/data.mjs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { site } from '../nookmorph.config.mjs';
import { bundleClient, bundleViewer } from './nookmorph-bundle.mjs';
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

/* Assets first: the pages carry their fingerprint. */
const src = join(root, 'd2c-storefront-src');
const catalogue = 'window.NM_CATALOGUE=' + JSON.stringify(products.map((p) => ({
  sku: p.sku, name: p.name, collection: p.collection, collectionSlug: p.collectionSlug,
  problem: p.problem, problemTag: p.problemTag, problemSlug: p.problemSlug, useCase: p.useCase,
  price: p.price, status: p.status, form: p.form, method: p.method, tiled: p.tiled, fields: p.fields, finishes: p.finishes
}))).replace(/</g, '\\u003c') + ';';
const css = (await readFile(join(src, 'store.css'), 'utf8')).replaceAll('__BASE__', site.base);
const viewer = await bundleViewer();
const hash = (...x) => createHash('sha256').update(x.join('')).digest('hex').slice(0, 10);
const client = await bundleClient({ __BASE__: JSON.stringify(site.base), __VERSION__: JSON.stringify(hash(viewer)) });
R.version.css = hash(css); R.version.js = hash(client, catalogue);
await emit('assets/store.css', css);
await emit('assets/store.js', client);
await emit('assets/viewer.js', viewer);
await emit('assets/catalogue.js', catalogue);
/* The font file carries its own copyright and OFL licence in its metadata. */
await emit('assets/archivo.woff2', await readFile(join(src, 'fonts/archivo.woff2')));
await emit('assets/icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0f3d33"/><path d="M7 7h8v18H7zM17 7h8v8h-8z" fill="#eaf3e6"/><path d="M17 17h8v8h-8z" fill="#d3ee62"/></svg>');
for (const f of await readdir(join(src, 'models'))) await emit('models/' + f, await readFile(join(src, 'models', f)));
await emit('models/share.jpg', await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#0f3d33' } })
  .composite([{ input: await sharp(join(src, 'models/scene-5.webp')).resize(760, 630, { fit: 'inside' }).png().toBuffer(), gravity: 'centre' }]).jpeg({ quality: 82 }).toBuffer());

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

await emit('404.html', R.notFoundPage());

/* A tiny sitemap of the storefront's own URLs, for the site sitemap to include. */
const urls = [site.base + '/', site.base + '/shop/', site.base + '/collections/', site.base + '/about/', site.base + '/faqs/', site.base + '/contact/']
  .concat(collections.map((c) => site.base + '/collections/' + c.slug + '/'))
  .concat(products.map((p) => site.base + '/p/' + p.sku + '/'))
  .concat(Object.keys(policies).map((k) => site.base + '/policies/' + k + '/'));
await emit('sitemap-urls.txt', urls.join('\n') + '\n');

/* On its own domain the store also owns the files a domain's root needs. */
if (!site.base) {
  await emit('robots.txt', `User-agent: *\nDisallow: /api/\nDisallow: /cart/\nDisallow: /checkout/\nDisallow: /order/\nDisallow: /account/\n\nSitemap: ${site.origin}/sitemap.xml\n`);
  await emit('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `<url><loc>${site.origin}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  await emit('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.razorpay.com; connect-src 'self' https://*.razorpay.com; frame-src https://api.razorpay.com https://checkout.razorpay.com; font-src 'self'; base-uri 'none'; form-action 'self' https://api.razorpay.com; frame-ancestors 'none'

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/models/*
  Cache-Control: public, max-age=86400
`);
}

const total = files.reduce((s, [, b]) => s + b, 0);
console.log(`storefront: ${files.length} files, ${(total / 1024).toFixed(0)} KB`);
console.log(`  pages: 1 home, 1 shop, ${collections.length} collections, ${products.length} products, ${Object.keys(policies).length} policies, 6 support`);
console.log(`  sitemap urls: ${urls.length}`);
