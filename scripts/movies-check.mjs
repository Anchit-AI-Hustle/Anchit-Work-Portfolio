#!/usr/bin/env node
/**
 * Focused, zero-dependency QA for the Movies catalogue.
 * Validates every local asset referenced by movies.json and every media URI
 * inside its HLS VOD playlists. Safe for CI: reads files only, never renders.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG_PATH = path.join(ROOT, 'movies', 'movies.json');
const PAGE_PATH = path.join(ROOT, 'movies', 'index.html');
const catalog = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
const page = readFileSync(PAGE_PATH, 'utf8');
const failures = [];
const checks = [];
const fail = (message) => failures.push(message);
const pass = (message) => checks.push(message);

function localFile(urlPath, context) {
  if (typeof urlPath !== 'string' || !urlPath.startsWith('/movies/')) {
    fail(context + ': expected a root-relative /movies/ asset path, got ' + String(urlPath));
    return null;
  }
  if (urlPath.includes('..') || urlPath.includes('\\')) {
    fail(context + ': unsafe asset path ' + urlPath);
    return null;
  }
  const file = path.resolve(ROOT, '.' + urlPath);
  if (!file.startsWith(path.join(ROOT, 'movies') + path.sep)) {
    fail(context + ': asset escapes movies directory: ' + urlPath);
    return null;
  }
  if (!existsSync(file) || !statSync(file).isFile() || statSync(file).size === 0) {
    fail(context + ': missing or empty asset ' + urlPath);
    return null;
  }
  pass(context + ': ' + urlPath);
  return file;
}

function validateMp4(urlPath, context) {
  const file = localFile(urlPath, context);
  if (!file) return;
  const size = statSync(file).size;
  const cloudflareStaticLimit = 25 * 1024 * 1024;
  if (size > cloudflareStaticLimit) {
    fail(context + ': ' + urlPath + ' is ' + size + ' bytes and exceeds Cloudflare static asset limit (25 MiB); use a verified object-storage origin or remove the public reference');
  } else pass(context + ': within Cloudflare 25 MiB static asset limit');
}

function seconds(stamp) {
  const m = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/.exec(stamp);
  if (!m) return NaN;
  return (Number(m[1] || 0) * 3600) + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function validateVtt(urlPath, runtime, context) {
  const file = localFile(urlPath, context);
  if (!file) return;
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  if (!/^WEBVTT(?:\s|$)/.test(text)) { fail(context + ': missing WEBVTT header'); return; }
  const cues = [...text.matchAll(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/gm)];
  if (!cues.length) { fail(context + ': no subtitle cues found'); return; }
  let previousEnd = -1;
  for (let i = 0; i < cues.length; i++) {
    const start = seconds(cues[i][1]), end = seconds(cues[i][2]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
      fail(context + ': invalid cue timing at cue ' + (i + 1));
    }
    if (i && Number.isFinite(start) && start < previousEnd) {
      fail(context + ': cue ' + (i + 1) + ' overlaps or is out of chronological order');
    }
    if (runtime && end > runtime + 2) fail(context + ': cue ' + (i + 1) + ' ends after declared runtime');
    if (Number.isFinite(end)) previousEnd = end;
  }
  pass(context + ': ' + cues.length + ' chronological, non-overlapping timed cues');
}

function validateHls(urlPath, runtime, context) {
  const file = localFile(urlPath, context + ' playlist');
  if (!file) return;
  const text = readFileSync(file, 'utf8');
  if (!text.startsWith('#EXTM3U')) { fail(context + ': invalid HLS playlist header'); return; }
  if (!text.includes('#EXT-X-ENDLIST')) fail(context + ': VOD playlist has no ENDLIST');
  const base = path.posix.dirname(urlPath);
  const uris = [];
  const map = [...text.matchAll(/#EXT-X-MAP:.*?URI="([^"]+)"/g)];
  for (const m of map) uris.push(m[1]);
  const durations = [...text.matchAll(/^#EXTINF:([0-9.]+)/gm)].map((m) => Number(m[1]));
  const segments = text.split(/\r?\n/).map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  for (const uri of [...uris, ...segments]) {
    const resolved = path.posix.normalize(path.posix.join(base, uri));
    if (!resolved.startsWith('/movies/')) fail(context + ': playlist URI escapes /movies/: ' + uri);
    else localFile(resolved, context + ' media URI');
  }
  if (durations.length !== segments.length) fail(context + ': EXTINF count does not match media segment count');
  if (durations.some((n) => !Number.isFinite(n) || n <= 0)) fail(context + ': invalid EXTINF duration');
  const total = durations.reduce((a, b) => a + b, 0);
  if (runtime && Math.abs(total - runtime) > 2) {
    fail(context + ': playlist duration ' + total.toFixed(3) + 's differs from runtime ' + runtime + 's');
  }
  pass(context + ': ' + segments.length + ' media segments, ' + total.toFixed(3) + 's');
}

function validateEntry(entry, context, requirePlayable) {
  assert.ok(entry && typeof entry === 'object', context + ': entry must be an object');
  if (!entry.id || !entry.title) fail(context + ': id and title are required');
  if (entry.poster) localFile(entry.poster, context + ' poster');
  if (entry.poster_card) localFile(entry.poster_card, context + ' card poster');
  if (requirePlayable) {
    if (!entry.sources || (!entry.sources.hls && !entry.sources.mp4)) {
      fail(context + ': released entry has no playable source');
    }
    if (!entry.poster) fail(context + ': released entry has no poster');
  }
  if (entry.sources?.hls) validateHls(entry.sources.hls, entry.runtime_s, context);
  if (entry.sources?.mp4) validateMp4(entry.sources.mp4, context + ' MP4');
  if (entry.download) validateMp4(entry.download, context + ' download');
  for (const subtitle of entry.subtitles || []) {
    if (!subtitle.lang || !subtitle.label) fail(context + ': subtitle language and label are required');
    validateVtt(subtitle.src, entry.runtime_s, context + ' subtitles');
  }
  for (let i = 0; i < (entry.chapters || []).length; i++) {
    const chapter = entry.chapters[i];
    if (!Number.isFinite(chapter.t) || chapter.t < 0 || (entry.runtime_s && chapter.t >= entry.runtime_s)) {
      fail(context + ': chapter ' + (i + 1) + ' has an invalid timestamp');
    }
    if (i && chapter.t <= entry.chapters[i - 1].t) fail(context + ': chapter timestamps must increase');
  }
}

assert.ok(Array.isArray(catalog.films), 'movies.json must contain films[]');
assert.ok(Array.isArray(catalog.in_production), 'movies.json must contain in_production[]');
const releasedIds = new Set();
for (const film of catalog.films) {
  if (releasedIds.has(film.id)) fail('duplicate released film id: ' + film.id);
  releasedIds.add(film.id);
  validateEntry(film, 'released/' + film.id, true);
}
for (const production of catalog.in_production) {
  validateEntry(production, 'production/' + production.id, false);
  if (!production.poster) fail('production/' + production.id + ': poster is required');
  // These are rendered as public links by prodBlock(). Validate them just like
  // posters and daily clips so a missing screenplay or production bible cannot
  // silently ship as a dead button on the live Movies page.
  for (const field of ['script', 'production']) {
    if (production[field]) localFile(production[field], 'production/' + production.id + ' ' + field);
  }
  for (const [i, daily] of (production.dailies || []).entries()) {
    const context = 'production/' + production.id + '/daily-' + (i + 1);
    if (!daily.src || !daily.duration_s) fail(context + ': source and duration are required');
    validateMp4(daily.src, context + ' video');
    if (daily.poster) localFile(daily.poster, context + ' poster');
    if (daily.duration_s && production.runtime_s && daily.duration_s > production.runtime_s) {
      fail(context + ': daily duration exceeds production runtime');
    }
  }
}

// Validate METER DOWN's executable production handoff separately from released media.
const meterManifestPath = path.join(ROOT, 'movies', 'meter-down', 'production.json');
const meterScreenplayPath = path.join(ROOT, 'movies', 'meter-down', 'screenplay.md');
if (!existsSync(meterManifestPath)) {
  fail('METER DOWN production manifest is missing');
} else {
  const manifest = JSON.parse(readFileSync(meterManifestPath, 'utf8'));
  if (manifest.id !== 'meter-down') fail('METER DOWN manifest id is incorrect');
  if (manifest.runtime_target_s !== 1320 || manifest.runtime_target !== '22:00') fail('METER DOWN target runtime must remain 22:00 / 1320 seconds');
  if (manifest.render_status !== 'not-started' || manifest.release_status !== 'not-released') fail('METER DOWN must not be marked rendered or released before media gates pass');
  if (!existsSync(meterScreenplayPath) || !manifest.source_screenplay?.endsWith('/movies/meter-down/screenplay.md')) fail('METER DOWN source screenplay is missing or incorrectly linked');
  if (!Array.isArray(manifest.scenes) || manifest.scenes.length !== 6) fail('METER DOWN must define exactly six eras/scenes');
  else {
    const shotIds = new Set();
    let expectedStart = 0;
    for (const [sceneIndex, scene] of manifest.scenes.entries()) {
      const context = 'METER DOWN scene ' + (sceneIndex + 1);
      if (scene.start_s !== expectedStart || scene.end_s - scene.start_s !== scene.duration_s) fail(context + ': scene boundaries or duration are inconsistent');
      if (!Array.isArray(scene.shots) || scene.shots.length === 0) fail(context + ': at least one shot is required');
      else {
        let shotStart = scene.start_s;
        for (const shot of scene.shots) {
          if (shotIds.has(shot.id)) fail('METER DOWN duplicate shot id: ' + shot.id);
          shotIds.add(shot.id);
          if (shot.start_s !== shotStart || shot.end_s <= shot.start_s || shot.end_s > scene.end_s) fail(context + ': shot timing has a gap, overlap or invalid boundary at ' + shot.id);
          shotStart = shot.end_s;
        }
        if (shotStart !== scene.end_s) fail(context + ': shots do not cover the complete scene duration');
      }
      expectedStart = scene.end_s;
    }
    if (expectedStart !== manifest.runtime_target_s) fail('METER DOWN scene durations do not cover the target runtime');
    pass('METER DOWN production manifest: six scenes, ' + shotIds.size + ' uniquely timed shots');
  }
  if (!manifest.asset_register || manifest.asset_register.feature_scene_renders?.length !== 0 || manifest.asset_register.feature_master !== null) {
    fail('METER DOWN production asset register must accurately reflect the unrendered feature');
  } else pass('METER DOWN production state accurately distinguishes screenplay from rendered media');
  // The manifest also publishes a handoff inventory outside movies.json.
  // Validate every declared teaser/look-test asset so these links cannot silently rot.
  for (const asset of manifest.asset_register?.existing_teaser_assets || []) {
    const file = localFile(asset, 'METER DOWN existing teaser asset');
    // Large MP4s may be retained in Git as production/source archives, but
    // Cloudflare's static asset limit means they must never be advertised by
    // the public catalogue as playable or downloadable files.
    if (file && /\.mp4$/i.test(asset) && statSync(file).size > 25 * 1024 * 1024) {
      const catalogueReferencesAsset = JSON.stringify(catalog).includes(asset);
      if (catalogueReferencesAsset) {
        fail('METER DOWN oversized teaser MP4 is exposed in movies.json: ' + asset);
      } else {
        pass('METER DOWN oversized teaser MP4 retained as a source archive, not a public catalogue URL');
      }
    }
  }
  const archivalAssets = manifest.asset_register?.archival_only_assets;
  const expectedArchivalAsset = '/movies/meter-down/teaser.mp4';
  if (!Array.isArray(archivalAssets) || archivalAssets.length !== 1 || archivalAssets[0] !== expectedArchivalAsset) {
    fail('METER DOWN archival_only_assets must contain exactly ' + expectedArchivalAsset);
  } else {
    const asset = archivalAssets[0];
    const file = localFile(asset, 'METER DOWN archival-only source');
    if (file && /\.mp4$/i.test(asset) && statSync(file).size > 25 * 1024 * 1024) {
      pass('METER DOWN oversized MP4 retained as archival source');
    } else {
      fail('METER DOWN archival-only asset must be a verified oversized MP4: ' + asset);
    }
    if (process.argv.includes('--built')) {
      const publicCopy = path.join(ROOT, 'www', asset.replace(/^\/+/, ''));
      if (existsSync(publicCopy)) fail('METER DOWN archival source leaked into public build: ' + asset);
      else pass('METER DOWN archival source excluded from public build');
    }
  }
  if (manifest.asset_register?.existing_look_test) {
    localFile(manifest.asset_register.existing_look_test, 'METER DOWN existing look-test asset');
  }
  if (!Array.isArray(manifest.asset_register?.feature_scene_renders)) {
    fail('METER DOWN feature scene render register must be an explicit array');
  }
  if (manifest.asset_register?.feature_master !== null || manifest.asset_register?.feature_hls !== null || manifest.asset_register?.feature_subtitles !== null || manifest.asset_register?.feature_chapters !== null) {
    fail('METER DOWN feature deliverables must remain null until verified outputs exist');
  }
}
 
// Catch orphaned references and regressions in the player shell's essential UX.
for (const [label, pattern] of [
  ['mobile viewport', /name="viewport"[^>]*width=device-width/],
  ['canonical URL', /rel="canonical"[^>]*https:\/\/anchit-tandon\.com\/movies/],
  ['accessible play overlay', /id="overlay"[^>]*aria-label="Play"/],
  ['video player', /<video\b[^>]*playsinline/],
  ['reduced-motion support', /prefers-reduced-motion:\s*reduce/],
  ['JSON catalogue loader', /fetch\(['"]\/movies\/movies\.json['"]/],
]) {
  if (!pattern.test(page)) fail('movies/index.html: missing ' + label);
  else pass('movies/index.html: ' + label);
}


const buildScript = readFileSync(path.join(ROOT, 'scripts', 'build-www.mjs'), 'utf8');
const vercelConfig = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const wranglerConfig = readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
if (!buildScript.includes("'movies'")) fail('build-www does not copy the Movies directory');
else pass('build-www copies Movies');
if (vercelConfig.outputDirectory !== 'www' || vercelConfig.cleanUrls !== true || vercelConfig.trailingSlash !== false) {
  fail('Vercel clean URL configuration for /movies is incorrect');
} else pass('Vercel /movies route configuration');
if (!wranglerConfig.includes('"directory": "./www"') || !wranglerConfig.includes('"html_handling": "auto-trailing-slash"')) {
  fail('Cloudflare static asset route does not serve the www Movies output');
} else pass('Cloudflare /movies route configuration');
if (!page.includes('id="prodList"') || !page.includes('href="#production"')) fail('production section is not linked from page navigation');
else pass('production section is linked from page navigation');

const mediaCache = vercelConfig.headers.find((r) => r.source === '/movies/:path*')?.headers?.find((h) => h.key === 'Cache-Control')?.value;
const catalogueCache = vercelConfig.headers.find((r) => r.source === '/movies/movies.json')?.headers?.find((h) => h.key === 'Cache-Control')?.value;
const pageCache = vercelConfig.headers.find((r) => r.source === '/movies')?.headers?.find((h) => h.key === 'Cache-Control')?.value;
if (mediaCache !== 'public, max-age=604800, stale-while-revalidate=86400') fail('Movies media cache policy is missing or too short');
else pass('Movies media cache policy');
if (catalogueCache !== 'public, max-age=60, stale-while-revalidate=300') fail('Movies catalogue cache policy is incorrect');
else pass('Movies catalogue short cache policy');
if (pageCache !== 'public, max-age=0, must-revalidate') fail('Movies HTML route must revalidate');
else pass('Movies HTML route revalidation policy');

if (process.argv.includes('--built')) {
  const headersPath = path.join(ROOT, 'www', '_headers');
  if (!existsSync(headersPath)) fail('built Cloudflare headers file is missing');
  else {
    const builtHeaders = readFileSync(headersPath, 'utf8');
    if (!builtHeaders.includes('/movies/*') || !builtHeaders.includes('Cache-Control: public, max-age=604800, stale-while-revalidate=86400')) {
      fail('built Cloudflare headers do not cache Movies media');
    } else pass('built Cloudflare headers cache Movies media');
    if (!builtHeaders.includes('/movies/movies.json') || !builtHeaders.includes('Cache-Control: public, max-age=60, stale-while-revalidate=300')) {
      fail('built Cloudflare headers do not short-cache the Movies catalogue');
    } else pass('built Cloudflare headers short-cache the Movies catalogue');
  }
  for (const rel of ['index.html', 'movies.json', 'vendor/hls.light.min.js']) {
    const target = path.join(ROOT, 'www', 'movies', rel);
    if (!existsSync(target) || !statSync(target).isFile() || statSync(target).size === 0) fail('built /movies route is missing ' + rel);
    else pass('built /movies route contains ' + rel);
  }
}

if (failures.length) {
  console.error('MOVIES QA FAILED (' + failures.length + ' issues)');
  for (const item of failures) console.error('  FAIL ' + item);
  process.exitCode = 1;
} else {
  console.log('MOVIES QA PASSED (' + checks.length + ' checks)');
}
