#!/usr/bin/env node
/*
 * Portal builds: one self-contained zip per game for the web game portals that
 * pay from ads (CrazyGames, Poki, GameDistribution), plus a plain build with no
 * ad SDK for anywhere else that takes an HTML5 zip.
 *
 *   npm run build:portals
 *   node scripts/build-portals.mjs --portal=crazygames --games=kart-mela,nitro-goal
 *   node scripts/build-portals.mjs --gd-ids=kart-mela:<game id>,nitro-goal:<game id>
 *
 * Output: dist-portals/<portal>/<slug>/ (the files) and dist-portals/<portal>/<slug>.zip,
 * plus dist-portals/REPORT.md with sizes and file counts per build.
 *
 * Each package:
 *   - index.html at the zip root (portals open index.html), every '/games/...'
 *     path made relative so the game runs from whatever folder the portal serves
 *     it from. Module imports become relative to the module, every other path
 *     relative to the page.
 *   - only the shared 3D models, textures and HDRIs the game's own code names,
 *     with a catalog trimmed to match, so a small game is not a 70 MB download.
 *   - the portal's SDK, loaded before the game. The shared shell
 *     (games/shared/arcade.js, createPortalHooks) asks for an ad only at a
 *     natural break, before a round, with the sound off and input ignored.
 *   - nothing that points back at this site: no canonical or share tags, no
 *     links to other games, no share links, no online boards, no web fonts.
 *   - no third-party names: the "inspired by" credit stays on the site's games
 *     page, not in a portal listing or package.
 *
 * GameDistribution needs a game id from its dashboard in the package. Pass it
 * with --gd-ids, or edit portal-config.js inside the folder before zipping.
 */
import { promises as fs, existsSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAMES = join(ROOT, 'games');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  return m ? [m[1], m[2] == null ? true : m[2]] : [a, true];
}));

export const PORTALS = {
  crazygames: {
    title: 'CrazyGames',
    head: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
    // docs.crazygames.com/requirements/technical: initial download <= 50 MB, total <= 250 MB, <= 1500 files.
    limits: { mb: 50, files: 1500 },
  },
  poki: {
    title: 'Poki',
    head: '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',
    limits: { mb: 50, files: 1500 },
  },
  gamedistribution: {
    title: 'GameDistribution',
    head: null, // built per game: GD_OPTIONS must carry the game id before the SDK loads
    limits: { mb: 50, files: 1500 },
  },
  plain: {
    title: 'Plain (no ad SDK)',
    head: '',
    limits: { mb: 50, files: 1500 },
  },
};

const OUT = join(ROOT, typeof args.out === 'string' ? args.out : 'dist-portals');

const list = (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : null);

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p));
    else out.push(p);
  }
  return out;
}

export async function allGames() {
  const out = [];
  for (const e of await fs.readdir(GAMES, { withFileTypes: true })) {
    if (!e.isDirectory() || ['shared', 'vendor', 'assets'].includes(e.name)) continue;
    if (existsSync(join(GAMES, e.name, 'index.html'))) out.push(e.name);
  }
  return out.sort();
}

let esbuild = null;
async function minify(code, isModule) {
  if (!esbuild) esbuild = await import('esbuild');
  return (await esbuild.transform(code, { minify: true, charset: 'utf8', legalComments: 'none', format: isModule ? 'esm' : undefined, target: 'es2022', loader: 'js' })).code;
}

const isModuleSrc = (code) => /^\s*(import|export)\b|\bimport\s*[\w*{]|\bexport\s+(const|function|default|\{|let|class|async)/m.test(code);

// Every quoted string and template-literal chunk in (comment-free) code.
function literals(code) {
  const out = new Set();
  const re = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(code))) {
    const v = m[1] ?? m[2] ?? m[3] ?? '';
    if (m[3] != null) v.split(/\$\{[^}]*\}/).forEach((x) => out.add(x));
    else out.add(v);
  }
  return out;
}

// Which catalog entries a game's code names, by exact name, a "pack/" prefix or
// a bare pack id joined to a name at run time.
export function pickAssets(catalog, lits, usesEnvironment) {
  const names = { assets: new Set(), textures: new Set(), hdri: new Set() };
  const packs = new Set(Object.keys(catalog.packs || {}));
  const prefixes = [...lits].filter((l) => /^[a-z0-9-]+\//.test(l));
  const barePacks = [...lits].filter((l) => packs.has(l));
  for (const n of Object.keys(catalog.assets || {})) {
    const pack = n.split('/')[0];
    if (lits.has(n) || barePacks.includes(pack) || prefixes.some((p) => p.length > 3 && n.startsWith(p) && p !== n)) names.assets.add(n);
  }
  for (const n of Object.keys(catalog.textures || {})) if (lits.has(n)) names.textures.add(n);
  for (const n of Object.keys(catalog.hdri || {})) if (lits.has(n)) names.hdri.add(n);
  if (usesEnvironment && catalog.hdri && catalog.hdri.day) names.hdri.add('day');
  return names;
}

function filesOf(entry) {
  const out = [];
  const visit = (v) => {
    if (typeof v === 'string') { if (v.startsWith('/games/assets/')) out.push(v); }
    else if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === 'object') Object.values(v).forEach(visit);
  };
  visit(entry);
  return out;
}

