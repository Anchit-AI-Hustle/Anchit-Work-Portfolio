#!/usr/bin/env node
/* Writes the shop and its workspace as a project of their own, for their own
 * domain. One source, two addresses: only nookmorph-standalone/ differs.
 *
 * Run: node scripts/nookmorph-export.mjs <folder> */
import { cp, mkdir, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
if (!process.argv[2]) { console.error('Usage: node scripts/nookmorph-export.mjs <folder>'); process.exit(1); }
const out = resolve(process.argv[2]);
await mkdir(join(out, 'scripts'), { recursive: true });
const skip = (s) => !s.endsWith('d2c-business-deck/page.mjs');
for (const d of ['d2c-business-deck', 'd2c-storefront-src', 'd2c-storefront-api']) await cp(join(root, d), join(out, d), { recursive: true, filter: skip });
for (const f of await readdir(join(root, 'scripts'))) {
  if (/^nookmorph-(?!export)|^build-(d2c-deck|storefront)\.mjs$/.test(f)) await cp(join(root, 'scripts', f), join(out, 'scripts', f));
}
for (const f of ['three.module.min.js', 'three.core.min.js', 'LICENSE.txt', 'VERSION.txt']) await cp(join(root, 'games/vendor/three', f), join(out, 'vendor/three', f));
await cp(join(root, 'nookmorph-standalone'), out, { recursive: true });
console.log('exported to', out);
