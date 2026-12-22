/*
 * Arcade shell, shared by every game under /games.
 *
 * One place for the parts every game needs and none should write twice:
 * the page chrome, a DPR-aware canvas, the frame loop, keyboard plus touch
 * input (a stick and pads that press the same keys), start / pause / game
 * over panels, a tiny Web Audio synth, and a saved best score per game.
 *
 *   const arc = Arcade.create({
 *     slug: 'turf-kings', title: 'Turf Kings', genre: 'Arcade football',
 *     keys: [['WASD / arrows', 'Move'], ['J / Space / click', 'Pass']],
 *     mouse: { steer: 'x', keys: [['Move mouse', 'Aim'], ['Click / hold', 'Action']] },
 *     touch: { stick: true, pads: [{ label: 'Pass', key: 'KeyJ' }] },
 *     start(arc) {}, update(dt, arc) {}, render(ctx, arc) {}
 *   });
 *   arc.menu({ title: 'Turf Kings', html: '<p>...</p>' });
 *
 * window.__arcade is the instance, so a test can read arc.state, arc.frame
 * and whatever the game returns from arc.debug().
 *
 * Every device gets the same game: keyboard and mouse on a laptop, a game
 * controller (Gamepad API: left stick and d-pad move, face buttons press the
 * game's own action keys, Start pauses), and touch on a phone or tablet. The
 * gear button opens Settings, kept per player in localStorage and shared by
 * every game: button size, which side the stick sits, swipe and tilt
 * sensitivity, vibration and motion.
 *
 * Feel: arc.haptic(kind, strength) plays a named pattern ('tap', 'hit',
 * 'heavy', 'success', 'fail', 'boost') on a phone's vibration motor and as
 * controller rumble, honouring Settings > Vibration; arc.buzz(ms) still works
 * and goes the same way. Panels fade and settle in and out rather than cut,
 * Play fades through black, and arc.fade() gives a game the same cut.
 * 3D games can add /games/shared/fx3d.js for bloom, grade, grain, letterbox
 * and an establishing camera move.
 *
 * Global boards: every game that ends a run with arc.over({ score }) also
 * posts it to a worldwide leaderboard (all time, this week, today, per mode,
 * the mode being arc.choices.mode), and its menu and results show the top 10
 * and the player's own rank. The online client /games/shared/net.js is loaded
 * in the background after the menu is up; a run token is asked for when a run
 * starts. With no server (offline, a local copy) nothing shows and nothing
 * waits. A game can opt out with opts.leaderboard = false.
 */