// '/games/...' made relative. Module specifiers resolve against the module's
// own URL, every other string (fetch, loaders, script src) against the page.
export function relink(code, zipPath) {
  const dir = posix.dirname(zipPath);
  const rel = (target) => {
    let r = posix.relative(dir, target);
    if (!r.startsWith('.')) r = './' + r;
    return r;
  };
  code = code.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])\/games\/([^"']+)\2/g, (_, kw, q, rest) => kw + q + rel('games/' + rest) + q);
  code = code.replace(/(["'`])\/games\//g, '$1./games/');
  return code;
}

function pageHtml(src, slug, portal, gdId) {
  let h = src;
  h = h.replace(/\s*<link rel="canonical"[^>]*>/g, '')
    .replace(/\s*<meta (property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/g, '')
    .replace(/\s*<link rel="(icon|apple-touch-icon|preconnect)"[^>]*>/g, '')
    .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '')
    .replace(/\s+data-inspired="[^"]*"/g, '');
  h = h.replace(/<title>([^<|]+?)\s*(\|[^<]*)?<\/title>/, (_, t) => '<title>' + t.trim() + '</title>');
  h = h.replace(/(["'])\/games\//g, '$1./games/');
  let sdk = PORTALS[portal].head;
  if (portal === 'gamedistribution') {
    sdk = '<script src="./portal-config.js"></script>\n  <script>\n' +
      '    window.GD_OPTIONS = { gameId: window.GD_GAME_ID || "", onEvent: function (event) { if (window.__arcadePortalEvent) window.__arcadePortalEvent(event.name); } };\n' +
      '    (function (d, s, id) { var js, fjs = d.getElementsByTagName(s)[0]; if (d.getElementById(id)) return; js = d.createElement(s); js.id = id; js.src = "https://html5.api.gamedistribution.com/main.min.js"; fjs.parentNode.insertBefore(js, fjs); }(document, "script", "gamedistribution-jssdk"));\n' +
      '  </script>';
  }
  const head = '\n  <script>window.ARCADE_PORTAL = ' + JSON.stringify(portal) + '; window.ARCADE_NET_BASE = "off";</script>' +
    (sdk ? '\n  ' + sdk : '') +
    '\n  <style>:root{--font-display:Georgia,"Iowan Old Style","Times New Roman",serif;--font-body:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--font-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}</style>';
  h = h.replace(/<meta name="viewport"[^>]*>/, (m) => m + head);
  return h;
}

async function writeFile(p, data) {
  await fs.mkdir(dirname(p), { recursive: true });
  await fs.writeFile(p, data);
}

export async function buildGame(slug, portal, opts = {}) {
  const out = join(opts.out || OUT, portal, slug);
  await fs.rm(out, { recursive: true, force: true });
  const catalog = JSON.parse(await fs.readFile(join(GAMES, 'assets', 'catalog.json'), 'utf8'));

  // Code: the game's folder, the shared shell and libraries, three.js.
  const gameFiles = (await walk(join(GAMES, slug))).filter((f) => !f.endsWith('/index.html'));
  const shared = (await walk(join(GAMES, 'shared'))).filter((f) => /\.(js|css)$/.test(f));
  const vendor = await walk(join(GAMES, 'vendor'));
  const lits = new Set();
  let usesEnvironment = false;
  let bytes = 0;
  let count = 0;
  const put = async (zipPath, data) => { await writeFile(join(out, zipPath), data); bytes += Buffer.byteLength(data); count++; };

  for (const f of [...gameFiles, ...shared, ...vendor]) {
    const zipPath = relative(ROOT, f).split('\\').join('/');
    if (f.endsWith('.js') && !f.includes('/games/vendor/')) {
      const src = await fs.readFile(f, 'utf8');
      const mod = isModuleSrc(src);
      let code = await minify(src, mod);
      if (f.includes(`/games/${slug}/`) || f.includes('/games/shared/')) {
        if (f.includes(`/games/${slug}/`)) {
          literals(code).forEach((l) => lits.add(l));
          if (/\.environment\(/.test(code)) usesEnvironment = true;
        }
      }
      code = relink(code, zipPath);
      await put(zipPath, code);
    } else if (f.endsWith('.css')) {
      await put(zipPath, (await fs.readFile(f, 'utf8')).replace(/url\((["']?)\/games\//g, (_, q) => 'url(' + q + posix.relative(posix.dirname(zipPath), 'games') + '/'));
    } else if (f.endsWith('.js')) {
      await put(zipPath, relink(await fs.readFile(f, 'utf8'), zipPath));
    } else {
      await put(zipPath, await fs.readFile(f));
    }
  }

  // Shared modules this game imports also name assets (people, props): scan the
  // shared files the game's code reaches.
  const sharedUsed = new Set();
  const reach = async (file) => {
    const code = await fs.readFile(file, 'utf8');
    for (const m of code.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)["']\/games\/shared\/([\w.-]+\.js)["']/g)) {
      if (sharedUsed.has(m[1])) continue;
      sharedUsed.add(m[1]);
      await reach(join(GAMES, 'shared', m[1]));
    }
  };
  for (const f of gameFiles.filter((x) => x.endsWith('.js'))) await reach(f);
  for (const name of sharedUsed) {
    if (name === 'assets.js') continue; // the loader's own doc names every pack as an example
    const code = await minify(await fs.readFile(join(GAMES, 'shared', name), 'utf8'), true);
    literals(code).forEach((l) => lits.add(l));
  }

  // Assets: only what this game names, and a catalog that lists just those.
  const picked = pickAssets(catalog, lits, usesEnvironment && sharedUsed.has('assets.js'));
  const files = new Set();
  const trimmed = { ...catalog, assets: {}, textures: {}, hdri: {} };
  for (const k of ['assets', 'textures', 'hdri']) {
    for (const n of picked[k]) { trimmed[k][n] = catalog[k][n]; filesOf(catalog[k][n]).forEach((p) => files.add(p)); }
  }
  if (sharedUsed.has('assets.js')) {
    await put('games/assets/catalog.json', JSON.stringify(trimmed).replace(/"\/games\//g, '"./games/'));
    const credits = join(GAMES, 'assets', 'CREDITS.md');
    if (existsSync(credits)) await put('games/assets/CREDITS.md', await fs.readFile(credits));
    for (const p of files) {
      const src = join(ROOT, p.slice(1));
      if (existsSync(src)) await put(p.slice(1), await fs.readFile(src));
      // A model's textures sit beside it (glTF with external images): carry the folder's images.
      if (/\.gltf$/.test(p)) {
        for (const f of await walk(dirname(src))) if (/\.(png|jpg|jpeg|webp|bin)$/.test(f)) await put(relative(ROOT, f), await fs.readFile(f));
      }
    }
  }

  const gdId = (opts.gdIds || {})[slug] || '';
  if (portal === 'gamedistribution') {
    await put('portal-config.js', '/* Paste this game\'s id from the GameDistribution dashboard. */\nwindow.GD_GAME_ID = ' + JSON.stringify(gdId) + ';\n');
  }
  await put('index.html', pageHtml(await fs.readFile(join(GAMES, slug, 'index.html'), 'utf8'), slug, portal, gdId));

  if (opts.zip !== false) {
    const zip = out + '.zip';
    await fs.rm(zip, { force: true });
    execFileSync('zip', ['-q', '-r', '-X', zip, '.'], { cwd: out });
  }
  return { slug, portal, bytes, count, assets: picked.assets.size, hdri: [...picked.hdri], textures: [...picked.textures], gdId: !!gdId };
}

async function main() {
  const portals = list(args.portal) || Object.keys(PORTALS);
  for (const p of portals) if (!PORTALS[p]) throw new Error('unknown portal ' + p + ' (one of ' + Object.keys(PORTALS).join(', ') + ')');
  const games = list(args.games) || await allGames();
  const gdIds = Object.fromEntries((list(args['gd-ids']) || []).map((kv) => kv.split(':')));
  const rows = [];
  let bad = 0;
  for (const portal of portals) {
    for (const slug of games) {
      const r = await buildGame(slug, portal, { gdIds, zip: !args['no-zip'] });
      const mb = r.bytes / 1048576;
      const lim = PORTALS[portal].limits;
      const over = mb > lim.mb || r.count > lim.files;
      if (over) bad++;
      rows.push(`| ${portal} | ${slug} | ${mb.toFixed(1)} MB | ${r.count} | ${r.assets} | ${r.hdri.join(' ') || '-'} | ${over ? 'OVER LIMIT' : 'ok'}${portal === 'gamedistribution' && !r.gdId ? ', game id to add' : ''} |`);
      console.log(`  ${portal.padEnd(16)} ${slug.padEnd(16)} ${mb.toFixed(1).padStart(5)} MB  ${String(r.count).padStart(4)} files  ${r.assets} models`);
    }
  }
  const report = '# Portal builds\n\n| Portal | Game | Size | Files | Models | HDRIs | Status |\n|---|---|---|---|---|---|---|\n' + rows.join('\n') + '\n';
  await writeFile(join(OUT, 'REPORT.md'), report);
  console.log(`[build-portals] ${rows.length} builds in ${relative(ROOT, OUT)}/` + (bad ? `, ${bad} over a portal limit` : ''));
  if (bad) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
