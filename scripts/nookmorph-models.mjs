#!/usr/bin/env node
/* Renders the still of every design's 3D model, assembled and apart, plus the
 * scenes phones show in place of the live stage. Same model code as the live
 * viewer, so a still can never show something the viewer does not.
 *
 * Run after changing viewer.mjs, measures.mjs or a finish:
 *   node scripts/nookmorph-models.mjs [SKU ...]   */
import { chromium } from 'playwright';
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { products } from '../d2c-storefront-src/data.mjs';
import { bundleViewer } from './nookmorph-bundle.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'd2c-storefront-src/models');
await mkdir(out, { recursive: true });
const only = process.argv.slice(2);
const js = await bundleViewer();
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const makePage = async () => {
const page = await browser.newPage({ viewport: { width: 800, height: 680 } });
page.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await page.route('http://models.test/**', (r) => r.fulfill(r.request().url().endsWith('.js') ? { contentType: 'text/javascript', body: js } : { contentType: 'text/html', body: '<body style="margin:0"><div id="a" style="width:640px;height:544px"></div>' }));
await page.goto('http://models.test/');
return page; };
const jobs = [];
const shot = (o) => (page) => page.evaluate(async (o) => {
  const { mount } = await import('/viewer.js');
  const el = document.getElementById('a'); el.style.width = o.w + 'px'; el.style.height = o.h + 'px';
  const v = mount(el, { ...o, capture: true, reduced: true });
  v.set({ ...o.set, now: true }); const d = v.snap(); v.dispose(); return d;
}, { w: 640, h: 544, ...o });
const save = async (name, data, q = 74) => writeFile(join(out, name + '.webp'), await sharp(Buffer.from(data.split(',')[1], 'base64')).webp({ quality: q, alphaQuality: 80 }).toBuffer());
const base = (p) => ({ form: p.form, method: p.method, dims: p.dims, finish: p.finishes[0].hex, clear: p.clear, shadow: 0.26 });

for (const p of products) {
  if (only.length && !only.includes(p.sku)) continue;
  jobs.push([p.sku, shot({ ...base(p), set: {} })]);
  jobs.push([p.sku + '-x', shot({ ...base(p), zoom: 0.92, set: { explode: 1, yaw: -0.4 } })]);
}
if (!only.length || only.includes('scenes')) {
  const p = products[0], s = { ...base(p), dims: { w: 450, d: 500, h: 60 }, w: 900, h: 760, holder: true, shadow: 0.42 };
  jobs.push(['scene-1', shot({ ...s, set: { show: 0, holder: 1, marks: 1 } })]);
  jobs.push(['scene-2', shot({ ...s, set: { explode: 1, holder: 1 } })]);
  jobs.push(['scene-3', shot({ ...s, set: { build: 0.55, holder: 0 } })]);
  jobs.push(['scene-4', shot({ ...s, set: { marks: 1, holder: 0, pitch: 1.1 } })]);
  jobs.push(['scene-5', shot({ ...s, set: { holder: 1 } })]);
}
// Four pages at once: software rendering is slow, one page at a time slower.
await Promise.all([0, 1, 2, 3].map(async () => { const page = await makePage(); for (let j; (j = jobs.shift());) await save(j[0], await j[1](page)); }));
await browser.close();
