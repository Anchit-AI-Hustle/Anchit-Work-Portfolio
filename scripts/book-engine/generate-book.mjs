#!/usr/bin/env node
/**
 * Continuous KDP Book Production Engine (Doodle Lane Series)
 *
 * Generates KDP-ready print packages:
 *   - <slug>-interior.pdf  (8.5" x 11", 70 pages, KDP margin-safe, 32 lessons + 32 practice grids)
 *   - <slug>-cover.pdf     (full-bleed paperback wraparound cover with exact spine width & barcode zone)
 *   - kdp-metadata.json    (title, subtitle, series, 7 keywords, categories, HTML description, pricing)
 *   - UPLOAD_CHECKLIST.md  (step-by-step KDP Bookshelf upload sheet)
 *
 * Usage:
 *   node scripts/book-engine/generate-book.mjs --next
 *   node scripts/book-engine/generate-book.mjs --slug=cute-kawaii-pets
 *   node scripts/book-engine/generate-book.mjs --next --mark-generated
 */
import { promises as fs } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PdfDocument, inches } from './pdf-writer.mjs';
import { drawSubjectStep, stepInstruction } from './draw-recipes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE_PATH = join(ROOT, 'books', 'queue.json');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  return m ? [m[1], m[2] == null ? true : m[2]] : [a, true];
}));

const OUT_ROOT = join(ROOT, typeof args.out === 'string' ? args.out : 'dist-books');

// KDP White Paper spine width factor: 0.002252" per page
export const KDP_WHITE_PAPER_FACTOR = 0.002252;
export const KDP_BLEED_IN = 0.125;

