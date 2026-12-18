// Every game under /games loads, starts, actually plays, and fits the screen,
// on a phone, a tablet and a desktop.
//
// A game that renders its menu and then throws on the first frame of play
// looks fine in a screenshot of the hub. So this does what a player does:
// opens each game, presses Play, holds the controls for a few seconds through
// the keyboard on desktop and through the on-screen stick and pads on touch
// screens, and then reads the game's own state (window.__arcade.debug()) to
// prove something moved. It also pauses and resumes, and checks the canvas is
// not blank, that nothing scrolls sideways, and that the console stayed clean.
//
// Run against a served build:  node scripts/games-check.js
//   BASE=http://127.0.0.1:8099 (default, the CI server)
//   GAMES=gully-champs   one slug, or a comma list
//   VP=tablet            substring of the viewport name (phone, tablet, desktop)
//   MUT=stall  freezes requestAnimationFrame, so "the game advances" must fail.
//   MUT=error  throws inside the first frame of play, so "no errors" must fail.
const { chromium } = require('./_playwright.js');
const sharp = require('sharp');

const BASE = (process.env.BASE || 'http://127.0.0.1:8099').replace(/\/$/, '');
const MUT = process.env.MUT || '';
const RENDERER = process.env.RENDERER || 'auto';
const ALL_GAMES = ['super-over', 'gully-champs', 'turf-kings', 'sultan-bay', 'tiffin-dash', 'sky-thread', 'board-strike', 'fare-run', 'midnight-apex', 'ghat-riders', 'kart-mela', 'rally-cage', 'yard-catch', 'chhat-hopper', 'paint-ops', 'last-ridge', 'nitro-goal', 'court-lights', 'prism-stack', 'pulse-breaker', 'volt-maze', 'hyper-pinball', 'star-raiders', 'mela-pinball', 'laddoo-dash', 'rangoli-drop', 'akash-raiders', 'diya-breaker', 'ring-rajas'];
const GAMES = (process.env.GAMES || ALL_GAMES.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const ALL_VIEWPORTS = [
  { name: 'phone 390', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  { name: 'tablet 820', viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  { name: 'desktop 1440', viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false, deviceScaleFactor: 1 },
];
const VIEWPORTS = ALL_VIEWPORTS.filter((vp) => !process.env.VP || vp.name.includes(process.env.VP));

let pass = 0, fail = 0;
const check = (label, ok, detail) => {
  ok ? pass++ : fail++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '   ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => JSON.stringify(s);

async function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // Third-party font CSS can be blocked by a sandboxed runner; that is the
    // network, not the game.
    if (/fonts\.(googleapis|gstatic)\.com|ERR_NAME_NOT_RESOLVED|ERR_TUNNEL|ERR_PROXY|net::ERR_/.test(t)) return;
    errors.push('console: ' + t);
  });
  // Third-party fonts may be unreachable in CI, but never ignore a broken
  // first-party game script, poster, or stylesheet.
  page.on('requestfailed', (req) => {
    try {
      const u = new URL(req.url());
      if (u.origin === new URL(BASE).origin && u.pathname.startsWith('/games/'))
        errors.push('request failed: ' + u.pathname + ' (' + (req.failure()?.errorText || 'unknown') + ')');
    } catch (e) { /* malformed URL is already a console error */ }
  });
  page.on('response', (res) => {
    try {
      const u = new URL(res.url());
      if (res.status() >= 400 && u.origin === new URL(BASE).origin && u.pathname.startsWith('/games/'))
        errors.push('HTTP ' + res.status() + ': ' + u.pathname);
    } catch (e) { /* ignore invalid URLs */ }
  });
  return errors;
}

async function noSideScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function hub(browser, vp) {
  const ctx = await browser.newContext(vp);
  const page = await ctx.newPage();
  const errors = await watchErrors(page);
  const res = await page.goto(BASE + '/games', { waitUntil: 'load' });
  check(`[${vp.name}] /games answers 200`, res && res.status() === 200, res && String(res.status()));
  const cards = await page.$$eval('[data-slug]', (els) => els.map((e) => e.getAttribute('data-slug')));
  // A game may be tested on its preview page (turf-kings/3d); the hub lists the game itself.
  const listed = GAMES.map((g) => g.split('/')[0]);
  check(`[${vp.name}] hub lists all ${listed.length} games`, listed.every((g) => cards.includes(g)), cards.join(','));
  await page.evaluate(() => new Promise((r) => { let y = 0; const step = () => { y += 600; window.scrollTo(0, y); if (y < document.body.scrollHeight) setTimeout(step, 40); else r(); }; step(); }));
  // Wait for the lazy posters to finish (a busy machine can take more than a moment), then judge them.
  await page.waitForFunction(() => [...document.querySelectorAll('[data-slug] img')].every((i) => i.complete), null, { timeout: 5000 }).catch(() => {});
  const broken = await page.$$eval('[data-slug] img', (imgs) => imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.src));
  check(`[${vp.name}] every poster loads`, broken.length === 0, broken.join(' '));
  check(`[${vp.name}] hub does not scroll sideways`, await noSideScroll(page));
  for (const g of GAMES) {
    const r = await page.request.get(BASE + '/games/' + g);
    if (!(r.status() === 200)) check(`[${vp.name}] /games/${g} answers 200`, false, String(r.status()));
  }
  check(`[${vp.name}] hub console clean`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

async function hold(page, vp, ms) {
  if (!vp.hasTouch) {
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    const end = Date.now() + ms;
    while (Date.now() < end) {
      await page.keyboard.press('Space');
      await sleep(350);
      await page.keyboard.press('KeyJ');
      await sleep(250);
    }
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
    return;
  }

  const stick = await page.$('.arc-stick');
  const stickVisible = stick && await stick.isVisible();
  if (stickVisible) {
    const b = await stick.boundingBox();
    await page.dispatchEvent('.arc-stick', 'pointerdown', {
      pointerId: 11, pointerType: 'touch', isPrimary: true,
      clientX: b.x + b.width * 0.85, clientY: b.y + b.height * 0.2,
    });
  }

  // Never trigger hidden buttons: gesture-mode games must really respond to
  // taps and swipes on the playable canvas, as they do on a phone.
  const pads = [];
  for (const pad of await page.$$('.arc-pad')) if (await pad.isVisible()) pads.push(pad);
  const canvas = page.locator('.arc-stage canvas').first();
  const end = Date.now() + ms;
  let i = 0;
  while (Date.now() < end) {
    if (pads.length) {
      const p = pads[i++ % pads.length];
      await p.dispatchEvent('pointerdown', { pointerId: 20 + i, pointerType: 'touch', isPrimary: !stickVisible });
      await sleep(260);
      await p.dispatchEvent('pointerup', { pointerId: 20 + i, pointerType: 'touch', isPrimary: !stickVisible });
    } else {
      const b = await canvas.boundingBox();
      if (b) {
        const id = 40 + i++, x = b.x + b.width * 0.45, y = b.y + b.height * 0.48;
        const event = { pointerId: id, pointerType: 'touch', isPrimary: !stickVisible };
        await canvas.dispatchEvent('pointerdown', { ...event, clientX: x, clientY: y });
        await sleep(100);
        await canvas.dispatchEvent('pointermove', {
          ...event, clientX: x + b.width * 0.13, clientY: y - b.height * 0.10,
        });
        await sleep(100);
        await canvas.dispatchEvent('pointerup', {
          ...event, clientX: x + b.width * 0.13, clientY: y - b.height * 0.10,
        });
      } else {
        await page.tap('canvas').catch(() => {});
      }
    }
    await sleep(200);
  }
  if (stickVisible) await page.dispatchEvent('.arc-stick', 'pointerup', {
    pointerId: 11, pointerType: 'touch', isPrimary: true,
  });
}

async function game(browser, vp, slug) {
  const ctx = await browser.newContext(vp);
  // Probe the same 2D fallback users need when WebGL2 is unavailable.
  if (RENDERER === '2d') await ctx.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args);
    };
  });
  if (MUT === 'stall') await ctx.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  if (MUT === 'error') await ctx.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => { if (window.__arcade && window.__arcade.state === 'play') throw new Error('mutant'); f(t); });
  });
  const page = await ctx.newPage();
  const errors = await watchErrors(page);
  const tag = `[${vp.name}] ${slug}`;
  const res = await page.goto(BASE + '/games/' + slug, { waitUntil: 'load' });
  check(`${tag} answers 200`, res && res.status() === 200, res && String(res.status()));
  await page.waitForFunction(() => window.__arcade && window.__arcade.frame > 5, null, { timeout: 8000 }).catch(() => {});

  const menu = await page.evaluate(() => {
    const a = window.__arcade; const card = document.querySelector('.arc-card');
    const r = card && card.getBoundingClientRect();
    return a ? { state: a.state, panel: !!card && !card.closest('[hidden]'), fits: !!r && r.left >= -1 && r.right <= innerWidth + 1, w: a.w, h: a.h } : null;
  });
  check(`${tag} shell boots to its menu`, !!menu && menu.state === 'menu' && menu.panel, strip(menu));
  check(`${tag} menu card fits the screen`, !!menu && menu.fits);
  const modes = await page.evaluate(() => Array.from(document.querySelectorAll('.arc-seg')).map((e) => e.getAttribute('data-opt')));
  check(`${tag} menu offers a mode picker`, modes.includes('mode'), modes.join(','));
  // Every mode the menu offers must be one the global board accepts (net/config.js), or that mode's
  // scores would be refused. Same mode key the shell posts under (arcade.js boardMode).
  const offered = await page.evaluate(() => Array.from(document.querySelectorAll('.arc-seg[data-opt="mode"] button[data-v]'))
    .map((b) => String(b.getAttribute('data-v')).toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 16) || 'all'));
  const cfg = NET && NET.gameConfig(slug);
  const refused = cfg ? offered.filter((m) => !NET.modeAllowed(cfg, m)) : offered;
  check(`${tag} every mode can post to the global board`, !!cfg && refused.length === 0, cfg ? 'refused: ' + refused.join(',') : 'not in net/config.js');

  // Pixels as the player sees them: a screenshot of the stage, which works for
  // a 2D canvas and a WebGL one alike (a WebGL canvas has no 2D context to read).
  const shot = await page.locator('.arc-stage canvas').first().screenshot();
  const blank = await sharp(shot).raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => {
    const seen = new Set();
    for (let i = 0; i < data.length; i += info.channels * 97) seen.add((data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | (data[i + 2] >> 4));
    return seen.size;
  });
  check(`${tag} canvas draws a scene behind the menu`, blank > 24, blank + ' colour buckets');

  await page.click('.arc-card .arc-btn.primary');
  await sleep(300);
  const before = await page.evaluate(() => ({ state: window.__arcade.state, frame: window.__arcade.frame, time: window.__arcade.time, dbg: window.__arcade.debug ? window.__arcade.debug() : null }));
  check(`${tag} Play starts the game`, before.state === 'play', before.state);
  const hint = await page.evaluate(() => {
    const el = document.querySelector('.arc-hint');
    return el ? { text: el.textContent.trim(), visible: getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0 } : null;
  });
  check(`${tag} clear live instructions are visible`, !!hint && hint.visible && hint.text.length >= 18, hint && hint.text);
  if (slug === 'laddoo-dash') {
    await page.waitForFunction(() => window.__arcade.debug && window.__arcade.debug().phase === 'play', null, { timeout: 6000 });
    const power = await page.evaluate(() => {
      const a = window.__arcade; const before = a.debug();
      if (a.dev && a.dev.power) a.dev.power();
      return { after: a.debug(), frame: a.frame, time: a.time, before };
    });
    await sleep(350);
    const flowing = await page.evaluate((f) => ({ frame: window.__arcade.frame, time: window.__arcade.time, dbg: window.__arcade.debug() }), power.frame);
    check(`${tag} power-up activates without a movement freeze`, power.after.fright > 0 && power.after.heroStop === 0, JSON.stringify(power.after).slice(0, 160));
    check(`${tag} power-up leaves the render loop flowing`, flowing.frame - power.frame > 8 && flowing.time > power.time, `${flowing.frame - power.frame} frames`);
  }

  const touchShown = await page.evaluate(() => { const t = document.querySelector('.arc-touch'); return !!t && getComputedStyle(t).display !== 'none'; });
  check(`${tag} touch controls ${vp.hasTouch ? 'shown' : 'hidden'}`, touchShown === vp.hasTouch);

  if (!vp.hasTouch) {
    const box = await page.locator('.arc-stage canvas').first().boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.45);
      await page.mouse.down();
      await sleep(180);
      await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.5);
      await page.mouse.up();
    }
  }

  await hold(page, vp, 4000);
  const after = await page.evaluate(() => ({ state: window.__arcade.state, frame: window.__arcade.frame, time: window.__arcade.time, dbg: window.__arcade.debug ? window.__arcade.debug() : null }));
  // Prove the loop is alive, not that it holds 15fps. Gully Champs draws a
  // full street of houses; on a 820×1180 tablet at deviceScaleFactor 2 the
  // GitHub runner lands around 50–57 frames in this window, which used to
  // fail a >60 bar while the game was still ticking. Sky Thread keeps its
  // own round clock on debug().time, so arcade.time can move less than the
  // wall clock even while frames are flowing. MUT=stall still yields 0.
  const frames = after.frame - before.frame;
  const elapsed = (after.time || 0) - (before.time || 0);
  check(`${tag} frames advance during play`, frames > 20, `${frames} frames, ${elapsed.toFixed(2)}s`);
  check(`${tag} game state changes under input`, strip(after.dbg) !== strip(before.dbg), strip(after.dbg).slice(0, 140));

  const ending = after.dbg && (after.dbg.alive === false || after.dbg.phase === 'cut' || after.dbg.phase === 'dead' || after.dbg.phase === 'over');
  if (after.state === 'play' && !ending) {
    await page.keyboard.press('Escape');
    await sleep(150);
    const paused = await page.evaluate(() => window.__arcade.state);
    const t0 = await page.evaluate(() => window.__arcade.time);
    await sleep(400);
    const t1 = await page.evaluate(() => window.__arcade.time);
    check(`${tag} Escape pauses and the clock stops`, paused === 'pause' && t1 === t0, paused);
    await page.click('.arc-card .arc-btn.primary');
    await sleep(150);
    check(`${tag} Resume returns to play`, (await page.evaluate(() => window.__arcade.state)) === 'play');
  }

  check(`${tag} page does not scroll sideways`, await noSideScroll(page));
  check(`${tag} console clean`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

let NET = null;
(async () => {
  NET = await import('../net/config.js');
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      await hub(browser, vp);
      for (const g of GAMES) await game(browser, vp, g);
    }
  } finally {
    await browser.close();
  }
  console.log(`\n  ${pass}/${pass + fail} passed${MUT ? '   (mutant: ' + MUT + ')' : ''}${RENDERER === '2d' ? '   (2D fallback)' : ''}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
