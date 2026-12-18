// Keep every published game and every quality gate in sync.
// Run before the expensive browser tests so a missing game cannot disappear
// from coverage unnoticed.
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const PUBLIC_NAMES = {
  'super-over': 'Six Shot Showdown', 'rangoli-drop': 'Rangoli Rush', 'sultan-bay': 'City Hustle',
  'last-ridge': 'Ridgefront Strike Ops', 'midnight-apex': 'Midnight Drift', 'ghat-riders': 'Ghatline Moto',
  'turf-kings': 'Goal Rush Arena', 'tiffin-dash': 'Lunch Rush Run', 'akash-raiders': 'Starfighter Akash',
  'laddoo-dash': 'Laddoo Maze', 'paint-ops': 'Paintball Rivals', 'kart-mela': 'Kart Mela Grand Prix',
  'nitro-goal': 'Rocket Goal League', 'court-lights': 'Hoops After Dark', 'gully-champs': 'Street Cricket Rivals',
  'chhat-hopper': 'Rooftop Run', 'mela-pinball': 'Mela Pinball Mania', 'diya-breaker': 'Diya Smash',
  'board-strike': 'Carrom Clash', 'sky-thread': 'Kite Clash', 'fare-run': 'Auto Rickshaw Rush',
  'rally-cage': 'Rooftop Rally', 'yard-catch': 'Backyard Catch', 'ring-rajas': 'Ring Rumble India',
  'prism-stack': 'Prism Stack', 'pulse-breaker': 'Pulse Breaker', 'volt-maze': 'Volt Maze',
  'hyper-pinball': 'Hyper Pinball', 'star-raiders': 'Star Raiders',
};
const hub = read('games/index.html');
const games = [...hub.matchAll(/<article\b[^>]*\bdata-slug="([a-z0-9-]+)"/g)].map((m) => m[1]);
assert.equal(games.length, 29, 'The hub must list all 29 playable games');
assert.equal(new Set(games).size, games.length, 'Game slugs must be unique');
assert.match(hub, /Twenty-nine original browser games:/, 'The metadata must report the correct number of games');
assert.match(hub, /Twenty-nine games I built/, 'The introductory copy must report the correct number of games');

for (const slug of games) {
  const base = path.join('games', slug);
  const html = read(path.join(base, 'index.html'));
  for (const file of ['game.js', 'game3d.js', 'index.html']) {
    assert.ok(fs.existsSync(path.join(ROOT, base, file)), slug + ': missing ' + file);
  }
  assert.ok(html.includes('/games/shared/arcade.js'), slug + ': shared input/shell missing');
  assert.ok(html.includes('/games/' + slug + '/game.js'), slug + ': no 2D fallback loader');
  assert.ok(html.includes('/games/' + slug + '/game3d.js'), slug + ': no 3D game loader');
  assert.ok(hub.includes('href="/games/' + slug + '"'), slug + ': not linked from hub');
  const publicName = PUBLIC_NAMES[slug];
  assert.ok(publicName, slug + ': missing canonical public name');
  assert.ok(html.includes('<title>' + publicName + ' | Free Browser Game | Anchit Tandon</title>'), slug + ': page SEO title is stale');
  assert.ok(hub.includes(publicName), slug + ': hub card title is stale');
  assert.ok(hub.includes('"name": "' + publicName + '", "url": "https://anchit-tandon.com/games/' + slug + '"'), slug + ': structured data name is stale');
}

const arcade = read('games/shared/arcade.js');
for (const [slug, name] of Object.entries(PUBLIC_NAMES)) {
  assert.ok(arcade.includes(JSON.stringify(slug) + ':' + JSON.stringify(name)), slug + ': in-game display name mapping is missing');
}
for (const filename of ['scripts/games-check.js', 'scripts/perf-budget.js', 'scripts/games-posters.js']) {
  const src = read(filename);
  const match = src.match(/const (?:ALL_GAMES|GAMES) = \[([^\]]+)\]/);
  assert.ok(match, filename + ': static game coverage list not found');
  const actual = [...match[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.deepEqual(actual, games, filename + ': game coverage differs from the live hub');
}
console.log('PASS game catalog: all ' + games.length + ' games and 2D/3D entry points match every automated check.');
