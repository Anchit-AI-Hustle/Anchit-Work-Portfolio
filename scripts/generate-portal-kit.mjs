#!/usr/bin/env node
/**
 * Generates dist-portals/PORTAL_SUBMISSION_KIT.md with clean, portal-compliant
 * titles, descriptions, poster paths, ZIP paths, and upload links for all games.
 * Strips site suffixes and never includes "inspired by" brand names.
 */
import { promises as fs, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allGames } from './build-portals.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAMES = join(ROOT, 'games');
const OUT = join(ROOT, 'dist-portals');

const WAVE_1_NON_EXCLUSIVE = new Set(['kart-mela', 'nitro-goal', 'super-over', 'laddoo-dash', 'diya-breaker']);
const POKI_FLAGSHIPS = new Set(['sultan-bay', 'last-ridge']);

function extractMeta(html, slug) {
  const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
  const rawTitle = titleMatch ? titleMatch[1].split('|')[0].trim() : slug;
  const descMatch = /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i.exec(html) ||
    /<meta\s+content=["']([^"']+)["']\s+name=["']description["']/i.exec(html);
  const desc = descMatch ? descMatch[1].trim() : `Play ${rawTitle} right in your browser.`;
  return { title: rawTitle, description: desc };
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const slugs = await allGames();
  const rows = [];

  for (const slug of slugs) {
    const html = await fs.readFile(join(GAMES, slug, 'index.html'), 'utf8');
    const { title, description } = extractMeta(html, slug);
    const hasPoster = existsSync(join(GAMES, slug, 'poster.png'));
    const wave = WAVE_1_NON_EXCLUSIVE.has(slug)
      ? 'Wave 1 (CrazyGames + GameDistribution + Plain)'
      : POKI_FLAGSHIPS.has(slug)
        ? 'Flagship (Poki pitch OR CrazyGames)'
        : 'Wave 2 (CrazyGames + GameDistribution + Plain)';
    rows.push({ slug, title, description, hasPoster, wave });
  }

  const lines = [
    '# Game Portal Submission Kit',
    '',
    'Ready-to-upload metadata for ad-revenue HTML5 game portals. All portal ZIPs (`dist-portals/<portal>/<slug>.zip`) strip outbound links, web fonts, and third-party brand references.',
    '',
    '## Active Ad-Revenue Portals (2026)',
    '',
    '- **CrazyGames** (non-exclusive, ad revenue share after Full Launch): https://developer.crazygames.com/ -> upload `dist-portals/crazygames/<slug>.zip`',
    '- **GameDistribution** (syndicates across 1,000+ publisher portals like MSN/Yahoo with ad share): https://gamedistribution.com/ -> create game, copy Game ID, rebuild with `--gd-ids=<slug>:<id>`, upload `dist-portals/gamedistribution/<slug>.zip`',
    '- **Poki** (curated, high traffic, usually web-exclusive): https://developers.poki.com/ -> pitch 1 flagship (`sultan-bay` or `last-ridge`) with `dist-portals/poki/<slug>.zip`',
    '- **Y8 / itch.io / GamePix / Newgrounds**: upload `dist-portals/plain/<slug>.zip` (no ad SDK, self-contained HTML5)',
    '- **Note on Miniclip**: Miniclip retired its open indie HTML5/Flash portal and now operates primarily as a mobile/curated publisher (https://www.miniclip.com/publishing). CrazyGames + GameDistribution + Poki are the active web ad-revenue equivalents.',
    '',
    '## Catalogue Submission Table',
    '',
    '| Game | Slug | Recommended Wave | Poster | Clean Portal Description |',
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.title} | \`${r.slug}\` | ${r.wave} | ${r.hasPoster ? `\`games/${r.slug}/poster.png\`` : 'missing'} | ${r.description.replace(/\|/g, '/')} |`),
    '',
  ];

  const outPath = join(OUT, 'PORTAL_SUBMISSION_KIT.md');
  await fs.writeFile(outPath, lines.join('\n'));
  console.log(`[portal-kit] Wrote ${outPath} (${rows.length} games)`);
}

main().catch((err) => {
  console.error('[portal-kit] ERROR:', err.message);
  process.exit(1);
});