function buildInteriorPdf(book, queueMeta) {
  const W = inches(book.trimWidthIn || 8.5); // 612 pt
  const H = inches(book.trimHeightIn || 11); // 792 pt
  const doc = new PdfDocument({ title: book.title, author: queueMeta.author });

  // Page 1: Title Page (right-hand page)
  {
    const p = doc.addPage(W, H);
    p.setStroke('#111111');
    p.setLineWidth(2);
    p.roundRect(48, 48, W - 96, H - 96, 18, 'S');
    p.setLineWidth(0.8);
    p.roundRect(56, 56, W - 112, H - 112, 14, 'S');

    p.textCentered(`${queueMeta.series.toUpperCase()} SERIES * BOOK ${book.seriesNumber}`, W / 2, 128, { size: 12, bold: true, color: '#4B5563' });
    p.textWrapped(book.title, 84, 185, W - 168, { size: 32, bold: true, center: true, lineHeight: 40 });
    p.textWrapped(book.subtitle, 96, 285, W - 192, { size: 14, center: true, color: '#374151', lineHeight: 21 });

    // Featured illustration trio on title page
    const previewSubjects = book.subjects.slice(0, 3);
    previewSubjects.forEach((subj, idx) => {
      const cx = 166 + idx * 140;
      const cy = 445;
      p.setStroke('#D1D5DB');
      p.setLineWidth(1.2);
      p.roundRect(cx - 56, cy - 56, 112, 112, 12, 'S');
      drawSubjectStep(p, subj, 4, cx, cy, 94);
    });

    p.textCentered(`Ages ${book.ageRange} * 32 Step-by-Step Lessons * 32 Practice Grid Pages`, W / 2, 575, { size: 12, bold: true, color: '#374151' });

    // "This book belongs to" box
    p.setStroke('#111111');
    p.setLineWidth(1.2);
    p.roundRect(140, 615, W - 280, 62, 10, 'S');
    p.textCentered('THIS DRAWING BOOK BELONGS TO:', W / 2, 636, { size: 10, bold: true, color: '#4B5563' });
    p.setStroke('#9CA3AF');
    p.line(175, 663, W - 175, 663);

    p.textCentered(`By ${queueMeta.author} * ${queueMeta.publisher}`, W / 2, 716, { size: 11, color: '#4B5563' });
  }

  // Page 2: Copyright & Imprint Page (left-hand page)
  {
    const p = doc.addPage(W, H);
    const year = new Date().getUTCFullYear();
    p.text(book.title, 72, 120, { size: 14, bold: true });
    p.text(book.subtitle, 72, 140, { size: 10, color: '#4B5563' });
    p.text(`Copyright (c) ${year} ${queueMeta.author}. All rights reserved.`, 72, 180, { size: 10 });
    p.textWrapped(
      'No part of this publication may be reproduced, distributed, or transmitted in any form without prior written permission of the publisher, except for brief quotations in reviews or classroom practice by the purchaser.',
      72, 205, W - 144, { size: 10, color: '#374151' }
    );
    p.text(`Series: ${queueMeta.series} (Volume ${book.seriesNumber})`, 72, 270, { size: 10 });
    p.text(`Recommended Ages: ${book.ageRange}`, 72, 288, { size: 10 });
    p.text(`Published by ${queueMeta.publisher}`, 72, 306, { size: 10 });
    p.text('Printed on demand via Amazon KDP. Interior trim size: 8.5 x 11 inches.', 72, 332, { size: 10, color: '#6B7280' });
  }

  // Page 3: How to Use This Book (right-hand page)
  {
    const p = doc.addPage(W, H);
    p.textCentered('HOW TO USE THIS DRAWING BOOK', W / 2, 92, { size: 22, bold: true });
    p.setStroke('#111111');
    p.setLineWidth(1.5);
    p.line(120, 108, W - 120, 108);

    const tips = [
      ['1. Start Light with a Pencil', 'Step 1 always shows simple circles and ovals. Draw them very lightly so you can erase helper lines later.'],
      ['2. Follow the Bold New Lines', 'In Steps 2, 3, and 4, older lines appear in light gray and brand-new lines appear in bold black so you always know what to add next.'],
      ['3. Practice on the Facing Grid Page', 'Every single drawing has its own full-size practice page right next to it with a light square grid to help keep sizes balanced.'],
      ['4. Color and Make It Yours', 'Once your sketch looks great, trace over your favorite lines with a dark pencil or marker and color it with crayons or colored pencils!'],
    ];

    let y = 155;
    for (const [heading, body] of tips) {
      p.setStroke('#D1D5DB');
      p.setLineWidth(1.2);
      p.roundRect(68, y - 22, W - 136, 104, 12, 'S');
      p.text(heading, 90, y + 6, { size: 14, bold: true });
      p.textWrapped(body, 90, y + 30, W - 180, { size: 11, color: '#374151', lineHeight: 16 });
      y += 124;
    }

    p.textCentered('Grab a sharpened pencil, an eraser, and your favorite colors. Let us draw!', W / 2, 690, { size: 12, bold: true, color: '#111111' });
  }

  // Page 4: Warm-Up Shapes Page (left-hand page, so Lesson 1 starts cleanly on right-hand page 5 -> practice on page 6)
  {
    const p = doc.addPage(W, H);
    p.textCentered('WARM-UP: TRACE THE MAGIC SHAPES', W / 2, 86, { size: 18, bold: true });
    p.textCentered('Almost every cute drawing starts from circles, ovals, and gentle curves. Trace each shape below!', W / 2, 112, { size: 11, color: '#4B5563' });

    const shapes = [
      ['Circle', (cx, cy) => p.circle(cx, cy, 42, 'S')],
      ['Wide Oval', (cx, cy) => p.ellipse(cx, cy, 52, 34, 'S')],
      ['Tall Oval', (cx, cy) => p.ellipse(cx, cy, 34, 48, 'S')],
      ['Rounded Box', (cx, cy) => p.roundRect(cx - 46, cy - 34, 92, 68, 16, 'S')],
      ['Smile Arc', (cx, cy) => p.arc(cx, cy - 10, 44, 34, 15, 165, 16, 'S')],
      ['Cute Triangle', (cx, cy) => p.polyline([[cx, cy - 42], [cx + 44, cy + 36], [cx - 44, cy + 36]], true, 'S')],
    ];

    shapes.forEach(([label, fn], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 72 + col * 244;
      const by = 152 + row * 188;
      p.setStroke('#E5E7EB');
      p.setLineWidth(1);
      p.roundRect(bx, by, 224, 164, 12, 'S');
      p.textCentered(label, bx + 112, by + 24, { size: 12, bold: true, color: '#374151' });
      p.save();
      p.setStroke('#9CA3AF');
      p.setLineWidth(1.8);
      p.setDash([5, 5]);
      fn(bx + 112, by + 96);
      p.restore();
    });
  }

  // Pages 5..68: 32 Lessons (each Lesson page + Facing Practice Grid page = 64 pages)
  book.subjects.forEach((subject, idx) => {
    const lessonNum = idx + 1;

    // Lesson page (odd page: gutter on left -> 54pt left, 42pt right)
    {
      const p = doc.addPage(W, H);
      const leftM = 54;
      const rightM = 42;
      const contentW = W - leftM - rightM;

      // Header bar
      p.setStroke('#111111');
      p.setLineWidth(1.5);
      p.roundRect(leftM, 42, contentW, 48, 10, 'S');
      p.text(`LESSON ${String(lessonNum).padStart(2, '0')} OF ${book.subjects.length}`, leftM + 16, 63, { size: 10, bold: true, color: '#4B5563' });
      p.text(subject.name.toUpperCase(), leftM + 16, 81, { size: 17, bold: true });

      // 2x2 grid of 4 progressive drawing steps
      const gap = 16;
      const cardW = (contentW - gap) / 2;
      const cardH = 266;
      const startY = 108;

      for (let step = 1; step <= 4; step++) {
        const col = (step - 1) % 2;
        const row = Math.floor((step - 1) / 2);
        const cx0 = leftM + col * (cardW + gap);
        const cy0 = startY + row * (cardH + gap);

        p.setStroke('#D1D5DB');
        p.setLineWidth(1.2);
        p.roundRect(cx0, cy0, cardW, cardH, 12, 'S');

        // Step pill
        p.setFill('#111111');
        p.roundRect(cx0 + 12, cy0 + 12, 62, 22, 8, 'F');
        p.textCentered(`STEP ${step}`, cx0 + 43, cy0 + 27, { size: 10, bold: true, color: '#FFFFFF' });

        // Vector drawing for this step
        drawSubjectStep(p, subject, step, cx0 + cardW / 2, cy0 + 132, 146);

        // Short kid-friendly instruction at bottom of card
        p.textWrapped(stepInstruction(subject, step), cx0 + 14, cy0 + 224, cardW - 28, {
          size: 9.5,
          color: '#374151',
          center: true,
          lineHeight: 13,
        });
      }

      // Bottom artist tip bar
      p.setStroke('#9CA3AF');
      p.setLineWidth(1);
      p.roundRect(leftM, 666, contentW, 56, 10, 'S');
      p.text('COLORING TIP:', leftM + 14, 687, { size: 10, bold: true, color: '#111111' });
      p.textWrapped(subject.tip || `Trace your favorite lines neatly and color your ${subject.name.toLowerCase()} with bright colors!`, leftM + 14, 704, contentW - 28, { size: 10, color: '#374151' });

      p.textCentered(`${lessonNum * 2 + 3}`, W / 2, 756, { size: 9, color: '#6B7280' });
    }

    // Facing Practice Grid Page (even page: gutter on right -> 42pt left, 54pt right)
    {
      const p = doc.addPage(W, H);
      const leftM = 42;
      const rightM = 54;
      const contentW = W - leftM - rightM;

      p.textCentered(`YOUR TURN: DRAW THE ${subject.name.toUpperCase()}`, leftM + contentW / 2, 66, { size: 16, bold: true });
      p.textCentered('Use the light guide grid below to practice your drawing and add your own background!', leftM + contentW / 2, 86, { size: 10, color: '#4B5563' });

      const frameX = leftM;
      const frameY = 104;
      const frameW = contentW;
      const frameH = 576;

      // Light drawing grid inside frame (8 cols x 9 rows)
      p.save();
      p.setStroke('#E5E7EB');
      p.setLineWidth(0.6);
      const cols = 8;
      const rows = 9;
      for (let c = 1; c < cols; c++) {
        const gx = frameX + (frameW * c) / cols;
        p.line(gx, frameY, gx, frameY + frameH);
      }
      for (let r = 1; r < rows; r++) {
        const gy = frameY + (frameH * r) / rows;
        p.line(frameX, gy, frameX + frameW, gy);
      }
      p.restore();

      // Outer rounded sketch frame
      p.setStroke('#111111');
      p.setLineWidth(1.6);
      p.roundRect(frameX, frameY, frameW, frameH, 12, 'S');

      // Mini reference thumbnail in top-right corner of practice frame
      p.setFill('#FFFFFF');
      p.setStroke('#D1D5DB');
      p.setLineWidth(1);
      p.roundRect(frameX + frameW - 92, frameY + 10, 82, 82, 8, 'B');
      drawSubjectStep(p, subject, 4, frameX + frameW - 51, frameY + 51, 66);

      // Artist signature line
      p.text('Artist Name: ________________________', leftM, 712, { size: 10, color: '#374151' });
      p.text('Date: ______________', leftM + contentW - 125, 712, { size: 10, color: '#374151' });

      p.textCentered(`${lessonNum * 2 + 4}`, W / 2, 756, { size: 9, color: '#6B7280' });
    }
  });

  // Page 69: Certificate of Completion
  {
    const p = doc.addPage(W, H);
    p.setStroke('#111111');
    p.setLineWidth(3);
    p.roundRect(48, 64, W - 96, H - 128, 20, 'S');
    p.setLineWidth(1);
    p.roundRect(60, 76, W - 120, H - 152, 14, 'S');

    p.textCentered('OFFICIAL ARTIST CERTIFICATE', W / 2, 152, { size: 24, bold: true });
    p.textCentered('AWARDED TO', W / 2, 210, { size: 12, bold: true, color: '#4B5563' });
    p.setStroke('#111111');
    p.setLineWidth(1.2);
    p.line(130, 275, W - 130, 275);

    p.textWrapped(
      `For completing all ${book.subjects.length} step-by-step drawings in "${book.title}" and showing amazing creativity, focus, and imagination!`,
      105, 326, W - 210, { size: 14, center: true, lineHeight: 22 }
    );

    drawSubjectStep(p, book.subjects[0], 4, W / 2, 470, 120);

    p.text('Signed: __________________________', 96, 618, { size: 11 });
    p.text('Date: ___________________', W - 250, 618, { size: 11 });
    p.textCentered(`${queueMeta.series} Series * ${queueMeta.publisher}`, W / 2, 682, { size: 10, color: '#6B7280' });
  }

  // Page 70: Back-of-Book Series Page (ensures even page count)
  {
    const p = doc.addPage(W, H);
    p.textCentered(`MORE FROM THE ${queueMeta.series.toUpperCase()} SERIES`, W / 2, 110, { size: 20, bold: true });
    p.textWrapped(
      'Loved drawing these cute characters? Keep your sketchbook growing with more step-by-step drawing books from Doodle Lane!',
      90, 152, W - 180, { size: 12, center: true, color: '#374151', lineHeight: 19 }
    );

    const seriesList = [
      'How to Draw Cute Animals',
      'How to Draw Cute Food',
      'How to Draw Things That Go',
      'How to Draw Cute Ocean Animals',
      'How to Draw Cute Bugs and Garden Friends',
      'How to Draw Winter and Snow Friends',
      'How to Draw 239 Cute Things',
      book.title,
    ];

    let y = 230;
    for (const item of seriesList) {
      p.setStroke('#D1D5DB');
      p.setLineWidth(1);
      p.roundRect(108, y - 18, W - 216, 36, 8, 'S');
      p.textCentered(item, W / 2, y + 4, { size: 12, bold: item === book.title });
      y += 48;
    }

    p.textCentered(`Thank you for drawing with ${queueMeta.author}!`, W / 2, 668, { size: 12, bold: true });
  }

  return doc;
}