(function () {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: play on */ } },
  };
  // Seeded random, so a city or a fixture can be rebuilt identically.
  const rng = (seed) => {
    let a = (seed >>> 0) || 1;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // Player settings, shared by every game. Read once per page, saved on change.
  const PREF_DEF = { size: 'm', hand: 'right', sens: 'med', haptics: 'on', motion: 'auto', graphics: 'auto' };
  const prefs = Object.assign({}, PREF_DEF, store.get('arcade.prefs', {}) || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    help: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  };

  /* ---------------------------------------------------------------- audio */
  function Sfx() {
    let ctx = null, master = null;
    let muted = !!store.get('arcade.muted', false);
    const ensure = () => {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
      return ctx;
    };
    const unlock = () => { const c = ensure(); if (c && c.state === 'suspended') c.resume().catch(() => {}); };
    const tone = (freq, dur, o) => {
      o = o || {};
      const c = ensure(); if (!c || muted) return;
      const t = c.currentTime;
      const osc = c.createOscillator(); const g = c.createGain();
      osc.type = o.type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
      const v = o.vol == null ? 0.18 : o.vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, dur / 4));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(master);
      osc.start(t + (o.delay || 0)); osc.stop(t + dur + (o.delay || 0) + 0.02);
    };
    let noiseBuf = null;
    const noise = (dur, o) => {
      o = o || {};
      const c = ensure(); if (!c || muted) return;
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const f = c.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.frequency.value = o.freq || 1200;
      const g = c.createGain(); const v = o.vol == null ? 0.2 : o.vol;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t); src.stop(t + dur + 0.02);
    };
    // A held, adjustable tone for engines and crowds. set(freq, vol) every frame.
    const hum = (type) => {
      const c = ensure(); if (!c) return { set() {}, stop() {} };
      const osc = c.createOscillator(); const g = c.createGain(); const f = c.createBiquadFilter();
      osc.type = type || 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
      osc.connect(f); f.connect(g); g.connect(master); osc.start();
      let dead = false;
      return {
        set(freq, vol) {
          if (dead) return;
          const t = c.currentTime;
          osc.frequency.setTargetAtTime(Math.max(20, freq), t, 0.05);
          g.gain.setTargetAtTime(muted ? 0 : clamp(vol, 0, 0.3), t, 0.08);
        },
        stop() { if (dead) return; dead = true; try { g.gain.setTargetAtTime(0, c.currentTime, 0.05); osc.stop(c.currentTime + 0.3); } catch (e) { /* already stopped */ } },
      };
    };
    const suspend = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
    const resume = () => { if (ctx && !muted && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
    return {
      unlock, tone, noise, hum, suspend, resume,
      get muted() { return muted; },
      setMuted(m) { muted = !!m; store.set('arcade.muted', muted); if (master) master.gain.value = muted ? 0 : 0.6; if (muted) suspend(); else resume(); },
    };
  }

  /* ------------------------------------------------------- portal ad SDKs */
  // One hook layer for the web game portals that pay from ads: CrazyGames
  // (SDK v3), Poki and GameDistribution. A portal build (scripts/build-portals.mjs)
  // sets window.ARCADE_PORTAL and loads that portal's SDK; on the site none is
  // set and every hook is a no-op. Ads only run at a natural break (before a
  // round starts or restarts, never mid-play), with the game's sound off and
  // its input ignored until the break ends. Each portal limits how often an ad
  // is actually shown, so asking at every break is what their guides ask for.
  //   CrazyGames: docs.crazygames.com/sdk  (init, game.gameplayStart/Stop,
  //     game.happytime, ad.requestAd('midgame', {adStarted, adFinished, adError}))
  //   Poki: developers.poki.com/guide/sdk-html5  (init, gameLoadingFinished,
  //     gameplayStart/Stop, commercialBreak() -> Promise)
  //   GameDistribution: its HTML5 SDK guide  (GD_OPTIONS.onEvent
  //     SDK_GAME_PAUSE / SDK_GAME_START, gdsdk.showAd())
  function createPortalHooks(sfx, arcRef) {
    const which = () => {
      const named = String(window.ARCADE_PORTAL || '').toLowerCase();
      if (named) return named;
      if (window.CrazyGames && window.CrazyGames.SDK) return 'crazygames';
      return '';
    };
    const cg = () => (window.CrazyGames && window.CrazyGames.SDK) || null;
    const poki = () => window.PokiSDK || null;
    const gd = () => (typeof window.gdsdk !== 'undefined' ? window.gdsdk : null);
    const safe = (fn) => { try { return fn(); } catch (e) { return undefined; } };
    let playing = false;
    let adOpen = false;
    let breaks = 0;
    let ready = Promise.resolve(false);
    let gdResume = null;
    let mutedForAd = false;
    const muteForAd = () => { if (mutedForAd) return; mutedForAd = !sfx.muted; sfx.suspend(); };
    const unmuteAfterAd = () => { if (mutedForAd && !sfx.muted && arcRef && arcRef.state === 'play') sfx.resume(); mutedForAd = false; };
    // GameDistribution reports its ads as events (index.html forwards them here).
    window.__arcadePortalEvent = (name) => {
      if (name === 'SDK_GAME_PAUSE') { adOpen = true; muteForAd(); }
      else if (name === 'SDK_GAME_START') { adOpen = false; unmuteAfterAd(); if (gdResume) { const r = gdResume; gdResume = null; r(); } }
    };
    const hooks = {
      get portal() { return which(); },
      isPortal: () => !!which(),
      get adOpen() { return adOpen; },
      init() {
        const p = which();
        if (p === 'crazygames' && cg() && typeof cg().init === 'function') {
          ready = Promise.resolve(safe(() => cg().init())).then(() => true, () => false);
        } else if (p === 'poki' && poki() && typeof poki().init === 'function') {
          ready = Promise.resolve(safe(() => poki().init())).then(() => { safe(() => poki().gameLoadingFinished()); return true; }, () => { safe(() => poki().gameLoadingFinished()); return false; });
        } else {
          ready = Promise.resolve(p === 'gamedistribution');
        }
        return ready;
      },
      gameplayStart() {
        if (playing) return;
        playing = true;
        const p = which();
        if (p === 'crazygames') safe(() => cg().game.gameplayStart());
        else if (p === 'poki') safe(() => poki().gameplayStart());
      },
      gameplayStop() {
        if (!playing) return;
        playing = false;
        const p = which();
        if (p === 'crazygames') safe(() => cg().game.gameplayStop());
        else if (p === 'poki') safe(() => poki().gameplayStop());
      },
      happytime() { if (which() === 'crazygames') safe(() => cg().game.happytime()); },
      // Should the next round start wait for a break? Never on the site. On
      // CrazyGames the very first start is left alone (the portal shows its own
      // ad before the game loads); Poki and GameDistribution ask at every start.
      wantsBreak() {
        const p = which();
        if (!p || adOpen) return false;
        if (p === 'crazygames') return !!(arcRef && arcRef.__startedOnce);
        return p === 'poki' || p === 'gamedistribution';
      },
      // A midgame break: resolves when the ad is over, failed or never filled.
      adBreak() {
        const p = which();
        breaks++;
        if (!p || adOpen) return Promise.resolve(false);
        const finish = (shown) => { adOpen = false; unmuteAfterAd(); return shown; };
        return ready.then(() => new Promise((resolve) => {
          let settled = false;
          const done = (shown) => { if (settled) return; settled = true; clearTimeout(guard); resolve(finish(!!shown)); };
          // A break never holds the game forever: if a portal stops answering, play on.
          const guard = setTimeout(() => done(false), 45000);
          if (p === 'crazygames' && cg() && cg().ad && typeof cg().ad.requestAd === 'function') {
            safe(() => cg().ad.requestAd('midgame', {
              adStarted() { adOpen = true; muteForAd(); },
              adFinished() { done(true); },
              adError() { done(false); },
            }));
          } else if (p === 'poki' && poki() && typeof poki().commercialBreak === 'function') {
            adOpen = true; muteForAd();
            Promise.resolve(safe(() => poki().commercialBreak())).then(() => done(true), () => done(false));
          } else if (p === 'gamedistribution' && gd() && typeof gd().showAd === 'function') {
            gdResume = () => done(true);
            const r = safe(() => gd().showAd());
            if (r && typeof r.then === 'function') r.then(() => { if (!adOpen) done(true); }, () => done(false));
            else setTimeout(() => { if (!adOpen) done(false); }, 1500);
          } else {
            done(false);
          }
        }));
      },
      // Kept for callers of the earlier CrazyGames-only hooks.
      requestMidgameAd(cb) {
        cb = cb || {};
        if (!which()) { if (cb.adFinished) cb.adFinished(); return; }
        if (cb.adStarted) cb.adStarted();
        hooks.adBreak().then(() => { if (cb.adFinished) cb.adFinished(); });
      },
      requestRewardedAd(cb) { cb = cb || {}; if (cb.adError) cb.adError('unavailable'); },
      get state() { return { playing, adOpen, portal: which(), slug: arcRef ? arcRef.slug : '' }; },
    };
    window.CrazyGamesHooks = hooks;
    window.ArcadePortal = hooks;
    return hooks;
  }

  /* ---------------------------------------------------------------- input */
  // Keyboard (WASD + arrows + Space), mouse (position + click) and the on-screen
  // stick all write into the same axis / action so a game does not have to care
  // which device the player brought.
  function Input(canvas) {
    const down = new Set(); const hit = new Set();
    const stick = { x: 0, y: 0, active: false };
    const pointer = { x: 0, y: 0, nx: 0.5, ny: 0.5, down: false, pressed: false, released: false, id: null, type: 'mouse', seen: false };
    // Tap-to-play: one finger on the canvas is a tap, a swipe or a drag. A drag
    // can steer (dragSteer 'x' or 'xy') like a stick that appears under the
    // thumb; a tilt of the phone can steer too (tiltSteer). Read with
    // input.tap() / input.swipe() (one frame each) and input.gesture (live).
    const gesture = { active: false, sx: 0, sy: 0, x: 0, y: 0, dx: 0, dy: 0, t0: 0, type: '' };
    const tilt = { x: 0, y: 0, active: false };
    // A game controller's left stick / d-pad, written each frame by the shell.
    const pad = { x: 0, y: 0, active: false };
    let tapped = null, swiped = null;
    // How far a drag travels for full lock, and how far a phone tilts for it.
    // Settings > Sensitivity moves both.
    let DRAG_R = 56, TILT_D = 28;
    const AXIS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'] };
    const any = (list) => list.some((k) => down.has(k));
    const api = {
      down: (...codes) => codes.some((c) => down.has(c)),
      hit: (...codes) => codes.some((c) => hit.has(c)),
      press(code) { if (!down.has(code)) hit.add(code); down.add(code); },
      release(code) { down.delete(code); },
      // Primary action: Space, J, Enter, or a click / tap on the canvas.
      action() { return api.down('Space', 'KeyJ') || pointer.down; },
      actionHit() { return api.hit('Space', 'KeyJ', 'Enter', 'NumpadEnter') || pointer.pressed; },
      axis() {
        let x = (any(AXIS.right) ? 1 : 0) - (any(AXIS.left) ? 1 : 0);
        let y = (any(AXIS.down) ? 1 : 0) - (any(AXIS.up) ? 1 : 0);
        if (stick.active) { x += stick.x; y += stick.y; }
        if (api.dragSteer && gesture.active && gesture.type !== 'mouse') {
          x += clamp(gesture.dx / DRAG_R, -1, 1);
          if (api.dragSteer === 'xy') y += clamp(gesture.dy / DRAG_R, -1, 1);
        }
        if (api.tiltSteer && tilt.active) { x += tilt.x; if (api.tiltSteer === 'xy') y += tilt.y; }
        if (pad.active) { x += pad.x; y += pad.y; }
        const keyed = x !== 0 || y !== 0 || stick.active || gesture.active || pad.active || (api.tiltSteer && tilt.active);
        const ms = api.mouseSteer;
        if (ms && pointer.seen && !keyed) {
          const ax = pointer.nx * 2 - 1, ay = pointer.ny * 2 - 1;
          if (ms === 'x' || ms === 'xy') x = Math.abs(ax) < 0.04 ? 0 : clamp(ax, -1, 1);
          if (ms === 'y' || ms === 'xy') y = Math.abs(ay) < 0.04 ? 0 : clamp(ay, -1, 1);
        }
        const m = Math.hypot(x, y);
        if (m > 1) { x /= m; y /= m; }
        return { x, y };
      },
      stick, pointer, gesture, tilt, pad, mouseSteer: false, dragSteer: false, tiltSteer: false,
      setSens(level) {
        DRAG_R = level === 'high' ? 38 : level === 'low' ? 80 : 56;
        TILT_D = level === 'high' ? 18 : level === 'low' ? 38 : 28;
      },
      get dragRadius() { return DRAG_R; },
      tap() { return tapped; },
      swipe() { return swiped; },
      clear() {
        down.clear(); hit.clear();
        stick.x = stick.y = 0; stick.active = false;
        pointer.down = false; pointer.pressed = false; pointer.released = false;
        // Drop mouseSteer ghosts so pause/resume does not keep yanking the axis.
        pointer.seen = false; pointer.nx = 0.5; pointer.ny = 0.5;
        gesture.active = false; gesture.dx = gesture.dy = 0; tapped = swiped = null;
      },
      endFrame() { hit.clear(); pointer.pressed = false; pointer.released = false; tapped = swiped = null; },
    };
    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      return { x, y, nx: r.width ? x / r.width : 0.5, ny: r.height ? y / r.height : 0.5 };
    };
    const apply = (e, extra) => {
      const p = local(e);
      pointer.x = p.x; pointer.y = p.y; pointer.nx = p.nx; pointer.ny = p.ny;
      pointer.type = e.pointerType || 'mouse'; pointer.seen = true;
      if (extra) extra();
    };
    const now = () => (window.performance ? performance.now() : Date.now());
    canvas.addEventListener('pointerdown', (e) => {
      apply(e, () => { pointer.down = true; pointer.pressed = true; pointer.id = e.pointerId; });
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
      if (!gesture.active) {
        gesture.active = true; gesture.type = pointer.type; gesture.t0 = now();
        gesture.sx = gesture.x = pointer.x; gesture.sy = gesture.y = pointer.y; gesture.dx = gesture.dy = 0; gesture.id = e.pointerId;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      // A second finger must not hijack the first finger's drag or aim.
      if (pointer.down && pointer.id !== null && e.pointerId !== pointer.id) return;
      apply(e);
      if (gesture.active && e.pointerId === gesture.id) {
        gesture.x = pointer.x; gesture.y = pointer.y; gesture.dx = gesture.x - gesture.sx; gesture.dy = gesture.y - gesture.sy;
      }
    });
    const endGesture = (e) => {
      if (!gesture.active || (e && e.pointerId != null && gesture.id != null && e.pointerId !== gesture.id)) return;
      const ms = Math.max(1, now() - gesture.t0), dist = Math.hypot(gesture.dx, gesture.dy);
      const r = canvas.getBoundingClientRect();
      const at = { x: gesture.x, y: gesture.y, nx: r.width ? gesture.x / r.width : 0.5, ny: r.height ? gesture.y / r.height : 0.5, ms };
      if (e && e.type === 'pointercancel') { /* no gesture */ }
      else if (dist < 14 && ms < 350) tapped = at;
      else if (dist >= 36 && ms < 500) {
        const ax = Math.abs(gesture.dx), ay = Math.abs(gesture.dy);
        swiped = Object.assign(at, {
          dir: ax > ay ? (gesture.dx > 0 ? 'right' : 'left') : (gesture.dy > 0 ? 'down' : 'up'),
          dx: gesture.dx, dy: gesture.dy, angle: Math.atan2(gesture.dy, gesture.dx),
          power: clamp(dist / ms / 2.2, 0.2, 1),
          x0: gesture.sx, y0: gesture.sy, nx0: r.width ? gesture.sx / r.width : 0.5, ny0: r.height ? gesture.sy / r.height : 0.5,
        });
      }
      gesture.active = false; gesture.dx = gesture.dy = 0; gesture.id = null;
    };
    canvas.addEventListener('pointerup', endGesture);
    canvas.addEventListener('pointercancel', endGesture);
    // Phone tilt, landscape aware: x = left/right lean, y = forward/back lean.
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let lr = e.gamma, fb = e.beta - 35;
      if (ang === 90) { lr = e.beta; fb = -e.gamma - 35; } else if (ang === -90 || ang === 270) { lr = -e.beta; fb = e.gamma - 35; }
      tilt.x = clamp(lr / TILT_D, -1, 1); tilt.y = clamp(fb / TILT_D, -1, 1);
      if (Math.abs(tilt.x) < 0.06) tilt.x = 0;
      tilt.active = true;
    });
    const up = (e) => { if (pointer.id !== null && e.pointerId !== pointer.id) return; if (pointer.down) pointer.released = true; pointer.down = false; pointer.id = null; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    return api;
  }

  /* ---------------------------------------------------------------- shell */
  const GAME_DISPLAY_NAMES = {
    "super-over":"Six Shot Showdown",
    "rangoli-drop":"Rangoli Rush",
    "sultan-bay":"City Hustle",
    "last-ridge":"Ridgefront Strike Ops",
    "midnight-apex":"Midnight Drift",
    "ghat-riders":"Ghatline Moto",
    "turf-kings":"Goal Rush Arena",
    "tiffin-dash":"Lunch Rush Run",
    "akash-raiders":"Starfighter Akash",
    "laddoo-dash":"Laddoo Maze",
    "paint-ops":"Paintball Rivals",
    "kart-mela":"Kart Mela Grand Prix",
    "nitro-goal":"Rocket Goal League",
    "court-lights":"Hoops After Dark",
    "gully-champs":"Street Cricket Rivals",
    "chhat-hopper":"Rooftop Run",
    "mela-pinball":"Mela Pinball Mania",
    "diya-breaker":"Diya Smash",
    "board-strike":"Carrom Clash",
    "sky-thread":"Kite Clash",
    "fare-run":"Auto Rickshaw Rush",
    "rally-cage":"Rooftop Rally",
    "yard-catch":"Backyard Catch",
    "ring-rajas":"Ring Rumble India",
    "prism-stack":"Prism Stack",
    "pulse-breaker":"Pulse Breaker",
    "volt-maze":"Volt Maze",
    "hyper-pinball":"Hyper Pinball",
    "star-raiders":"Star Raiders"
  };

  function create(opts) {
    opts = opts || {};
    const slug = opts.slug || 'game';
    opts.title = GAME_DISPLAY_NAMES[slug] || opts.title || 'Game';
    const sysReduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const reducedMotion = prefs.motion === 'reduced' || (prefs.motion !== 'full' && sysReduced);

    // A portal build (scripts/build-portals.mjs) runs inside the portal's own
    // page: no links back to this site, no share links and no global boards.
    const onPortal = !!String(window.ARCADE_PORTAL || '');
    // Chrome
    document.body.classList.add('arcade');
    if (onPortal) document.body.classList.add('arc-portal');
    const app = document.createElement('div');
    app.className = 'arc-app';
    app.innerHTML =
      '<header class="arc-bar">' +
        (onPortal ? '' : '<a class="arc-back" href="/games" aria-label="All games">' + ICON.back + '<span>Games</span></a>') +
        '<div class="arc-title"><b>' + esc(opts.title || 'Game') + '</b>' + (opts.genre ? '<span>' + esc(opts.genre) + '</span>' : '') + '</div>' +
        '<div class="arc-tools">' +
          '<button class="arc-tool" type="button" data-arc="help" aria-label="How to play and controls">' + ICON.help + '</button>' +
          '<button class="arc-tool" type="button" data-arc="pause" aria-label="Pause">' + ICON.pause + '</button>' +
          '<button class="arc-tool" type="button" data-arc="sound" aria-label="Sound"></button>' +
          '<button class="arc-tool" type="button" data-arc="settings" aria-label="Settings">' + ICON.gear + '</button>' +
          '<button class="arc-tool" type="button" data-arc="full" aria-label="Full screen">' + ICON.full + '</button>' +
        '</div>' +
      '</header>' +
      '<main class="arc-stage">' +
        '<canvas aria-label="' + esc(opts.title || 'Game') + ' play area" role="img"></canvas>' +
        (opts.three ? '<canvas class="arc-hud" aria-hidden="true"></canvas>' : '') +
        '<div class="arc-float" aria-hidden="true"><i></i></div>' +
        '<div class="arc-hint"></div>' +
        '<div class="arc-veil" aria-hidden="true"></div>' +
        '<div class="arc-toast" role="status" aria-live="polite"></div>' +
        '<div class="arc-touch"></div>' +
        '<div class="arc-panel" hidden><div class="arc-card" role="dialog" aria-modal="true"></div></div>' +
      '</main>';
    document.body.prepend(app);

    const stage = app.querySelector('.arc-stage');
    const canvas = app.querySelector('canvas');
    // 3D games (opts.three) draw the world with WebGL on `canvas` and their HUD
    // on a transparent 2D overlay; ctx is always the 2D surface a game draws on.
    const hud = opts.three ? app.querySelector('.arc-hud') : null;
    const ctx = (hud || canvas).getContext('2d');
    const floatEl = app.querySelector('.arc-float');
    const panel = app.querySelector('.arc-panel');
    const card = app.querySelector('.arc-card');
    const toastEl = app.querySelector('.arc-toast');
    const veilEl = app.querySelector('.arc-veil');
    const hintEl = app.querySelector('.arc-hint');
    const touchEl = app.querySelector('.arc-touch');
    const btnHelp = app.querySelector('[data-arc="help"]');
    const btnPause = app.querySelector('[data-arc="pause"]');
    const btnSound = app.querySelector('[data-arc="sound"]');
    const btnFull = app.querySelector('[data-arc="full"]');
    const btnSettings = app.querySelector('[data-arc="settings"]');
    const input = Input(canvas);
    const mouseOpts = opts.mouse === true ? {} : (opts.mouse || null);
    if (mouseOpts) {
      input.mouseSteer = mouseOpts.steer || false;
      canvas.style.cursor = mouseOpts.cursor || 'crosshair';
    }
    const sfx = Sfx();
    const challengeRaw = (() => { try { return new URLSearchParams(window.location.search).get('challenge'); } catch (e) { return null; } })();
    const challengeNum = challengeRaw != null && challengeRaw !== '' && Number.isFinite(Number(challengeRaw)) ? Number(challengeRaw) : null;

    // Shared lightweight particle pool (hard-capped to prevent GC/frame spikes).
    const particles = [];
    const MAX_PARTICLES = 64;
    const burst = (x, y, color, count, o) => {
      if (reducedMotion && !(o && o.force)) return;
      o = o || {};
      const room = MAX_PARTICLES - particles.length;
      if (room <= 0) return;
      const n = Math.min(room, Math.min(48, count || 14));
      const colors = Array.isArray(color) ? color : [color || '#FFB736', '#FF6940', '#FBF5EC'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (o.speed || 180) * (0.35 + Math.random() * 0.9);
        particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (o.lift || 60),
          r: (o.size || 3.5) * (0.6 + Math.random() * 0.8),
          c: colors[i % colors.length],
          life: (o.life || 0.55) * (0.7 + Math.random() * 0.6),
          age: 0,
          g: o.gravity == null ? 360 : o.gravity,
        });
      }
    };

    const arc = {
      slug, opts, canvas, ctx, input, sfx, stage, app,
      hud, three: !!opts.three,
      state: 'menu', w: 0, h: 0, dpr: 1, time: 0, frame: 0, reducedMotion,
      choices: {}, debug: null, prefs, inputMode: 'keyboard', device: 'desktop', gamepad: false,
      challengeScore: challengeNum,
      burst, clamp, lerp, rng, store, esc,
    };
    const sdk = createPortalHooks(sfx, arc);
    arc.sdk = sdk;
    sdk.init();
    // Shared safe zone so in-game HUD never sits under the stick and pads.
    arc.hudPad = () => {
      const touch = !!arc.touchMode;
      const gest = touch && arc.touchStyle !== 'pads' && !!opts.gestures;
      return { top: 12, left: 12, right: 12, bottom: touch ? (gest ? 64 : 188) : 52, touch };
    };

    /* sizing */
    let dprCeiling = 1.5;
    let avgDt = 1 / 60, slowFrames = 0, dprDropped = false;
    const fit = () => {
      const r = stage.getBoundingClientRect();
      const area = Math.max(1, r.width * r.height);
      const MAX_PX = 1.6e6;
      let dpr = Math.min(window.devicePixelRatio || 1, dprCeiling);
      if (area * dpr * dpr > MAX_PX) dpr = Math.max(1, Math.sqrt(MAX_PX / area));
      const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
      const target = hud || canvas;
      const bw = Math.round(nw * dpr), bh = Math.round(nh * dpr);
      const changed = arc.w !== nw || arc.h !== nh || arc.dpr !== dpr || target.width !== bw || target.height !== bh;
      arc.w = nw; arc.h = nh; arc.dpr = dpr;
      if (!changed) return;
      if (target.width !== bw) target.width = bw;
      if (target.height !== bh) target.height = bh;
      if (opts.resize) opts.resize(arc);
    };
    if (opts.three) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (arc.state === 'play') arc.pause();
        arc.toast('Graphics paused, tap Resume', 'Display reset', 2600);
      });
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage); else window.addEventListener('resize', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    fit();

    /* touch */
    const isCoarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    // phone / tablet / desktop, from the pointer and the short side of the screen.
    const shortSide = Math.min(screen.width || 9999, screen.height || 9999);
    arc.device = isCoarse ? (shortSide < 600 ? 'phone' : 'tablet') : 'desktop';
    app.classList.add('dev-' + arc.device);
    const autoHint = () => {
      const k = (opts.keys || []).slice(0, 3);
      return k.map((r) => r[0] + ': ' + r[1]).join('   |   ');
    };
    const paintHint = () => {
      const g = arc.touchMode && opts.gestures && arc.touchStyle !== 'pads' && arc.state === 'play';
      const h = g ? (opts.gestures.hint || '') : arc.touchMode ? (opts.touchHint || 'Stick to move, pads to act') : (opts.hint || autoHint());
      hintEl.textContent = h;
    };
    const setTouch = (on) => {
      if (arc.touchMode === !!on) return;
      app.classList.toggle('touch', !!on); arc.touchMode = !!on;
      if (on) arc.inputMode = 'touch';
      // A tablet with a keyboard or a laptop with a touch screen: the controls
      // follow whatever the player last used, and the open panel's legend too.
      if (arc.state === 'play' || arc.state === 'pause') applyTouchStyle();
      paintHint();
    };
    arc.touchMode = null; setTouch(isCoarse);
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') setTouch(true);
      else if (e.pointerType === 'mouse') { arc.inputMode = 'mouse'; if (!isCoarse) setTouch(false); }
    }, { passive: true });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && arc.touchMode && !isCoarse) { arc.inputMode = 'mouse'; setTouch(false); }
    }, { passive: true });
    window.addEventListener('keydown', () => { arc.inputMode = 'keyboard'; if (arc.touchMode && !isCoarse) setTouch(false); });
    const t = opts.touch || {};
    if (t.stick) {
      const s = document.createElement('div'); s.className = 'arc-stick'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<i></i>'; touchEl.appendChild(s);
      const knob = s.firstChild; let pid = null;
      const move = (e) => {
        const r = s.getBoundingClientRect(); const R = r.width / 2 - 10;
        let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const m = Math.hypot(dx, dy); if (m > R) { dx = dx / m * R; dy = dy / m * R; }
        input.stick.x = dx / R; input.stick.y = dy / R; input.stick.active = true;
        knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      };
      const end = () => { pid = null; input.stick.x = input.stick.y = 0; input.stick.active = false; knob.style.transform = ''; };
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { s.setPointerCapture(pid); } catch (err) { /* synthetic */ } move(e); sfx.unlock(); });
      s.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
      s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); s.addEventListener('lostpointercapture', end);
    }
    const pads = document.createElement('div'); pads.className = 'arc-pads'; touchEl.appendChild(pads);
    let padList = [];
    arc.setPads = (list) => {
      padList = (list || []).slice();
      pads.innerHTML = '';
      (list || []).forEach((p) => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'arc-pad' + (p.big ? ' big' : '') + (p.hot ? ' hot' : '') + (p.keep ? ' keep' : '');
        b.textContent = p.label; b.setAttribute('aria-label', p.label);
        const on = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } input.press(p.key); b.classList.add('on'); sfx.unlock(); arc.buzz(8); };
        const off = () => { input.release(p.key); b.classList.remove('on'); };
        b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
        pads.appendChild(b);
      });
    };
    arc.setPads(t.pads);
    // Games that steer with left / right halves of the screen can hide the stick.
    arc.showStick = (on) => { const s = touchEl.querySelector('.arc-stick'); if (s) s.style.display = on ? '' : 'none'; };

    /* keyboard */
    const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].concat(opts.gameKeys || []));
    window.addEventListener('keydown', (e) => {
      sfx.unlock();
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (arc.state === 'play') { arc.pause(); e.preventDefault(); return; }
        if (arc.state === 'pause') { arc.resume(); e.preventDefault(); return; }
      }
      if (panelOpen() && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        const primary = card.querySelector('.arc-btn.primary');
        if (primary && document.activeElement && document.activeElement.tagName !== 'BUTTON') { primary.click(); e.preventDefault(); }
        return;
      }
      if (arc.state === 'over' && (e.code === 'KeyR' || e.code === 'Space')) {
        arc.restart();
        e.preventDefault();
        return;
      }
      if (arc.state !== 'play') return;
      if (GAME_KEYS.has(e.code) || /^Key[A-Z]$/.test(e.code) || /^Shift/.test(e.code)) e.preventDefault();
      if (!e.repeat) input.press(e.code);
    });
    window.addEventListener('keyup', (e) => input.release(e.code));
    window.addEventListener('blur', () => { input.clear(); sfx.suspend(); if (arc.state === 'play') arc.pause(); });
    window.addEventListener('focus', () => { if (!sfx.muted && arc.state === 'play') sfx.resume(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { sfx.suspend(); if (arc.state === 'play') arc.pause(); }
      else if (!sfx.muted && arc.state === 'play') sfx.resume();
    });

    /* tools */
    const paintSound = () => {
      btnSound.innerHTML = sfx.muted ? ICON.mute : ICON.sound;
      btnSound.setAttribute('aria-label', sfx.muted ? 'Sound off, turn on' : 'Sound on, turn off');
      btnSound.setAttribute('aria-pressed', String(!sfx.muted));
    };
    paintSound();
    btnSound.addEventListener('click', () => { sfx.unlock(); sfx.setMuted(!sfx.muted); paintSound(); if (opts.onMute) opts.onMute(sfx.muted); });
    btnHelp.addEventListener('click', () => { sfx.unlock(); arc.help(); });
    btnPause.addEventListener('click', () => { if (arc.state === 'play') arc.pause(); else if (arc.state === 'pause') arc.resume(); });
    btnSettings.addEventListener('click', () => { sfx.unlock(); arc.settings(); });
    const fsTarget = app;
    if (!(fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen)) btnFull.hidden = true;
    btnFull.addEventListener('click', () => {
      const d = document;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen).call(fsTarget);
    });
    const paintPause = () => {
      btnPause.innerHTML = arc.state === 'pause' ? ICON.play : ICON.pause;
      btnPause.setAttribute('aria-label', arc.state === 'pause' ? 'Resume' : 'Pause');
      btnPause.disabled = !(arc.state === 'play' || arc.state === 'pause');
      // Full-screen play: while a game is being played the top bar floats over the game and fades away when
      // the pointer is still, and the cookie question waits for the next menu, so the game has the whole screen.
      document.documentElement.classList.toggle('arc-playing', arc.state === 'play');
      if (arc.state === 'play') wakeBar(); else { clearTimeout(barTimer); app.classList.remove('bar-idle'); }
    };
    let barTimer = 0;
    const wakeBar = () => {
      app.classList.remove('bar-idle'); clearTimeout(barTimer);
      barTimer = setTimeout(() => { if (arc.state === 'play') app.classList.add('bar-idle'); }, 2600);
    };
    app.addEventListener('mousemove', (e) => { if (arc.state === 'play' && (e.movementX || e.movementY)) wakeBar(); }, { passive: true });
    // on a touch screen a touch near the top brings the bar back (touches elsewhere are play)
    app.addEventListener('touchstart', (e) => { if (arc.state === 'play' && e.touches[0] && e.touches[0].clientY < 72) wakeBar(); }, { passive: true });

    /* panels */
    const keysHtml = () => {
      if (arc.gamepad && !arc.touchMode) {
        const g = padButtons();
        const named = { ArrowUp: 'Up', ArrowDown: 'Down', ShiftLeft: 'Sprint', Space: 'Main action' };
        const fromKeys = (code) => { const k = code.replace(/^Key/, '').replace(/Left$/, ''); const r = (opts.keys || []).find((row) => new RegExp('(^|[ /])' + k + '($|[ /(])', 'i').test(row[0])); return r ? r[1] : null; };
        const name = (code) => { const p = padList.find((x) => x.key === code); return p ? p.label : (fromKeys(code) || named[code] || code.replace(/^Key/, '')); };
        const rows = [['Left stick / D-pad', 'Move']];
        // A button that shares its job with a trigger is listed once: "A / RT".
        const trig = (code) => (code === g[4] ? ' / RT' : '') + (code === g[5] ? ' / LT' : '');
        ['A', 'X', 'B', 'Y'].forEach((n, i) => { if (g[i]) rows.push([n + trig(g[i]), name(g[i])]); });
        if (g[4] && g.slice(0, 4).indexOf(g[4]) < 0) rows.push(['RT', name(g[4])]);
        if (g[5] && g.slice(0, 4).indexOf(g[5]) < 0) rows.push(['LT', name(g[5])]);
        rows.push(['Start', 'Pause']);
        return '<div class="arc-keys">' + rows.map((r) => '<kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span>').join('') + '</div>';
      }
      let k = (opts.keys || []).slice();
      const gstyle = opts.gestures && arc.touchMode && (arc.choices.touchStyle || 'gesture') !== 'pads';
      if (gstyle && opts.gestures.keys) k = opts.gestures.keys.slice();
      else if (arc.touchMode) {
        if (opts.touchKeys && opts.touchKeys.length) k = opts.touchKeys.slice();
        else k.push(['On-screen stick and buttons', 'Move and act on a phone']);
      } else if (mouseOpts && mouseOpts.keys && mouseOpts.keys.length) {
        k = k.concat(mouseOpts.keys);
      }
      if (!k.some((r) => /pause/i.test(r[1] || '') || /^Esc/i.test(r[0] || ''))) k.push(['Esc / P', 'Pause']);
      if (!k.length) return '';
      return '<div class="arc-keys">' + k.map((r) => '<kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span>').join('') + '</div>';
    };
    arc.keysHtml = keysHtml;
    const optionsHtml = (list) => {
      if (!list || !list.length) return '';
      return '<div class="arc-opts">' + list.map((o) => {
        let cur;
        if (o.global) cur = prefs[o.id];
        else {
          if (arc.choices[o.id] == null) arc.choices[o.id] = store.get('arcade.' + slug + '.' + o.id, o.value != null ? o.value : o.choices[0].v);
          if (!o.choices.some((c) => c.v === arc.choices[o.id])) arc.choices[o.id] = o.choices[0].v;
          cur = arc.choices[o.id];
        }
        return '<div><div class="label">' + esc(o.label) + '</div><div class="arc-seg" data-opt="' + esc(o.id) + '" role="group" aria-label="' + esc(o.label) + '">' +
          o.choices.map((c) => '<button type="button" data-v="' + esc(c.v) + '" aria-pressed="' + (cur === c.v) + '">' + esc(c.label) + '</button>').join('') +
          '</div>' + (o.note ? '<div class="note">' + esc(o.note) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    };
    let lastPanel = null, leaveTimer = 0;
    // Panels never cut: a closed panel fades and scales in, an open one swaps
    // its content with a short rise, and a closing one fades out while play
    // resumes underneath. panelOpen() is false while it is fading away.
    const panelOpen = () => !panel.hidden && !panel.classList.contains('fx-leave');
    const showPanel = (kind) => {
      clearTimeout(leaveTimer);
      const wasOpen = panelOpen();
      panel.classList.remove('fx-leave');
      panel.hidden = false;
      panel.classList.toggle('fx-over', kind === 'over');
      if (!wasOpen) {
        panel.classList.add('fx-enter');
        void panel.offsetWidth; // commit the start state so the change below transitions
        panel.classList.remove('fx-enter');
      } else {
        card.classList.remove('fx-swap'); void card.offsetWidth; card.classList.add('fx-swap');
      }
    };
    arc.panel = (p) => {
      p = p || {};
      if (!p.isSettings) lastPanel = p;
      const keysMarkup = p.showKeys
        ? (p.collapseKeys
            ? '<details class="arc-keys-wrap" open><summary>Controls</summary>' + keysHtml() + '</details>'
            : '<div class="arc-controls-box"><div class="arc-section-label">Controls' + (arc.gamepad && !arc.touchMode ? ' (Controller)' : arc.touchMode ? ' (Touch)' : ' (Keyboard & Mouse)') + '</div>' + keysHtml() + '</div>')
        : '';
      card.innerHTML =
        (p.eyebrow ? '<div class="eyebrow">' + esc(p.eyebrow) + '</div>' : '') +
        (p.title ? '<h2>' + p.title + '</h2>' : '') +
        (p.html || '') + optionsHtml(p.options) + keysMarkup +
        '<div class="arc-actions"></div>';
      const actions = card.querySelector('.arc-actions');
      (p.actions || []).forEach((a) => {
        if (a.href && onPortal) return;
        const el = document.createElement(a.href ? 'a' : 'button');
        el.className = 'arc-btn' + (a.primary ? ' primary' : '');
        el.textContent = a.label;
        if (a.href) el.href = a.href; else { el.type = 'button'; el.addEventListener('click', () => { sfx.unlock(); a.on && a.on(); }); }
        actions.appendChild(el);
      });
      card.querySelectorAll('.arc-seg').forEach((seg) => {
        const id = seg.getAttribute('data-opt');
        seg.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return;
          const def = (p.options || []).find((o) => o.id === id);
          const c = def && def.choices.find((x) => String(x.v) === b.getAttribute('data-v'));
          if (!c) return;
          if (def.global) {
            prefs[id] = c.v; store.set('arcade.prefs', prefs); applyPrefs();
            if (id === 'haptics' && c.v === 'on') arc.haptic('hit', 0.8, true);
            if (id === 'graphics' && opts.graphics) { try { opts.graphics(c.v); } catch (err) { console.warn(err); } }
          }
          else { arc.choices[id] = c.v; store.set('arcade.' + slug + '.' + id, c.v); }
          if (id === 'touchStyle' && (arc.state === 'play' || arc.state === 'pause')) applyTouchStyle();
          seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        });
      });
      showPanel(p.kind);
      app.classList.add('panel-open');
      const first = card.querySelector('.arc-btn.primary') || card.querySelector('.arc-btn');
      if (first && !arc.touchMode) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 30);
    };
    arc.hidePanel = (instant) => {
      app.classList.remove('panel-open');
      clearTimeout(leaveTimer);
      if (panel.hidden || instant) {
        panel.hidden = true; panel.classList.remove('fx-over', 'fx-leave', 'fx-enter'); card.innerHTML = '';
      } else {
        // Fade and lift the card away; the stage takes input at once.
        panel.classList.remove('fx-over'); panel.classList.add('fx-leave');
        leaveTimer = setTimeout(() => { panel.hidden = true; panel.classList.remove('fx-leave'); card.innerHTML = ''; }, arc.reducedMotion ? 150 : 240);
      }
      try { canvas.focus && canvas.focus(); } catch (e) { /* ignore */ }
    };
    // A short fade through black: Play, Play again, Restart, or a game's own cut.
    let veilTimer = 0;
    arc.fade = (hold) => {
      clearTimeout(veilTimer);
      veilEl.classList.add('on');
      veilTimer = setTimeout(() => veilEl.classList.remove('on'), hold == null ? 150 : hold);
    };

    arc.touchStyle = 'pads';
    const applyTouchStyle = () => {
      const g = opts.gestures;
      let style = 'pads';
      if (g && arc.touchMode) style = arc.choices.touchStyle || store.get('arcade.' + slug + '.touchStyle', 'gesture') || 'gesture';
      arc.touchStyle = style;
      app.classList.toggle('gestures', style !== 'pads' && !!g && !!arc.touchMode);
      input.dragSteer = style === 'gesture' && g ? (g.drag || false) : false;
      input.tiltSteer = style === 'tilt' ? (g.tilt === true ? 'x' : g.tilt) : false;
      if (style === 'tilt') {
        const D = window.DeviceOrientationEvent;
        // iOS asks once, and only from inside a tap: arc.start runs from the Play tap.
        if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {});
      }
      paintHint();
    };
    // Keep the screen awake while a round runs: a tilt-steered race has no touches to stop a phone dimming.
    let wake = null;
    const keepAwake = (on) => {
      try {
        if (on && !wake && navigator.wakeLock && document.visibilityState === 'visible') {
          wake = 'pending';
          navigator.wakeLock.request('screen').then((w) => { if (arc.state !== 'play') { w.release().catch(() => {}); wake = null; return; } wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); }).catch(() => { wake = null; });
        } else if (!on && wake && wake !== 'pending') { wake.release().catch(() => {}); wake = null; }
      } catch (e) { wake = null; }
    };
    // On a portal a round may wait for an ad break first (see createPortalHooks);
    // on the site this calls straight through, the same tick.
    let breakPending = false;
    arc.start = (startOpts) => {
      if (breakPending || sdk.adOpen) return;
      if (sdk.wantsBreak()) {
        breakPending = true; input.clear();
        // A restart pressed mid-round freezes the round behind the ad.
        if (arc.state === 'play') { arc.state = 'pause'; paintPause(); keepAwake(false); sdk.gameplayStop(); }
        sdk.adBreak().then(() => { breakPending = false; input.clear(); beginRound(startOpts); });
        return;
      }
      beginRound(startOpts);
    };
    const beginRound = (startOpts) => {
      arc.__startedOnce = true;
      const instant = !!(startOpts && startOpts.instant);
      if (!instant) arc.fade(); else { clearTimeout(veilTimer); veilEl.classList.remove('on'); }
      arc.hidePanel(instant); input.clear(); arc.time = 0; arc.state = 'play'; paintPause(); sfx.unlock(); sfx.resume(); keepAwake(true);
      applyTouchStyle();
      store.set('arcade.played.' + slug, (store.get('arcade.played.' + slug, 0) || 0) + 1);
      boardRunStart();
      sdk.gameplayStart();
      if (opts.start) opts.start(arc, arc.choices);
    };
    arc.restart = () => arc.start({ instant: true });
    let savedHowHtml = '';
    const buildHowHtml = (rawHtml) => {
      if (typeof rawHtml === 'string' && rawHtml.trim()) return rawHtml.trim();
      if (opts.how) return '<p>' + esc(opts.how) + '</p>';
      const md = document.querySelector('meta[name="description"]');
      return md && md.content ? '<p>' + esc(md.content.trim()) + '</p>' : '';
    };
    arc.menu = (p) => {
      // Never carry held steering/actions into a new run via the menu.
      input.clear(); arc.state = 'menu'; paintPause(); keepAwake(false); sdk.gameplayStop();
      const f = opts.formatScore || ((v) => v);
      const chHtml = arc.challengeScore != null ? '<div class="arc-challenge">Challenge: beat <b>' + esc(f(arc.challengeScore)) + '</b></div>' : '';
      const m = Object.assign({
        actions: [{ label: 'Play', primary: true, on: () => arc.start({ instant: true }) }],
        showKeys: true,
        collapseKeys: false,
      }, opts.menu || {}, p || {});
      m.title = esc(opts.title);
      if (opts.gestures && arc.touchMode) {
        const ch = [{ v: 'gesture', label: 'Tap & swipe' }];
        if (opts.gestures.tilt) ch.push({ v: 'tilt', label: 'Tilt to steer' });
        ch.push({ v: 'pads', label: 'Stick & buttons' });
        m.options = [{ id: 'touchStyle', label: 'Touch controls', choices: ch, value: 'gesture' }].concat(m.options || []);
      }
      const howContent = buildHowHtml(m.html);
      if (howContent) savedHowHtml = howContent;
      let menuHtml = chHtml;
      if (howContent) {
        menuHtml += '<div class="arc-howto"><div class="arc-section-label">How to play</div>' + howContent + '</div>';
      }
      const best = arc.best();
      if (best != null && !m.noBest) menuHtml += '<div class="stat"><div>Your best<b>' + esc(f(best)) + '</b></div></div>';
      m.html = menuHtml;
      if (!m.actions || !m.actions.length) m.actions = [{ label: 'Play', primary: true, on: () => arc.start({ instant: true }) }];
      m.collapseKeys = false;
      arc.panel(m);
      boardAttach(null);
      if (opts.onMenu) opts.onMenu(arc);
    };
    arc.help = () => {
      const wasPlaying = arc.state === 'play';
      if (wasPlaying) arc.pause();
      const how = savedHowHtml || buildHowHtml(opts.menu && opts.menu.html);
      const back = () => { if (lastPanel) arc.panel(lastPanel); else arc.menu(); };
      arc.panel({
        isSettings: true,
        eyebrow: 'How to play',
        title: esc(opts.title || 'Controls'),
        html: (how ? '<div class="arc-howto">' + how + '</div>' : ''),
        showKeys: true,
        collapseKeys: false,
        actions: [{ label: arc.state === 'pause' ? 'Resume game' : 'Back', primary: true, on: arc.state === 'pause' ? arc.resume : back }],
      });
    };
    arc.pause = () => {
      if (arc.state !== 'play') return;
      arc.state = 'pause'; paintPause(); input.clear(); keepAwake(false); sdk.gameplayStop();
      if (opts.onPause) opts.onPause(arc);
      const extra = opts.pauseHtml ? opts.pauseHtml(arc) : '';
      const how = savedHowHtml || buildHowHtml(opts.menu && opts.menu.html);
      arc.panel({
        eyebrow: 'Paused', title: esc(opts.title || 'Paused'),
        html: extra + (how ? '<div class="arc-howto arc-howto-compact"><div class="arc-section-label">How to play</div>' + how + '</div>' : ''),
        showKeys: true, collapseKeys: false,
        actions: [{ label: 'Resume', primary: true, on: arc.resume }, { label: 'Restart', on: arc.restart }, { label: 'Quit to menu', on: () => arc.menu() }],
      });
    };
    arc.resume = () => { if (arc.state !== 'pause' || breakPending) return; arc.hidePanel(true); input.clear(); arc.state = 'play'; paintPause(); applyTouchStyle(); sfx.resume(); keepAwake(true); sdk.gameplayStart(); if (opts.onResume) opts.onResume(arc); };

    /* settings: one panel for every game, kept per player */
    arc.settings = () => {
      if (arc.state === 'play') arc.pause();
      const touchy = isCoarse || arc.touchMode;
      const o = [];
      if (touchy && opts.gestures) {
        const ch = [{ v: 'gesture', label: 'Tap & swipe' }];
        if (opts.gestures.tilt) ch.push({ v: 'tilt', label: 'Tilt to steer' });
        ch.push({ v: 'pads', label: 'Stick & buttons' });
        o.push({ id: 'touchStyle', label: 'Touch controls', choices: ch, value: 'gesture' });
      }
      if (touchy) {
        o.push({ id: 'size', global: true, label: 'Button size', choices: [{ v: 's', label: 'Small' }, { v: 'm', label: 'Medium' }, { v: 'l', label: 'Large' }] });
        o.push({ id: 'hand', global: true, label: 'Stick on the', choices: [{ v: 'right', label: 'Left' }, { v: 'left', label: 'Right' }], note: 'Buttons sit on the other side.' });
        o.push({ id: 'sens', global: true, label: 'Swipe and tilt sensitivity', choices: [{ v: 'low', label: 'Gentle' }, { v: 'med', label: 'Normal' }, { v: 'high', label: 'Quick' }] });
        if (navigator.vibrate) o.push({ id: 'haptics', global: true, label: arc.gamepad ? 'Vibration and rumble' : 'Vibration', choices: [{ v: 'on', label: 'On' }, { v: 'off', label: 'Off' }] });
      }
      if (!touchy && arc.gamepad) o.push({ id: 'haptics', global: true, label: 'Controller rumble', choices: [{ v: 'on', label: 'On' }, { v: 'off', label: 'Off' }] });
      if (opts.graphics) o.push({ id: 'graphics', global: true, label: 'Graphics', choices: [{ v: 'auto', label: 'Auto' }, { v: 'smooth', label: 'Smoother' }, { v: 'sharp', label: 'Sharper' }], note: 'Auto adjusts detail to keep play smooth. Smoother suits older phones, Sharper suits a fast computer.' });
      o.push({ id: 'motion', global: true, label: 'Motion', choices: [{ v: 'auto', label: 'Match my device' }, { v: 'full', label: 'Full' }, { v: 'reduced', label: 'Reduced' }], note: 'Reduced turns off screen shake and flashes.' });
      const dev = arc.gamepad ? 'a game controller' : arc.touchMode ? (arc.device === 'tablet' ? 'a tablet, by touch' : 'a phone, by touch') : 'keyboard and mouse';
      const back = () => { if (lastPanel) arc.panel(lastPanel); else arc.menu(); };
      arc.panel({
        isSettings: true, eyebrow: 'Settings', title: 'Controls and display',
        html: '<p>Playing with ' + esc(dev) + '. A controller works too: plug one in and press a button. Settings are saved on this device for every game.</p>',
        options: o, showKeys: true,
        actions: [{ label: arc.state === 'pause' ? 'Back to game' : 'Done', primary: true, on: arc.state === 'pause' ? arc.resume : back }].concat(arc.state === 'pause' ? [{ label: 'Pause menu', on: back }] : []),
      });
    };
    const applyPrefs = () => {
      app.classList.toggle('size-s', prefs.size === 's');
      app.classList.toggle('size-l', prefs.size === 'l');
      app.classList.toggle('lefty', prefs.hand === 'left');
      input.setSens(prefs.sens);
      arc.reducedMotion = prefs.motion === 'reduced' || (prefs.motion !== 'full' && sysReduced);
      app.classList.toggle('rm', arc.reducedMotion);
    };
    applyPrefs();
    /* haptics: a phone's vibration motor and a controller's rumble, one call */
    // arc.haptic(kind, strength): kind is 'tap' | 'hit' | 'heavy' | 'success' |
    // 'fail' | 'boost' (or a pattern object), strength 0..1 scales it. Plays
    // during a round and on its results; Settings > Vibration turns it off for
    // every game. A stronger pattern still playing is not cut off by a weaker one.
    let hapticUntil = 0, hapticPri = 0, hapticAt = 0, rumbleTimers = [];
    const activePad = () => {
      if (!navigator.getGamepads) return null;
      try {
        const all = navigator.getGamepads();
        if (gp.index != null && all[gp.index] && all[gp.index].connected) return all[gp.index];
        for (let i = 0; i < all.length; i++) if (all[i] && all[i].connected) return all[i];
      } catch (e) { /* no pads */ }
      return null;
    };
    const rumble = (steps, s) => {
      rumbleTimers.forEach(clearTimeout); rumbleTimers = [];
      const g = activePad(); if (!g) return;
      const act = g.vibrationActuator;
      const legacy = g.hapticActuators && g.hapticActuators[0];
      const play = (dur, strong, weak) => {
        try {
          if (act && act.playEffect) {
            const kind = act.effects && act.effects.indexOf && act.effects.indexOf('dual-rumble') < 0 && act.effects.indexOf('trigger-rumble') >= 0 ? 'trigger-rumble' : 'dual-rumble';
            const params = kind === 'trigger-rumble' ? { duration: dur, leftTrigger: weak, rightTrigger: strong } : { startDelay: 0, duration: dur, strongMagnitude: strong, weakMagnitude: weak };
            const r = act.playEffect(kind, params); if (r && r.catch) r.catch(() => {});
          } else if (legacy && legacy.pulse) {
            const r = legacy.pulse(Math.max(strong, weak), dur); if (r && r.catch) r.catch(() => {});
          }
        } catch (e) { /* no rumble on this pad */ }
      };
      steps.forEach((st) => {
        // A light pattern still has to be felt: magnitudes keep a floor, like the phone pulse lengths do.
        const k = 0.4 + 0.6 * s;
        const go = () => play(Math.round(st[1]), clamp(st[2] * k, 0, 1), clamp(st[3] * k, 0, 1));
        if (st[0] > 0) rumbleTimers.push(setTimeout(go, st[0])); else go();
      });
    };
    // vib: a navigator.vibrate pattern; rumble: [delay ms, duration ms, strong, weak]; pri: what may cut in.
    const HAPTICS = {
      tap: { vib: [12], rumble: [[0, 55, 0.12, 0.35]], pri: 1 },
      hit: { vib: [28], rumble: [[0, 120, 0.5, 0.7]], pri: 2 },
      heavy: { vib: [60, 40, 30], rumble: [[0, 260, 1, 0.85], [300, 150, 0.45, 0.35]], pri: 3 },
      success: { vib: [22, 50, 22, 50, 50], rumble: [[0, 90, 0.35, 0.55], [140, 90, 0.45, 0.65], [290, 240, 0.75, 0.9]], pri: 4 },
      fail: { vib: [90, 70, 150], rumble: [[0, 180, 0.85, 0.35], [260, 300, 0.6, 0.2]], pri: 4 },
      boost: { vib: [10, 25, 10, 25, 35], rumble: [[0, 420, 0.25, 0.8]], pri: 2 },
    };
    arc.haptics = HAPTICS;
    const fireHaptic = (p, s, force, playOnly) => {
      if (prefs.haptics === 'off' || !p) return false;
      if (!force && !(arc.state === 'play' || (!playOnly && arc.state === 'over'))) return false;
      s = clamp(s == null ? 1 : +s || 0, 0, 1);
      if (s <= 0.01) return false;
      const now = window.performance ? performance.now() : Date.now();
      const pri = p.pri || 1;
      if (now < hapticUntil && pri < hapticPri) return false;
      if (now - hapticAt < 45 && pri <= hapticPri) return false;
      // Reduced motion: one gentle pulse instead of a drum roll.
      let vib = (p.vib || []).slice(), steps = (p.rumble || []).slice();
      if (arc.reducedMotion) { vib = vib.slice(0, 1); steps = steps.slice(0, 1); s *= 0.75; }
      let len = 0;
      vib = vib.map((v, i) => (i % 2 ? v : Math.max(4, Math.round(v * (0.45 + 0.55 * s)))));
      vib.forEach((v) => { len += v; });
      steps.forEach((st) => { len = Math.max(len, st[0] + st[1]); });
      hapticAt = now; hapticPri = pri; hapticUntil = now + len;
      if (navigator.vibrate && vib.length && (arc.touchMode || force)) {
        try { navigator.vibrate(vib.length === 1 ? vib[0] : vib); } catch (e) { /* not allowed yet */ }
      }
      if (arc.gamepad && steps.length) rumble(steps, s);
      return true;
    };
    arc.haptic = (kind, strength, force) => fireHaptic(typeof kind === 'object' && kind ? kind : HAPTICS[kind] || HAPTICS.tap, strength, force, false);
    // A short buzz (kept for every game written before arc.haptic). force: play it even before a round (the settings preview).
    arc.buzz = (ms, force) => {
      ms = Math.max(1, +ms || 0);
      const p = { vib: [ms], rumble: [[0, Math.round(ms * 1.6 + 30), clamp(ms / 70, 0.1, 1), clamp(ms / 40, 0.2, 1)]], pri: ms >= 60 ? 3 : ms >= 25 ? 2 : 1 };
      return fireHaptic(p, 1, force, true);
    };
    arc.hapticAge = () => (window.performance ? performance.now() : Date.now()) - hapticAt;

    /* scores */
    const bestKey = 'arcade.best.' + slug;
    arc.best = () => { const b = store.get(bestKey, null); return b && typeof b.score === 'number' && Number.isFinite(b.score) ? b.score : null; };
    arc.record = (score, lowerIsBetter) => {
      const prev = arc.best();
      if (typeof score !== 'number' || !Number.isFinite(score)) return { best: prev, isNew: false, first: false };
      const better = prev == null || (lowerIsBetter ? score < prev : score > prev);
      if (better) store.set(bestKey, { score, at: Date.now() });
      return { best: better ? score : prev, isNew: better && prev != null, first: prev == null };
    };
    arc.shareChallenge = (score) => {
      const url = new URL(window.location.href);
      if (typeof score === 'number' && Number.isFinite(score)) url.searchParams.set('challenge', String(Math.round(score * 100) / 100));
      const f = opts.formatScore || ((v) => v);
      const text = typeof score === 'number' && Number.isFinite(score)
        ? 'Can you beat ' + f(score) + ' in ' + (opts.title || slug) + '?'
        : 'Play ' + (opts.title || slug);
      const shareUrl = url.toString();
      if (navigator.share) {
        navigator.share({ title: opts.title || slug, text, url: shareUrl }).catch(() => {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(() => arc.toast('Challenge link copied!', null, 1800)).catch(() => arc.toast(shareUrl, 'Copy link', 2400));
      } else {
        arc.toast(shareUrl, 'Copy link', 2400);
      }
    };
    arc.over = (o) => {
      o = o || {};
      arc.state = 'over'; paintPause(); input.clear(); keepAwake(false); sdk.gameplayStop();
      if (opts.onOver) opts.onOver(arc);
      let stats = '';
      let challengeHtml = '';
      const posted = typeof o.score === 'number' && isFinite(o.score) ? o.score : null;
      if (posted !== null) {
        const r = arc.record(posted, o.lowerIsBetter);
        const f = opts.formatScore || ((v) => v);
        if (r.isNew) {
          sdk.happytime();
          arc.shake = Math.max(arc.shake, 7);
          burst(arc.w * 0.5, arc.h * 0.42, ['#FFB736', '#FF6940', '#FBF5EC'], 28, { speed: 240, lift: 140 });
        }
        if (arc.challengeScore != null) {
          const won = o.lowerIsBetter ? posted < arc.challengeScore : posted > arc.challengeScore;
          if (won) {
            sdk.happytime();
            burst(arc.w * 0.5, arc.h * 0.35, ['#34D399', '#FFB736', '#FBF5EC'], 24, { speed: 220, lift: 120 });
            challengeHtml = '<div class="arc-challenge won">Challenge beaten: ' + esc(f(arc.challengeScore)) + '</div>';
          } else {
            challengeHtml = '<div class="arc-challenge">Target was ' + esc(f(arc.challengeScore)) + '. Try again.</div>';
          }
        }
        stats = '<div class="stat"><div>' + esc(o.scoreLabel || 'Score') + '<b>' + esc(f(o.score)) + '</b></div><div>Best<b>' + esc(f(r.best)) + '</b></div>' +
          (r.isNew ? '<div class="new">New best<b class="new">&#9733;</b></div>' : '') + '</div>';
      }
      const restartHint = !arc.touchMode ? '<div class="arc-quick-controls">Press R or Space to restart instantly</div>' : '';
      const actions = [{ label: o.again || 'Play again', primary: true, on: arc.restart }];
      if (posted !== null && !onPortal) actions.push({ label: 'Challenge a friend', on: () => arc.shareChallenge(posted) });
      actions.push({ label: 'All games', href: '/games' });
      arc.panel({
        kind: 'over',
        eyebrow: o.eyebrow || 'Game over', title: o.title || 'Game over', html: challengeHtml + (o.html || '') + stats + restartHint,
        actions,
      });
      boardAttach({ score: posted, noSubmit: !!o.noSubmit });
    };

    /* global boards (see the header): all of it async, none of it in the way */
    const boardOn = opts.leaderboard !== false && !onPortal && typeof fetch === 'function';
    const board = { netP: null, runP: null, runMode: null, period: store.get('arcade.lb.period', 'week'), seq: 0, last: null };
    const loadNet = () => {
      if (board.netP) return board.netP;
      board.netP = new Promise((res) => {
        if (window.ArcadeNet) { res(window.ArcadeNet); return; }
        const sc = document.createElement('script');
        sc.src = '/games/shared/net.js'; sc.async = true;
        sc.onload = () => res(window.ArcadeNet || null);
        sc.onerror = () => res(null);
        document.head.appendChild(sc);
      }).then((n) => (n ? n.available().then((up) => (up ? n : null)) : null)).catch(() => null);
      return board.netP;
    };
    const boardMode = () => {
      const m = opts.boardMode ? opts.boardMode(arc) : arc.choices.mode;
      return String(m == null || m === '' ? 'all' : m).toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 16) || 'all';
    };
    const fmtScore = (v) => esc((opts.formatScore || ((x) => x))(v));
    const PERIODS = [['day', 'Today'], ['week', 'This week'], ['all', 'All time']];
    function boardRunStart() {
      board.runP = null;
      if (!boardOn) return;
      const mode = boardMode();
      board.runMode = mode;
      board.runP = loadNet().then((n) => (n ? n.leaderboard.run(slug, mode) : null)).catch(() => null);
    }
    // Add the board to the panel that is open now; `res` is set on a results panel.
    function boardAttach(res) {
      if (!boardOn) return;
      // The finished run's token and mode are taken now, and its score posted now. Waiting for the panel's idle
      // moment let a quick Play again swap in the next run's token (posting the old score with it), and a panel
      // already closed never posted at all.
      const runMode = res && board.runMode ? board.runMode : null;
      let posting = null;
      if (res && res.score != null && !res.noSubmit && board.runP) {
        const runP = board.runP, m = runMode || boardMode(); board.runP = null;
        posting = Promise.all([loadNet(), runP]).then(([n, tok]) => (n && tok ? n.leaderboard.submit(slug, m, res.score, tok) : null)).catch(() => null);
      }
      const seq = ++board.seq;
      const spot = card.querySelector('.arc-actions');
      if (!spot) return;
      const el = document.createElement('section');
      el.className = 'arc-lb'; el.hidden = true;
      el.setAttribute('aria-label', 'Global leaderboard');
      spot.parentNode.insertBefore(el, spot);
      const later = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
      later(() => {
        loadNet().then((net) => {
          if (!net || seq !== board.seq || !el.isConnected) return;
          const mode = runMode || boardMode();
          boardFill(net, el, mode, res, posting, seq);
          // A different mode picked on the menu shows that mode's board.
          if (!res) {
            card.querySelectorAll('.arc-seg[data-opt="mode"]').forEach((sg) => sg.addEventListener('click', () => setTimeout(() => {
              if (el.isConnected && seq === board.seq) boardFill(net, el, boardMode(), null, null, seq);
            }, 0)));
          }
        });
      });
    }
    function boardFill(net, el, mode, res, posting, seq) {
      el.hidden = false;
      const nameOpen = el.querySelector('.arc-lb-form');
      el.innerHTML =
        '<div class="arc-lb-head"><span class="label">Global top 10</span>' +
        '<div class="arc-lb-per" role="group" aria-label="Leaderboard period">' +
        PERIODS.map((p) => '<button type="button" data-p="' + p[0] + '" aria-pressed="' + (board.period === p[0]) + '">' + p[1] + '</button>').join('') +
        '</div></div><div class="arc-lb-rank" aria-live="polite"></div><ol class="arc-lb-list"><li class="arc-lb-note">Loading the board</li></ol><div class="arc-lb-name"></div>';
      el.querySelectorAll('.arc-lb-per button').forEach((b) => b.addEventListener('click', () => {
        board.period = b.getAttribute('data-p'); store.set('arcade.lb.period', board.period);
        el.querySelectorAll('.arc-lb-per button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        drawList(net, el, mode, seq);
      }));
      drawName(net, el, mode, seq, !!nameOpen);
      const rankEl = el.querySelector('.arc-lb-rank');
      if (posting) {
        rankEl.textContent = 'Posting your score';
        posting.then((r) => {
          if (!el.isConnected || seq !== board.seq) return;
          if (r && r.ok) {
            const pr = r.periods || {};
            rankEl.innerHTML = 'Global rank: ' + PERIODS.map((p) => pr[p[0]] ? '<b>#' + pr[p[0]].rank + '</b> ' + p[1].toLowerCase() : '').filter(Boolean).join(' &middot; ');
            // Ask for a name once, the first time a score lands on a board.
            if (!net.getNickname() && !store.get('arcade.net.asked', false)) { store.set('arcade.net.asked', true); drawName(net, el, mode, seq, true); }
          } else {
            rankEl.textContent = r && r.error ? 'This score could not go on the global board.' : '';
          }
          drawList(net, el, mode, seq, true);
        });
      } else {
        rankEl.textContent = '';
        drawList(net, el, mode, seq);
      }
    }
    function drawList(net, el, mode, seq, fresh) {
      const list = el.querySelector('.arc-lb-list');
      const period = board.period;
      net.leaderboard.top(slug, mode, period, { n: 10, maxAge: fresh ? 0 : 60000 }).then((b) => {
        if (!el.isConnected || seq !== board.seq || period !== board.period) return;
        if (!b) { list.innerHTML = '<li class="arc-lb-note">The global board is not answering right now.</li>'; return; }
        const rows = b.top.map((r) => '<li' + (r.me ? ' class="me"' : '') + '><span class="r">' + r.rank + '</span><span class="n">' + esc(r.nick) + (r.me ? ' <em>you</em>' : '') + '</span><span class="s">' + fmtScore(r.score) + '</span></li>');
        if (b.me && !b.top.some((r) => r.me)) rows.push('<li class="me gap"><span class="r">' + b.me.rank + '</span><span class="n">' + esc(b.me.nick) + ' <em>you</em></span><span class="s">' + fmtScore(b.me.score) + '</span></li>');
        const label = { day: 'today', week: 'this week', all: 'yet' }[period];
        list.innerHTML = rows.length ? rows.join('') : '<li class="arc-lb-note">No scores ' + label + '. Finish a run to be first.</li>';
        const tail = b.total > 10 ? '<li class="arc-lb-note">' + b.total.toLocaleString('en-IN') + ' players on this board</li>' : '';
        if (tail) list.insertAdjacentHTML('beforeend', tail);
      });
    }
    function drawName(net, el, mode, seq, open) {
      const box = el.querySelector('.arc-lb-name');
      if (!box) return;
      if (!open) {
        box.innerHTML = 'Playing as <b>' + esc(net.shownNick()) + '</b> <button type="button" class="arc-lb-edit">Change name</button>';
        box.querySelector('.arc-lb-edit').addEventListener('click', () => drawName(net, el, mode, seq, true));
        return;
      }
      box.innerHTML = '<form class="arc-lb-form"><label for="arc-lb-nick">Your name on the global boards</label>' +
        '<div class="arc-lb-row"><input id="arc-lb-nick" name="nick" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="2 to 16 letters" value="' + esc(net.getNickname() || '') + '">' +
        '<button type="submit" class="arc-btn">Save</button><button type="button" class="arc-btn arc-lb-cancel">Not now</button></div>' +
        '<div class="arc-lb-msg" aria-live="polite">Only this name and your scores are shown; no account needed.</div></form>';
      const form = box.querySelector('form'), input = form.querySelector('input'), msg = form.querySelector('.arc-lb-msg');
      // Typing a name must not steer the game or press the panel's main button.
      ['keydown', 'keyup', 'keypress'].forEach((t) => input.addEventListener(t, (e) => e.stopPropagation()));
      form.querySelector('.arc-lb-cancel').addEventListener('click', () => drawName(net, el, mode, seq, false));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const r = net.setNickname(input.value);
        if (!r.ok) { msg.textContent = r.reason; return; }
        msg.textContent = 'Saved.';
        net.leaderboard.rename(slug, r.nick).then(() => { if (el.isConnected && seq === board.seq) { drawName(net, el, mode, seq, false); drawList(net, el, mode, seq, true); } });
      });
      if (!arc.touchMode) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }, 30);
    }
    arc.board = { load: loadNet, mode: boardMode };

    /* toast */
    let toastTimer = 0;
    arc.toast = (text, small, ms) => {
      toastEl.innerHTML = (small ? '<small>' + esc(small) + '</small>' : '') + esc(text);
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 1400);
    };
    arc.shake = 0; // games may add to this; cleared each frame, ignored under reduced motion

    /* game controller */
    // Face buttons press the game's own action keys: the touch pads it declares,
    // in order (A, X, B, Y), so a controller always matches the on-screen
    // buttons. A game can name its own with opts.gamepad = { buttons: [...], rt, lt }.
    const MOVE = /^(Arrow|Key[WASD]$)/;
    function padButtons() {
      const g = opts.gamepad || {};
      let b = (g.buttons || padList.map((p) => p.key).filter((k) => k && !MOVE.test(k))).filter((k, i, a) => a.indexOf(k) === i);
      if (!b.length) b = ['Space'];
      return [b[0], b[1], b[2], b[3], g.rt || b[0], g.lt || null];
    }
    const gp = { prev: [], held: new Map(), navT: 0, index: null };
    // An open panel's legend follows the device: a controller plugged in mid-menu swaps it at once.
    const refreshKeys = () => { const k = card.querySelector('.arc-keys'); if (k) k.outerHTML = keysHtml() || '<div class="arc-keys"></div>'; };
    const btn = (g, i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    const releasePad = () => { gp.held.forEach((code) => input.release(code)); gp.held.clear(); input.pad.x = input.pad.y = 0; input.pad.active = false; };
    const focusables = () => Array.from(card.querySelectorAll('button, a.arc-btn')).filter((el) => el.offsetParent !== null);
    const pollPad = (dt) => {
      if (!navigator.getGamepads) return;
      let g = null;
      try { const all = navigator.getGamepads(); for (let i = 0; i < all.length; i++) if (all[i] && all[i].connected) { g = all[i]; gp.index = i; break; } } catch (e) { return; }
      if (!g) { if (arc.gamepad) { arc.gamepad = false; releasePad(); } return; }
      if (!arc.gamepad) { arc.gamepad = true; arc.toast('Controller connected', null, 1600); refreshKeys(); }
      const dz = (v) => (Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8);
      let x = dz(g.axes[0] || 0), y = dz(g.axes[1] || 0);
      if (btn(g, 14)) x = -1; if (btn(g, 15)) x = 1; if (btn(g, 12)) y = -1; if (btn(g, 13)) y = 1;
      const pressedAny = g.buttons.some((b, i) => i < 16 && b && b.pressed);
      if (pressedAny || x || y) { arc.inputMode = 'gamepad'; if (arc.touchMode) setTouch(false); }
      const edge = (i) => btn(g, i) && !gp.prev[i];
      if (edge(9) || edge(8)) { if (arc.state === 'play') arc.pause(); else if (arc.state === 'pause') arc.resume(); }
      else if (panelOpen()) {
        // Menus: stick or d-pad moves between buttons, A presses, B goes back to the game.
        releasePad();
        gp.navT -= dt;
        const dir = Math.abs(y) > 0.5 ? Math.sign(y) : Math.abs(x) > 0.5 ? Math.sign(x) : 0;
        if (dir && gp.navT <= 0) {
          const list = focusables(); const i = list.indexOf(document.activeElement);
          const next = list[(i < 0 ? 0 : (i + dir + list.length) % list.length)];
          if (next) { try { next.focus({ preventScroll: false }); } catch (e) { next.focus(); } }
          gp.navT = 0.22;
        }
        if (!dir) gp.navT = 0;
        if (edge(0)) {
          const f = document.activeElement && card.contains(document.activeElement) ? document.activeElement : card.querySelector('.arc-btn.primary');
          if (f) f.click();
        }
        if (edge(1) && arc.state === 'pause') arc.resume();
      } else if (arc.state === 'play') {
        input.pad.x = x; input.pad.y = y; input.pad.active = !!(x || y);
        const map = padButtons(), want = new Map();
        [0, 2, 1, 3, 7, 6].forEach((bi, slot) => { const code = map[slot]; if (code && btn(g, bi)) want.set(code, true); });
        gp.held.forEach((code, k) => { if (!want.has(code)) { input.release(code); gp.held.delete(k); } });
        want.forEach((v, code) => { if (!gp.held.has(code)) { input.press(code); gp.held.set(code, code); } });
      }
      gp.prev = g.buttons.map((b, i) => btn(g, i));
    };
    window.addEventListener('gamepadconnected', () => { if (!arc.gamepad) arc.toast('Controller connected', null, 1600); arc.gamepad = true; arc.inputMode = 'gamepad'; refreshKeys(); });
    window.addEventListener('gamepaddisconnected', () => { arc.gamepad = false; releasePad(); refreshKeys(); if (arc.state === 'play') arc.pause(); });

    /* loop */
    let last = 0, shakeSeen = 0;
    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      pollPad(dt);
      // The very first frame only paints the shell and the menu. A 3D game
      // builds its world and compiles its shaders on its first draw, which on a
      // phone can be a second or more of work; doing it one frame later means
      // the menu is on screen (and fading in) while that runs, instead of
      // after it. Nothing a game draws is lost: it draws from frame two on.
      const boot = arc.frame === 0;
      try {
        if (arc.state === 'play') {
          arc.time += dt;
          if (!dprDropped && arc.frame > 30) {
            avgDt = avgDt * 0.92 + dt * 0.08;
            if (avgDt > 0.036) {
              slowFrames++;
              if (slowFrames > 45 && dprCeiling > 1) { dprCeiling = 1; dprDropped = true; fit(); }
            } else if (slowFrames > 0) { slowFrames--; }
          }
          if (opts.update) opts.update(dt, arc);
        }
        else if (!boot && arc.state !== 'pause' && opts.idle) opts.idle(dt, arc);
        if (hud) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, hud.width, hud.height); }
        ctx.setTransform(arc.dpr, 0, 0, arc.dpr, 0, 0);
        arc.shakeX = arc.shakeY = 0;
        // A hit big enough to shake the screen is felt on a phone too.
        const shake0 = arc.shake;
        if (shake0 > shakeSeen + 4 && arc.hapticAge() > 160) arc.buzz(Math.round(clamp(shake0 * 3, 12, 60)));
        if (arc.shake > 0 && !arc.reducedMotion) {
          const s = arc.shake;
          arc.shakeX = (Math.random() - 0.5) * s * 2; arc.shakeY = (Math.random() - 0.5) * s * 2;
          // A 3D game moves its camera by shakeX/shakeY; the HUD stays put.
          if (!hud) ctx.translate(arc.shakeX, arc.shakeY);
          arc.shake = Math.max(0, s - dt * 48);
        } else {
          arc.shake = 0;
        }
        shakeSeen = Math.max(0, shake0 - dt * 48);
        if (opts.render && !boot) opts.render(ctx, arc);
        if (particles.length) {
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.age += dt;
            if (p.age >= p.life) { particles.splice(i, 1); continue; }
            p.vy += p.g * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
            ctx.fillStyle = p.c;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      } catch (err) {
        console.error(err);
      }
      // The stick that appears under the thumb while a drag steers.
      const gz = input.gesture;
      const showFloat = arc.state === 'play' && input.dragSteer && gz.active && gz.type !== 'mouse';
      if (showFloat) {
        const R = 56, kx = clamp(gz.dx, -R, R), ky = input.dragSteer === 'xy' ? clamp(gz.dy, -R, R) : 0;
        floatEl.style.transform = 'translate(' + (gz.sx - 60) + 'px,' + (gz.sy - 60) + 'px)';
        floatEl.firstChild.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
      }
      if (floatEl.classList.contains('on') !== showFloat) floatEl.classList.toggle('on', showFloat);
      input.endFrame();
      arc.frame++;
      requestAnimationFrame(tick);
    };

    window.__arcade = arc;
    if (opts.init) opts.init(arc);
    if (opts.graphics && prefs.graphics !== 'auto') { try { opts.graphics(prefs.graphics); } catch (err) { console.warn(err); } }
    paintPause();
    requestAnimationFrame(tick);
    return arc;
  }

  /* ------------------------------------------------ anatomical 2D characters */
  // Sculpted tapered limbs and expressive faces so 2D renderers never draw stick figures.
  function drawLimb(ctx, x1, y1, x2, y2, r1, r2, fill, shadeCol) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 0.5) {
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.arc(x1, y1, Math.max(1, r1), 0, Math.PI * 2); ctx.fill();
      return;
    }
    const nx = -dy / len, ny = dx / len;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
    ctx.closePath();
    ctx.fill();
    if (shadeCol) {
      ctx.fillStyle = shadeCol;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * r1 * 0.25, y1 + ny * r1 * 0.25);
      ctx.lineTo(x2 + nx * r2 * 0.25, y2 + ny * r2 * 0.25);
      ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
      ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
      ctx.closePath();
      ctx.fill();
    }
  }
  function drawHead(ctx, x, y, r, o) {
    o = o || {};
    const skin = o.skin || '#c98f66', hair = o.hair || '#1c1511', faceDir = o.faceDir || 0;
    // Neck shadow
    if (o.neck !== false) {
      ctx.fillStyle = skin;
      ctx.fillRect(x - r * 0.32, y + r * 0.65, r * 0.64, r * 0.55);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x - r * 0.32, y + r * 0.65, r * 0.64, r * 0.24);
    }
    // Ears
    ctx.fillStyle = skin;
    if (faceDir === 0) {
      ctx.beginPath(); ctx.ellipse(x - r * 0.96, y + r * 0.05, r * 0.2, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + r * 0.96, y + r * 0.05, r * 0.2, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(x - faceDir * r * 0.35, y + r * 0.08, r * 0.2, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Cranium + jaw
    ctx.fillStyle = o.mask || skin;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.95, r * 1.08, 0, 0, Math.PI * 2); ctx.fill();
    // Subtle cheek highlight
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.22, y - r * 0.22, r * 0.38, r * 0.28, -0.3, 0, Math.PI * 2); ctx.fill();
    // Hair
    if (!o.mask && !o.bald) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(x - faceDir * r * 0.1, y - r * 0.28, r * 1.0, r * 0.82, 0, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
    }
    // Face features (when not facing away)
    if (!o.back && r >= 4) {
      const ex = faceDir ? x + faceDir * r * 0.36 : x;
      const spread = faceDir ? r * 0.22 : r * 0.34;
      ctx.fillStyle = '#fff';
      if (faceDir) {
        ctx.beginPath(); ctx.ellipse(ex, y - r * 0.02, r * 0.16, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18120e';
        ctx.beginPath(); ctx.arc(ex + faceDir * r * 0.05, y - r * 0.02, r * 0.085, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(x - spread, y - r * 0.02, r * 0.15, r * 0.12, 0, 0, Math.PI * 2);
        ctx.ellipse(x + spread, y - r * 0.02, r * 0.15, r * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#18120e';
        ctx.beginPath();
        ctx.arc(x - spread, y - r * 0.02, r * 0.08, 0, Math.PI * 2);
        ctx.arc(x + spread, y - r * 0.02, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      // Brows
      ctx.strokeStyle = hair; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
      ctx.beginPath();
      if (faceDir) { ctx.moveTo(ex - r * 0.16, y - r * 0.24); ctx.lineTo(ex + r * 0.16, y - r * 0.22); }
      else { ctx.moveTo(x - spread - r * 0.14, y - r * 0.24); ctx.lineTo(x - spread + r * 0.14, y - r * 0.22); ctx.moveTo(x + spread - r * 0.14, y - r * 0.22); ctx.lineTo(x + spread + r * 0.14, y - r * 0.24); }
      ctx.stroke();
      // Mouth
      ctx.strokeStyle = 'rgba(70,28,18,0.65)'; ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.beginPath();
      ctx.arc(faceDir ? x + faceDir * r * 0.28 : x, y + r * 0.34, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    if (o.cap) {
      ctx.fillStyle = o.cap;
      ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 1.06, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.fillRect(x + (faceDir < 0 ? -r * 1.35 : faceDir > 0 ? r * 0.1 : -r * 0.85), y - r * 0.22, faceDir ? r * 1.25 : r * 1.7, Math.max(2, r * 0.24));
    }
  }

  window.Arcade = { create, clamp, lerp, rng, drawLimb, drawHead };
})();
