// The portal packages (scripts/build-portals.mjs) run on their own, from a
// folder that is not the site root, with the portal's ad SDK in charge of breaks.
//
// Each package is served from a deep folder (one that itself contains
// "/games/", the trap for any path that is not relative) on a host that is not
// the site. The portal SDKs are replaced by small fakes that record every call
// and play a short "ad". For each game it checks: the menu loads with no failed
// request, no console error and no request to any other host; nothing on the
// page links anywhere; Play starts a round, after an ad break on Poki and
// GameDistribution and straight away on CrazyGames (which shows its own ad
// before the game); the round runs under input; the sound is off during an
// ad; a restart asks the portal for a break (CrazyGames included) and plays on.
//
//   node scripts/build-portals.mjs --no-zip && node scripts/portal-check.js
//   PORTALS=poki GAMES=kart-mela,nitro-goal node scripts/portal-check.js
//   MUT=nobreak  makes the shell skip every break, so the ad checks must fail.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('./_playwright.js');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, process.env.OUT || 'dist-portals');
const MUT = process.env.MUT || '';
const PORTALS = (process.env.PORTALS || 'crazygames,poki,gamedistribution,plain').split(',').filter(Boolean);
const PREFIX = '/cdn/games/1234/build/';

let pass = 0, fail = 0;
const check = (label, ok, detail) => { ok ? pass++ : fail++; console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '   ' + detail : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm', '.md': 'text/plain' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      const u = new URL(req.url, 'http://x');
      const m = /^\/cdn\/games\/1234\/build\/([^/]+)\/([^/]+)\/(.*)$/.exec(u.pathname);
      if (!m) { resp.writeHead(404); resp.end(); return; }
      const file = path.join(DIST, m[1], m[2], decodeURIComponent(m[3] || 'index.html'));
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// Fake SDKs: the calls each portal documents, recorded on window.__portalLog.
const FAKES = {
  crazygames: `window.__portalLog=[];(function(){var L=window.__portalLog;window.CrazyGames={SDK:{init:function(){L.push('init');return Promise.resolve();},game:{gameplayStart:function(){L.push('gameplayStart');},gameplayStop:function(){L.push('gameplayStop');},happytime:function(){L.push('happytime');},loadingStart:function(){},loadingStop:function(){}},ad:{requestAd:function(k,cb){L.push('ad:'+k);window.__stateAtAd=window.__arcade&&window.__arcade.state;window.__adOpenFake=true;setTimeout(function(){cb.adStarted&&cb.adStarted();setTimeout(function(){window.__adSound=window.__arcade&&window.__arcade.sdk&&window.__arcade.sdk.adOpen;window.__adOpenFake=false;cb.adFinished&&cb.adFinished();},500);},50);}}}};})();`,
  poki: `window.__portalLog=[];(function(){var L=window.__portalLog;window.PokiSDK={init:function(){L.push('init');return Promise.resolve();},gameLoadingFinished:function(){L.push('loaded');},gameplayStart:function(){L.push('gameplayStart');},gameplayStop:function(){L.push('gameplayStop');},commercialBreak:function(){L.push('ad:midgame');window.__stateAtAd=window.__arcade&&window.__arcade.state;window.__adOpenFake=true;return new Promise(function(r){setTimeout(function(){window.__adSound=window.__arcade&&window.__arcade.sdk&&window.__arcade.sdk.adOpen;window.__adOpenFake=false;r();},550);});},rewardedBreak:function(){return Promise.resolve(false);}};})();`,
  gamedistribution: `window.__portalLog=window.__portalLog||[];(function(){var L=window.__portalLog;window.gdsdk={showAd:function(){L.push('ad:midgame');window.__stateAtAd=window.__arcade&&window.__arcade.state;window.__adOpenFake=true;var ev=window.GD_OPTIONS&&window.GD_OPTIONS.onEvent;return new Promise(function(r){setTimeout(function(){ev&&ev({name:'SDK_GAME_PAUSE'});setTimeout(function(){window.__adSound=window.__arcade&&window.__arcade.sdk&&window.__arcade.sdk.adOpen;window.__adOpenFake=false;ev&&ev({name:'SDK_GAME_START'});r();},500);},50);});}};L.push('init');})();`,
};
const SDK_URLS = {
  'sdk.crazygames.com': 'crazygames',
  'game-cdn.poki.com': 'poki',
  'html5.api.gamedistribution.com': 'gamedistribution',
};

async function runOne(browser, base, portal, slug) {
  const tag = `${portal} ${slug}`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  const foreign = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('failed: ' + r.url() + ' ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ': ' + r.url()); });
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin === new URL(base).origin) return route.continue();
    const fake = SDK_URLS[u.hostname];
    if (fake && fake === portal) return route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKES[fake] });
    foreign.push(u.hostname);
    return route.abort();
  });
  await page.addInitScript(() => {
    const watch = () => { try { if (window.__adOpenFake && window.__arcade && window.__arcade.state === 'play') window.__playDuringAd = true; } catch (e) { /* page not ready */ } requestAnimationFrame(watch); };
    requestAnimationFrame(watch);
  });
  if (MUT === 'nobreak') await page.addInitScript(() => { Object.defineProperty(window, 'ArcadePortal', { set(v) { v.wantsBreak = () => false; this.__ap = v; }, get() { return this.__ap; } }); });
  await page.goto(base + PREFIX + portal + '/' + slug + '/index.html', { waitUntil: 'load' });
  const booted = await page.waitForFunction(() => window.__arcade && window.__arcade.frame > 5 && window.__arcade.state === 'menu', null, { timeout: 15000 }).then(() => true, () => false);
  check(`${tag} boots to its menu`, booted);
  if (!booted) { check(`${tag} no errors`, false, errors.slice(0, 3).join(' | ')); await ctx.close(); return; }

  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
  check(`${tag} nothing on the page links anywhere`, links.length === 0, links.join(' '));
  const title = await page.title();
  check(`${tag} title is the game's own name`, !/Anchit|Free Browser Game|\|/.test(title), title);

  // Play, the way a player does: the menu's primary button.
  const btn = page.locator('.arc-card .arc-btn.primary').first();
  await btn.click();
  const wantsAd = portal === 'poki' || portal === 'gamedistribution';
  const started = await page.waitForFunction(() => window.__arcade.state === 'play', null, { timeout: 8000 }).then(() => true, () => false);
  const mid = await page.evaluate(() => ({ at: window.__stateAtAd || null, during: !!window.__playDuringAd, log: (window.__portalLog || []).slice() }));
  if (wantsAd) check(`${tag} Play waits for an ad break first`, mid.log.includes('ad:midgame') && mid.at !== 'play' && !mid.during, JSON.stringify(mid));
  else check(`${tag} Play starts at once (no ad before the first round)`, !mid.log.includes('ad:midgame'), JSON.stringify(mid));
  check(`${tag} the round starts`, started);
  if (wantsAd) check(`${tag} the sound was off during the ad`, (await page.evaluate(() => window.__adSound)) === true);

  // Hold some controls, then prove the frame advanced.
  const f0 = await page.evaluate(() => window.__arcade.frame);
  for (const k of ['ArrowUp', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight']) await page.keyboard.down(k);
  await sleep(1500);
  for (const k of ['ArrowUp', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight']) await page.keyboard.up(k);
  const f1 = await page.evaluate(() => window.__arcade.frame);
  check(`${tag} the game runs`, f1 > f0 + 20, `${f0} -> ${f1}`);

  // A restart (Play again, R) is the natural break every portal asks for.
  if (portal !== 'plain') {
    const before = await page.evaluate(() => (window.__portalLog || []).filter((x) => x === 'ad:midgame').length);
    await page.evaluate(() => window.__arcade.restart());
    await page.waitForFunction(() => window.__arcade.state === 'play' && !window.__arcade.sdk.adOpen, null, { timeout: 8000 }).catch(() => {});
    await sleep(800);
    const after = await page.evaluate(() => ({ ads: (window.__portalLog || []).filter((x) => x === 'ad:midgame').length, state: window.__arcade.state, log: window.__portalLog }));
    const during = await page.evaluate(() => !!window.__playDuringAd);
    check(`${tag} a restart asks for an ad break and plays on`, after.ads === before + 1 && after.state === 'play', JSON.stringify(after).slice(0, 200));
    check(`${tag} no round runs while an ad is showing`, !during);
    check(`${tag} the SDK was started and told about play`, after.log.includes('init') && (portal === 'gamedistribution' || after.log.includes('gameplayStart')));
  }
  check(`${tag} no request leaves for another host`, foreign.length === 0, [...new Set(foreign)].join(' '));
  check(`${tag} no errors or failed requests`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const portal of PORTALS) {
      const dir = path.join(DIST, portal);
      if (!fs.existsSync(dir)) { check(`${portal} has a build (run build-portals first)`, false); continue; }
      const all = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'index.html')));
      const games = process.env.GAMES ? process.env.GAMES.split(',').filter((g) => all.includes(g)) : all;
      for (const slug of games) await runOne(browser, base, portal, slug);
    }
  } finally { await browser.close(); srv.close(); }
  console.log(`\n[portal-check] ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
