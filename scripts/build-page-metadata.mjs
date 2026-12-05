import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const DOMAIN = 'https://anchit-tandon.com';
const OG = '<meta property="og:image" content="' + DOMAIN + '/assets/og/og-default.png">';
const ICON = '<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">';
const META = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const LINK = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const ATTR = /\b([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const htmlEntities = {'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'};
const textEntities = {'&amp;': '&', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&apos;': "'", '&lsquo;': "'", '&rsquo;': "'"};
// One pass per direction: decoded literals are never scanned for more entities.
const escape = (s) => s.replace(/[&"<>]/g, (character) => htmlEntities[character]);
const plain = (s) => s.replace(/&(?:amp|quot|lt|gt|apos|[lr]squo|#(?:0*39|x27));/gi,
  (entity) => entity.startsWith('&#') ? "'" : textEntities[entity.toLowerCase()])
  .replace(/\s+/g, ' ').trim();
const attr = (tag, name) => [...tag.matchAll(ATTR)].find((m) => m[1].toLowerCase() === name)?.slice(2).find((v) => v !== undefined);
const oneMatch = (head, re, key, value) => [...head.matchAll(re)].map(([tag]) => tag).find((tag) => (attr(tag, key) || '').toLowerCase() === value);
const len = (s) => [...s].length;

function fillDescription(title, pathname) {
  const base = title.split(/\s+\|\s+/).at(0);
  const detail = /-interview(?:\/|$)/.test(pathname)
    ? 'Read the interview workbook for role context, practice questions and worked product case examples.'
    : 'Explore the project overview and supporting material in Anchit Tandon’s product portfolio.';
  return [...(base + '. ' + detail)].slice(0, 158).join('').trimEnd();
}

// Run on the final built tree, including generated chapters and storefronts.
// Keep intentionally noindexed pages, hand-authored canonical URLs, and bespoke
// images/icons intact; default only where page-level metadata is incomplete.
export function completePageMetadata(html, rel) {
  const pathname = '/' + rel.replace(/(?:^|\/)index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
  return html.replace(/(<head\b[^>]*>)([\s\S]*?)(<\/head\s*>)/i, (_, opening, original, closing) => {
    let head = original;
    const additions = [];
    const title = plain(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '');
    const oldDesc = oneMatch(head, META, 'name', 'description');
    const description = plain(oldDesc ? (attr(oldDesc, 'content') || '') : '');
    if (title && (len(description) < 60 || len(description) > 160)) {
      let next = description;
      if (len(next) < 60) {
        next = description
          ? description.replace(/[.!?]+$/, '') + '. ' + fillDescription(title, pathname).split('. ').slice(1).join('. ')
          : fillDescription(title, pathname);
      }
      if (len(next) > 160) {
        const cut = [...next].slice(0, 157).join('');
        const lastSpace = cut.lastIndexOf(' ');
        next = (lastSpace >= 85 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]$/, '') + '…';
      }
      if (oldDesc) head = head.replace(oldDesc, '');
      additions.push('<meta name="description" content="' + escape(next) + '">');
    }
    if (!oneMatch(head, LINK, 'rel', 'canonical')) additions.push('<link rel="canonical" href="' + DOMAIN + escape(pathname) + '">');
    if (!oneMatch(head, META, 'property', 'og:image')) additions.push(OG);
    if (![...head.matchAll(LINK)].some(([tag]) => /\bicon\b/i.test(attr(tag, 'rel') || ''))) additions.push(ICON);
    return additions.length ? opening + head + '\n' + additions.join('\n') + '\n' + closing : opening + head + closing;
  });
}

export async function completeBuiltMetadata(www) {
  let updated = 0;
  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const rel = relative(www, path).split(sep).join('/');
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && rel !== 'how-to/assets') await walk(path);
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        const before = await readFile(path, 'utf8');
        const after = completePageMetadata(before, rel);
        if (after !== before) {
          await writeFile(path, after);
          updated++;
        }
      }
    }
  };
  await walk(www);
  console.log('[build-www] completed metadata in ' + updated + ' pages');
}
