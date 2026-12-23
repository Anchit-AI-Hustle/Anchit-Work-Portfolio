/* Bundles the storefront's two scripts. Three.js comes from the copy already in
 * this project, so the store loads nothing from another host. */
import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'd2c-storefront-src');
const three = [join(root, 'games/vendor/three/three.module.min.js'), join(root, 'vendor/three/three.module.min.js')].find(existsSync);
const common = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none' };

export async function bundleViewer() {
  const r = await build({ ...common, entryPoints: [join(src, 'viewer.mjs')], format: 'esm', alias: { three }, banner: { js: '/* Includes three.js, MIT licence, (c) three.js authors */' } });
  return r.outputFiles[0].text;
}
export async function bundleClient(define) {
  const r = await build({ ...common, entryPoints: [join(src, 'client.js')], format: 'iife', define });
  return r.outputFiles[0].text;
}