function buildWraparoundCoverPdf(book, queueMeta, pageCount) {
  const trimW = book.trimWidthIn || 8.5;
  const trimH = book.trimHeightIn || 11;
  const spineIn = Number((pageCount * KDP_WHITE_PAPER_FACTOR).toFixed(4));
  const fullWIn = Number((trimW * 2 + spineIn + KDP_BLEED_IN * 2).toFixed(4));
  const fullHIn = Number((trimH + KDP_BLEED_IN * 2).toFixed(4));

  const W = inches(fullWIn);
  const H = inches(fullHIn);
  const bleed = inches(KDP_BLEED_IN);
  const spineW = inches(spineIn);
  const backX = bleed;
  const spineX = bleed + inches(trimW);
  const frontX = spineX + spineW;
  const panelW = inches(trimW);
  const panelH = inches(trimH);

  const doc = new PdfDocument({ title: `${book.title} - Paperback Cover`, author: queueMeta.author });
  const p = doc.addPage(W, H);

  // Full-bleed accent background
  const accent = book.accentColor || '#F97316';
  p.setFill(accent);
  p.rect(0, 0, W, H, 'F');

  // Subtle decorative border on front & back panels
  p.setFill('#FFFFFF');
  p.roundRect(frontX + 36, bleed + 42, panelW - 72, panelH - 84, 24, 'F');
  p.roundRect(backX + 36, bleed + 42, panelW - 72, panelH - 84, 24, 'F');

  // Front cover content
  const frontCx = frontX + panelW / 2;
  p.setFill(accent);
  p.roundRect(frontCx - 125, bleed + 74, 250, 30, 15, 'F');
  p.textCentered(`${queueMeta.series.toUpperCase()} * AGES ${book.ageRange}`, frontCx, bleed + 93, { size: 11, bold: true, color: '#FFFFFF' });

  p.textWrapped(book.title, frontX + 64, bleed + 148, panelW - 128, {
    size: 34,
    bold: true,
    center: true,
    lineHeight: 42,
    color: '#111111',
  });
  p.textWrapped(book.subtitle, frontX + 74, bleed + 258, panelW - 148, {
    size: 13.5,
    center: true,
    lineHeight: 20,
    color: '#374151',
  });

  // 3 front cover preview illustrations in rounded badges
  const previews = book.subjects.slice(0, 3);
  previews.forEach((subj, i) => {
    const cx = frontX + 146 + i * 160;
    const cy = bleed + 470;
    p.setStroke(accent);
    p.setLineWidth(2.4);
    p.roundRect(cx - 66, cy - 66, 132, 132, 16, 'S');
    drawSubjectStep(p, subj, 4, cx, cy, 108);
    p.textCentered(subj.name, cx, cy + 84, { size: 10, bold: true, color: '#374151' });
  });

  // Feature strip at bottom of front cover
  p.setFill('#111111');
  p.roundRect(frontX + 76, bleed + 610, panelW - 152, 46, 12, 'F');
  p.textCentered('32 STEP-BY-STEP DRAWINGS * 32 PRACTICE GRID PAGES', frontCx, bleed + 638, { size: 12, bold: true, color: '#FFFFFF' });

  p.textCentered(`By ${queueMeta.author}`, frontCx, bleed + 698, { size: 15, bold: true, color: '#111111' });

  // Back cover content
  const backCx = backX + panelW / 2;
  p.textCentered('FUN, EASY DRAWING FOR KIDS!', backCx, bleed + 106, { size: 22, bold: true, color: '#111111' });
  p.textWrapped(book.description, backX + 76, bleed + 148, panelW - 152, {
    size: 12.5,
    center: true,
    lineHeight: 19,
    color: '#374151',
  });

  // 4-step mini preview strip on back cover
  const sample = book.subjects[0];
  p.textCentered(`INSIDE LOOK: HOW TO DRAW A ${sample.name.toUpperCase()}`, backCx, bleed + 276, { size: 11, bold: true, color: '#111111' });
  for (let s = 1; s <= 4; s++) {
    const sx = backX + 72 + (s - 1) * 120;
    const sy = bleed + 296;
    p.setStroke('#D1D5DB');
    p.setLineWidth(1.1);
    p.roundRect(sx, sy, 108, 124, 10, 'S');
    p.textCentered(`Step ${s}`, sx + 54, sy + 18, { size: 9, bold: true, color: '#4B5563' });
    drawSubjectStep(p, sample, s, sx + 54, sy + 72, 76);
  }

  // Bullet list on back cover
  const bullets = [
    '* 32 adorable, kid-friendly drawings broken into 4 simple steps',
    '* Full-size practice grid page facing every single lesson',
    '* Large 8.5 x 11 inch pages designed for ages 6-9',
    '* Official Artist Certificate of Completion at the back',
  ];
  let by = bleed + 468;
  for (const b of bullets) {
    p.text(b, backX + 86, by, { size: 11.5, color: '#1F2937' });
    by += 24;
  }

  // KDP ISBN Barcode safe white box (bottom-right of back cover: 2" x 1.2")
  p.setFill('#FFFFFF');
  p.setStroke('#E5E7EB');
  p.setLineWidth(0.8);
  p.rect(backX + panelW - 194, bleed + panelH - 144, 144, 86, 'B');
  p.textCentered('KDP ISBN BARCODE', backX + panelW - 122, bleed + panelH - 98, { size: 8, color: '#9CA3AF' });

  return { doc, dims: { fullWIn, fullHIn, spineIn, trimW, trimH, bleedIn: KDP_BLEED_IN } };
}

