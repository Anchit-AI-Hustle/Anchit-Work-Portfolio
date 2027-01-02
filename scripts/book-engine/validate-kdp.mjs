#!/usr/bin/env node
/**
 * KDP Print & Metadata Quality Validator
 * Verifies generated book packages under dist-books/<slug>/ meet Amazon KDP specs:
 *   - Valid PDF 1.4 header & %%EOF trailer
 *   - Exact 8.5" x 11" (612 x 792 pt) MediaBox on interior, >= 24 pages, even page count
 *   - Exact calculated full-bleed wraparound cover dimensions
 *   - Title + Subtitle <= 200 chars, 7 backend keywords <= 50 chars each, no duplicate titles
 */
import { promises as fs, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE_PATH = join(ROOT, 'books', 'queue.json');
const OUT_ROOT = join(ROOT, 'dist-books');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  return m ? [m[1], m[2] == null ? true : m[2]] : [a, true];
}));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function validateBook(slug, existingTitles, queueEntry) {
  // A KDP-valid PDF can still be a weak activity book if most lessons reuse
  // one generic pose. For the Pets volume, fail closed until subject-specific
  // archetypes are sufficiently varied; this is a metadata proxy, not visual QA.
  if (slug === 'cute-kawaii-pets') {
    const subjects = Array.isArray(queueEntry?.subjects) ? queueEntry.subjects : [];
    assert(subjects.length === 32, `Pets volume must contain 32 subject definitions, got ${subjects.length}`);
    const genericPetPoseCount = subjects.filter((subject) => subject.archetype === 'pet-sitting').length;
    assert(genericPetPoseCount <= 16,
      `Pets illustration diversity gate: ${genericPetPoseCount}/${subjects.length} subjects reuse generic pet-sitting archetype; maximum is 16. Add subject-specific poses before approval.`);
  }

  const dir = join(OUT_ROOT, slug);
  const interiorPath = join(dir, `${slug}-interior.pdf`);
  const coverPath = join(dir, `${slug}-cover.pdf`);
  const metaPath = join(dir, 'kdp-metadata.json');
  const checklistPath = join(dir, 'UPLOAD_CHECKLIST.md');

  for (const p of [interiorPath, coverPath, metaPath, checklistPath]) {
    assert(existsSync(p), `Missing required file: ${p}`);
  }

  const meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
  const interiorBuf = await fs.readFile(interiorPath);
  const coverBuf = await fs.readFile(coverPath);

  // Deduplication check
  assert(!existingTitles.has(meta.title.trim().toLowerCase()), `Duplicate title with existing KDP catalogue: ${meta.title}`);

  // Metadata limits (Amazon KDP rules)
  assert((meta.title + ' ' + meta.subtitle).length <= 200, `Title + subtitle exceeds 200 chars (${(meta.title + ' ' + meta.subtitle).length})`);
  assert(Array.isArray(meta.keywords) && meta.keywords.length === 7, `Expected exactly 7 KDP keyword slots, got ${meta.keywords?.length}`);
  for (const kw of meta.keywords) {
    assert(kw.length > 0 && kw.length <= 50, `Keyword exceeds 50-char KDP limit: "${kw}" (${kw.length})`);
  }
  assert(meta.descriptionHtml.length <= 4000, `Description exceeds 4000-char KDP limit`);

  // Current KDP policy and rights-safety checks. Prevent stale upload bundles
  // from carrying obsolete title caps or asserting territories without owner review.
  const limitsNote = String(meta.kdpCompliance?.weeklyTitleLimitsNote || '');
  assert(/up to 2 new titles created per book format per week/i.test(limitsNote), 'Missing current KDP weekly creation limit (2 per format)');
  assert(/up to 2 first-time submissions per book format per week/i.test(limitsNote), 'Missing current KDP weekly submission limit (2 per format)');
  assert(!/3\s+per\s+day/i.test(limitsNote), 'Obsolete KDP 3-per-day upload claim found');
  assert(/owner confirmation required/i.test(String(meta.pricing?.territories || '')), 'Territories must remain owner-confirmed; do not assume worldwide rights');
  const aiDisclosureNote = String(meta.kdpCompliance?.aiGeneratedContentDisclosure || '').toLowerCase();
  assert(aiDisclosureNote.includes('ai-generated text, images, or translations'), 'AI disclosure guidance must identify AI-generated text, images, and translations');
  assert(aiDisclosureNote.includes('ai-assisted editing or brainstorming does not require disclosure'), 'AI disclosure guidance must distinguish AI-assisted work from AI-generated content');

  // Interior PDF checks
  const interiorStr = interiorBuf.toString('latin1');
  assert(interiorStr.startsWith('%PDF-1.4'), 'Interior PDF missing %PDF-1.4 header');
  assert(interiorStr.trimEnd().endsWith('%%EOF'), 'Interior PDF missing %%EOF trailer');
  assert(interiorBuf.length > 20000, `Interior PDF suspiciously small (${interiorBuf.length} bytes)`);

  const countMatch = /\/Type \/Pages \/Kids \[[^\]]+\] \/Count (\d+)/.exec(interiorStr);
  assert(countMatch, 'Interior PDF missing /Pages /Count');
  const pageCount = Number(countMatch[1]);
  assert(pageCount >= 24 && pageCount % 2 === 0, `KDP requires >= 24 even pages, got ${pageCount}`);
  assert(pageCount === meta.printSpecs.pageCount, `Page count mismatch: PDF=${pageCount}, metadata=${meta.printSpecs.pageCount}`);
  assert(interiorStr.includes('/MediaBox [0 0 612.000 792.000]'), 'Interior PDF MediaBox is not 8.5 x 11 in (612 x 792 pt)');

  // Cover PDF checks
  const coverStr = coverBuf.toString('latin1');
  assert(coverStr.startsWith('%PDF-1.4'), 'Cover PDF missing %PDF-1.4 header');
  assert(coverStr.trimEnd().endsWith('%%EOF'), 'Cover PDF missing %%EOF trailer');
  assert(coverBuf.length > 2000, `Cover PDF suspiciously small (${coverBuf.length} bytes)`);
  const coverBox = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(coverStr);
  assert(coverBox, 'Cover PDF missing MediaBox');
  const coverWIn = Number(coverBox[1]) / 72;
  const coverHIn = Number(coverBox[2]) / 72;
  assert(coverWIn > 17.25 && coverWIn < 18.0, `Cover width out of expected 8.5x11 wraparound range: ${coverWIn.toFixed(3)} in`);
  assert(Math.abs(coverHIn - 11.25) < 0.02, `Cover height should be 11.25 in (11 + 0.25 bleed), got ${coverHIn.toFixed(3)} in`);

  console.log(`  PASS  ${slug}: ${pageCount} interior pages (8.5x11 in), cover ${coverWIn.toFixed(3)}x${coverHIn.toFixed(3)} in, 7 KDP keywords valid`);
}

async function main() {
  const queueData = JSON.parse(await fs.readFile(QUEUE_PATH, 'utf8'));
  const existingTitles = new Set((queueData.existingKdpTitles || []).map((t) => t.trim().toLowerCase()));

  let slugs = [];
  if (typeof args.slug === 'string') {
    slugs = [args.slug];
  } else if (existsSync(OUT_ROOT)) {
    const entries = await fs.readdir(OUT_ROOT, { withFileTypes: true });
    slugs = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
  }

  assert(slugs.length > 0, 'No generated books found in dist-books/. Run npm run books:generate first.');
  for (const slug of slugs) {
    const queueEntry = (queueData.queue || []).find((entry) => entry.slug === slug);
    await validateBook(slug, existingTitles, queueEntry);
  }
  console.log(`[book-engine] Validated ${slugs.length} KDP book package(s) cleanly.`);
}

main().catch((err) => {
  console.error('[book-engine] VALIDATION FAILED:', err.message);
  process.exit(1);
});