function buildMetadata(book, queueMeta, pageCount, coverDims) {
  const htmlDesc = [
    `<p><strong>${book.title}</strong> helps kids ages ${book.ageRange} build drawing confidence one simple shape at a time!</p>`,
    `<p>${book.description}</p>`,
    '<ul>',
    `<li><strong>${book.subjects.length} Distinct Drawings:</strong> Every character is taught in 4 clear, numbered steps with light guide lines.</li>`,
    '<li><strong>32 Facing Practice Grid Pages:</strong> Full-size framed drawing grids right next to every lesson.</li>',
    `<li><strong>Large ${book.trimWidthIn} x ${book.trimHeightIn} Inch Format:</strong> Plenty of room for pencils, crayons, and colored pencils.</li>`,
    '<li><strong>Bonus Warm-Up & Artist Certificate:</strong> Starts with magic shape tracing and ends with a printable completion award.</li>',
    '</ul>',
  ].join('\n');

  return {
    slug: book.slug,
    generatedAt: new Date().toISOString(),
    title: book.title,
    subtitle: book.subtitle,
    series: queueMeta.series,
    seriesNumber: book.seriesNumber,
    author: queueMeta.author,
    publisher: queueMeta.publisher,
    language: 'English',
    readingAge: book.ageRange,
    keywords: book.keywords,
    categories: book.categories,
    descriptionPlain: book.description,
    descriptionHtml: htmlDesc,
    printSpecs: {
      trimSizeIn: `${book.trimWidthIn} x ${book.trimHeightIn}`,
      interiorType: 'Black & white interior with white paper',
      bleed: 'No Bleed (Interior)',
      pageCount,
      coverDimensionsIn: `${coverDims.fullWIn} x ${coverDims.fullHIn}`,
      spineWidthIn: coverDims.spineIn,
      coverFinish: 'Glossy or Matte',
    },
    pricing: {
      amazonComUsd: book.priceUsd,
      amazonInInr: book.priceInr,
      territories: 'OWNER CONFIRMATION REQUIRED — select only territories for which distribution rights are verified.',
    },
    kdpCompliance: {
      aiGeneratedContentDisclosure: 'Answer KDP\'s disclosure question for AI-generated text, images, or translations. AI-assisted editing or brainstorming does not require disclosure under current KDP guidance.',
      weeklyTitleLimitsNote: 'Current KDP limits: up to 2 new titles created per book format per week and up to 2 first-time submissions per book format per week. Separate counters; reset Sunday 00:00 UTC. Verify current limits before scheduling.',
    },
  };
}

function buildUploadChecklist(meta) {
  return `# KDP Upload Checklist - ${meta.title}

Generated: ${meta.generatedAt}

## Files in this package
- \`${meta.slug}-interior.pdf\` (${meta.printSpecs.pageCount} pages, ${meta.printSpecs.trimSizeIn} in, No Bleed)
- \`${meta.slug}-cover.pdf\` (${meta.printSpecs.coverDimensionsIn} in full-bleed wraparound, spine ${meta.printSpecs.spineWidthIn} in)
- \`kdp-metadata.json\`

## Step 1: Paperback Details (kdp.amazon.com -> Create -> Paperback)
- **Language**: ${meta.language}
- **Book Title**: ${meta.title}
- **Subtitle**: ${meta.subtitle}
- **Series**: ${meta.series} (Book ${meta.seriesNumber})
- **Author**: ${meta.author}
- **Reading Age**: ${meta.readingAge}
- **Categories**:
${meta.categories.map((c) => `  - ${c}`).join('\n')}
- **7 Backend Keywords**:
${meta.keywords.map((k, i) => `  ${i + 1}. \`${k}\``).join('\n')}

## Step 2: Paperback Content
- **ISBN**: Assign free KDP ISBN
- **Ink & Paper**: ${meta.printSpecs.interiorType}
- **Trim Size**: ${meta.printSpecs.trimSizeIn} in
- **Bleed Settings**: ${meta.printSpecs.bleed}
- **Cover Finish**: ${meta.printSpecs.coverFinish}
- **Manuscript**: Upload \`${meta.slug}-interior.pdf\`
- **Book Cover**: Choose "Upload a cover you already have (print-ready PDF)" and upload \`${meta.slug}-cover.pdf\`
- **AI-Generated Content**: Answer KDP's AI disclosure questionnaire accurately.
- **Launch Previewer**: Inspect every spread in KDP Print Previewer before approving.

## Step 3: Rights & Pricing
- **Territories**: ${meta.pricing.territories}
- **Rights gate**: Select only territories for which the owner has verified distribution rights; never assume worldwide rights.
- **Primary Marketplace (Amazon.com)**: $${meta.pricing.amazonComUsd}
- **Amazon.in**: Rs ${meta.pricing.amazonInInr}
- Click **Publish Your Paperback Book**.
`;
}

async function main() {
  const queueData = JSON.parse(await fs.readFile(QUEUE_PATH, 'utf8'));
  const existingSet = new Set((queueData.existingKdpTitles || []).map((t) => t.trim().toLowerCase()));

  let book;
  if (typeof args.slug === 'string') {
    book = queueData.queue.find((b) => b.slug === args.slug);
    if (!book) throw new Error(`Book slug not found in books/queue.json: ${args.slug}`);
  } else {
    book = queueData.queue.find((b) => b.status === 'queued') || queueData.queue[0];
    if (!book) throw new Error('No queued books left in books/queue.json');
  }

  if (existingSet.has(book.title.trim().toLowerCase())) {
    throw new Error(`Duplicate title blocked: "${book.title}" already exists in existingKdpTitles`);
  }

  const outDir = join(OUT_ROOT, book.slug);
  await fs.mkdir(outDir, { recursive: true });

  const interiorDoc = buildInteriorPdf(book, queueData);
  const pageCount = interiorDoc.pages.length;
  const interiorBuf = interiorDoc.toBuffer();
  await fs.writeFile(join(outDir, `${book.slug}-interior.pdf`), interiorBuf);

  const { doc: coverDoc, dims: coverDims } = buildWraparoundCoverPdf(book, queueData, pageCount);
  const coverBuf = coverDoc.toBuffer();
  await fs.writeFile(join(outDir, `${book.slug}-cover.pdf`), coverBuf);

  const metadata = buildMetadata(book, queueData, pageCount, coverDims);
  await fs.writeFile(join(outDir, 'kdp-metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
  await fs.writeFile(join(outDir, 'UPLOAD_CHECKLIST.md'), buildUploadChecklist(metadata));

  if (args['mark-generated']) {
    book.status = 'generated';
    book.lastGeneratedAt = metadata.generatedAt;
    await fs.writeFile(QUEUE_PATH, JSON.stringify(queueData, null, 2) + '\n');
  }

  console.log(`[book-engine] Generated "${book.title}" (${book.slug})`);
  console.log(`  Interior: ${join(outDir, `${book.slug}-interior.pdf`)} (${pageCount} pages, ${(interiorBuf.length / 1024).toFixed(1)} KB)`);
  console.log(`  Cover:    ${join(outDir, `${book.slug}-cover.pdf`)} (${coverDims.fullWIn} x ${coverDims.fullHIn} in, ${(coverBuf.length / 1024).toFixed(1)} KB)`);
  console.log(`  Metadata: ${join(outDir, 'kdp-metadata.json')}`);
}

main().catch((err) => {
  console.error('[book-engine] ERROR:', err.message);
  process.exit(1);
});
