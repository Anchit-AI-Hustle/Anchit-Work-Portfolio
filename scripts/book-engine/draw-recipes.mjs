/**
 * Procedural kawaii step-by-step vector drawing recipes for kids' How to Draw books.
 * Each subject renders progressively across 4 numbered steps:
 *   Step 1: Basic head/body guide shapes
 *   Step 2: Ears, limbs, wings, tail, or chassis
 *   Step 3: Kawaii eyes, nose, smile, and signature markings
 *   Step 4: Cute finishing accents and final outline
 */

function applyStyle(page, isNewStep, inkColor = '#111111', guideColor = '#9CA3AF', scale = 1) {
  page.setStroke(isNewStep ? inkColor : guideColor);
  page.setLineWidth((isNewStep ? 2.1 : 1.15) * scale);
  page.setDash([]);
}

function drawKawaiiFace(page, cx, cy, s, expr = 'happy') {
  // Cute round eyes with tiny sparkle dots
  page.setFill('#111111');
  page.circle(cx - 14 * s, cy - 2 * s, 3.6 * s, 'F');
  page.circle(cx + 14 * s, cy - 2 * s, 3.6 * s, 'F');
  page.setFill('#FFFFFF');
  page.circle(cx - 15 * s, cy - 3.3 * s, 1.3 * s, 'F');
  page.circle(cx + 13 * s, cy - 3.3 * s, 1.3 * s, 'F');

  // Nose / beak / smile
  page.setFill('#111111');
  if (expr === 'beak') {
    page.polyline([
      [cx - 4 * s, cy + 4 * s],
      [cx + 4 * s, cy + 4 * s],
      [cx, cy + 10 * s],
    ], true, 'S');
  } else if (expr === 'snout') {
    page.ellipse(cx, cy + 6 * s, 9 * s, 6 * s, 'S');
    page.circle(cx - 3.2 * s, cy + 5 * s, 1.5 * s, 'F');
    page.circle(cx + 3.2 * s, cy + 5 * s, 1.5 * s, 'F');
  } else {
    page.ellipse(cx, cy + 4 * s, 2.8 * s, 2 * s, 'F');
    page.arc(cx - 4 * s, cy + 6.5 * s, 4 * s, 3.5 * s, 10, 170, 10, 'S');
    page.arc(cx + 4 * s, cy + 6.5 * s, 4 * s, 3.5 * s, 10, 170, 10, 'S');
  }

  // Blush ovals
  page.setStroke('#D1D5DB');
  page.setLineWidth(0.9 * s);
  page.ellipse(cx - 21 * s, cy + 5 * s, 4.2 * s, 2.4 * s, 'S');
  page.ellipse(cx + 21 * s, cy + 5 * s, 4.2 * s, 2.4 * s, 'S');
}

function drawAccent(page, cx, cy, s, accent) {
  if (accent === 'bow') {
    page.ellipse(cx - 6 * s, cy - 32 * s, 6 * s, 4 * s, 'S');
    page.ellipse(cx + 6 * s, cy - 32 * s, 6 * s, 4 * s, 'S');
    page.circle(cx, cy - 32 * s, 2.5 * s, 'S');
  } else if (accent === 'crown') {
    page.polyline([
      [cx - 11 * s, cy - 31 * s],
      [cx - 13 * s, cy - 42 * s],
      [cx - 5 * s, cy - 36 * s],
      [cx, cy - 44 * s],
      [cx + 5 * s, cy - 36 * s],
      [cx + 13 * s, cy - 42 * s],
      [cx + 11 * s, cy - 31 * s],
    ], true, 'S');
  } else if (accent === 'collar') {
    page.arc(cx, cy + 20 * s, 17 * s, 6 * s, 15, 165, 12, 'S');
    page.circle(cx, cy + 28 * s, 3.5 * s, 'S');
  } else if (accent === 'heart') {
    const hx = cx + 32 * s;
    const hy = cy - 26 * s;
    page.curve(hx, hy + 6 * s, hx - 10 * s, hy, hx - 8 * s, hy - 10 * s, hx, hy - 3 * s, 'S');
    page.curve(hx, hy + 6 * s, hx + 10 * s, hy, hx + 8 * s, hy - 10 * s, hx, hy - 3 * s, 'S');
  } else if (accent === 'star') {
    const sx = cx + 32 * s;
    const sy = cy - 26 * s;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 8 * s : 3.5 * s;
      const a = ((i * 36 - 90) * Math.PI) / 180;
      pts.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r]);
    }
    page.polyline(pts, true, 'S');
  } else if (accent === 'leaf') {
    page.curve(cx, cy - 32 * s, cx + 12 * s, cy - 46 * s, cx + 22 * s, cy - 38 * s, cx + 8 * s, cy - 30 * s, 'S');
    page.line(cx + 2 * s, cy - 32 * s, cx + 11 * s, cy - 38 * s);
  } else if (accent === 'bubbles') {
    page.circle(cx + 30 * s, cy - 20 * s, 4.5 * s, 'S');
    page.circle(cx + 36 * s, cy - 31 * s, 3 * s, 'S');
    page.circle(cx + 26 * s, cy - 34 * s, 2 * s, 'S');
  } else if (accent === 'halo') {
    page.ellipse(cx, cy - 38 * s, 14 * s, 4 * s, 'S');
  }
}

export function drawSubjectStep(page, subject, stepNum, cx, cy, boxSize) {
  const s = boxSize / 120; // normalized ~120pt coordinate space
  const arch = subject.archetype || 'pet-sitting';
  const ears = subject.ears || 'round';
  const accent = subject.accent || 'heart';

  const paint = (targetStep, fn) => {
    if (stepNum < targetStep) return;
    page.save();
    applyStyle(page, stepNum === targetStep, '#111111', '#9CA3AF', s);
    fn();
    page.restore();
  };

  if (arch === 'pet-sitting' || arch === 'pet-face') {
    // Step 1: Head + body
    paint(1, () => {
      page.ellipse(cx, cy - 10 * s, 28 * s, 24 * s, 'S');
      if (arch === 'pet-sitting') {
        page.ellipse(cx, cy + 25 * s, 22 * s, 20 * s, 'S');
      }
    });

    // Step 2: Ears + paws + tail
    paint(2, () => {
      if (ears === 'floppy') {
        page.ellipse(cx - 29 * s, cy - 4 * s, 9 * s, 18 * s, 'S');
        page.ellipse(cx + 29 * s, cy - 4 * s, 9 * s, 18 * s, 'S');
      } else if (ears === 'folded') {
        // Scottish Fold ears are short and folded forward, not long and drooping.
        page.polyline([[cx - 25 * s, cy - 22 * s], [cx - 17 * s, cy - 34 * s], [cx - 8 * s, cy - 25 * s], [cx - 15 * s, cy - 21 * s]], true, 'S');
        page.polyline([[cx + 25 * s, cy - 22 * s], [cx + 17 * s, cy - 34 * s], [cx + 8 * s, cy - 25 * s], [cx + 15 * s, cy - 21 * s]], true, 'S');
        page.line(cx - 18 * s, cy - 25 * s, cx - 12 * s, cy - 24 * s);
        page.line(cx + 18 * s, cy - 25 * s, cx + 12 * s, cy - 24 * s);
      } else if (ears === 'pointy') {
        page.polyline([[cx - 24 * s, cy - 22 * s], [cx - 18 * s, cy - 44 * s], [cx - 5 * s, cy - 31 * s]], false, 'S');
        page.polyline([[cx + 24 * s, cy - 22 * s], [cx + 18 * s, cy - 44 * s], [cx + 5 * s, cy - 31 * s]], false, 'S');
      } else if (ears === 'long') {
        page.ellipse(cx - 13 * s, cy - 43 * s, 7 * s, 17 * s, 'S');
        page.ellipse(cx + 13 * s, cy - 43 * s, 7 * s, 17 * s, 'S');
      } else if (ears === 'antler') {
        page.line(cx - 12 * s, cy - 32 * s, cx - 20 * s, cy - 48 * s);
        page.line(cx - 16 * s, cy - 40 * s, cx - 8 * s, cy - 44 * s);
        page.line(cx + 12 * s, cy - 32 * s, cx + 20 * s, cy - 48 * s);
        page.line(cx + 16 * s, cy - 40 * s, cx + 8 * s, cy - 44 * s);
      } else {
        page.circle(cx - 21 * s, cy - 28 * s, 10 * s, 'S');
        page.circle(cx + 21 * s, cy - 28 * s, 10 * s, 'S');
      }
      if (arch === 'pet-sitting') {
        page.ellipse(cx - 12 * s, cy + 42 * s, 8 * s, 5.5 * s, 'S');
        page.ellipse(cx + 12 * s, cy + 42 * s, 8 * s, 5.5 * s, 'S');
        page.curve(cx + 20 * s, cy + 30 * s, cx + 38 * s, cy + 28 * s, cx + 42 * s, cy + 12 * s, cx + 32 * s, cy + 8 * s, 'S');
      }
    });

    // Step 3: Face + belly patch
    paint(3, () => {
      drawKawaiiFace(page, cx, cy - 10 * s, s, subject.expr || 'happy');
      if (arch === 'pet-sitting') {
        page.ellipse(cx, cy + 27 * s, 12 * s, 11 * s, 'S');
      }
      if (subject.whiskers) {
        page.line(cx - 24 * s, cy - 4 * s, cx - 36 * s, cy - 7 * s);
        page.line(cx - 24 * s, cy + 1 * s, cx - 36 * s, cy + 2 * s);
        page.line(cx + 24 * s, cy - 4 * s, cx + 36 * s, cy - 7 * s);
        page.line(cx + 24 * s, cy + 1 * s, cx + 36 * s, cy + 2 * s);
      }
    });

    // Step 4: Finishing accent + cute ground shadow
    paint(4, () => {
      drawAccent(page, cx, cy - 10 * s, s, accent);
      page.ellipse(cx, cy + 48 * s, 26 * s, 3.5 * s, 'S');
    });
  } else if (arch === 'bird') {
    paint(1, () => {
      page.ellipse(cx, cy + 4 * s, 24 * s, 28 * s, 'S');
    });
    paint(2, () => {
      page.ellipse(cx - 24 * s, cy + 8 * s, 10 * s, 16 * s, 'S');
      page.ellipse(cx + 24 * s, cy + 8 * s, 10 * s, 16 * s, 'S');
      page.polyline([[cx - 8 * s, cy + 32 * s], [cx - 12 * s, cy + 42 * s], [cx - 4 * s, cy + 42 * s]], false, 'S');
      page.polyline([[cx + 8 * s, cy + 32 * s], [cx + 4 * s, cy + 42 * s], [cx + 12 * s, cy + 42 * s]], false, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx, cy - 6 * s, s, 'beak');
      page.curve(cx - 6 * s, cy - 24 * s, cx - 2 * s, cy - 36 * s, cx + 4 * s, cy - 36 * s, cx + 6 * s, cy - 24 * s, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx, cy - 2 * s, s, accent);
      page.line(cx - 34 * s, cy + 43 * s, cx + 34 * s, cy + 43 * s);
    });
  } else if (arch === 'fish') {
    const fishStyle = subject.fishStyle || 'deep-fan';
    // Each fish family receives a distinct silhouette and fin profile.
    paint(1, () => {
      if (fishStyle === 'deep-fan') {
        page.ellipse(cx - 7 * s, cy, 28 * s, 23 * s, 'S');
      } else if (fishStyle === 'flowing-betta') {
        page.ellipse(cx - 8 * s, cy, 30 * s, 17 * s, 'S');
      } else if (fishStyle === 'streamlined-koi') {
        page.ellipse(cx - 8 * s, cy, 34 * s, 15 * s, 'S');
      } else {
        page.ellipse(cx - 8 * s, cy, 31 * s, 13 * s, 'S');
      }
    });
    paint(2, () => {
      if (fishStyle === 'deep-fan') {
        page.polyline([[cx + 20 * s, cy], [cx + 45 * s, cy - 22 * s], [cx + 48 * s, cy], [cx + 45 * s, cy + 22 * s]], true, 'S');
        page.polyline([[cx - 10 * s, cy - 20 * s], [cx + 8 * s, cy - 34 * s], [cx + 16 * s, cy - 17 * s]], true, 'S');
        page.polyline([[cx - 4 * s, cy + 19 * s], [cx + 12 * s, cy + 31 * s], [cx + 17 * s, cy + 17 * s]], true, 'S');
      } else if (fishStyle === 'flowing-betta') {
        page.curve(cx + 17 * s, cy - 3 * s, cx + 39 * s, cy - 32 * s, cx + 48 * s, cy - 25 * s, cx + 43 * s, cy - 4 * s, 'S');
        page.curve(cx + 17 * s, cy + 3 * s, cx + 39 * s, cy + 32 * s, cx + 48 * s, cy + 25 * s, cx + 43 * s, cy + 4 * s, 'S');
        page.curve(cx - 5 * s, cy - 13 * s, cx + 5 * s, cy - 30 * s, cx + 22 * s, cy - 25 * s, cx + 23 * s, cy - 12 * s, 'S');
      } else if (fishStyle === 'streamlined-koi') {
        page.polyline([[cx + 24 * s, cy], [cx + 43 * s, cy - 13 * s], [cx + 49 * s, cy], [cx + 43 * s, cy + 13 * s]], true, 'S');
        page.polyline([[cx - 8 * s, cy - 14 * s], [cx + 8 * s, cy - 23 * s], [cx + 16 * s, cy - 13 * s]], true, 'S');
        page.polyline([[cx - 2 * s, cy + 13 * s], [cx + 12 * s, cy + 22 * s], [cx + 17 * s, cy + 12 * s]], true, 'S');
      } else {
        page.polyline([[cx + 20 * s, cy], [cx + 46 * s, cy - 21 * s], [cx + 43 * s, cy], [cx + 46 * s, cy + 21 * s]], true, 'S');
        page.polyline([[cx - 8 * s, cy - 12 * s], [cx + 9 * s, cy - 22 * s], [cx + 16 * s, cy - 10 * s]], true, 'S');
        page.polyline([[cx - 3 * s, cy + 12 * s], [cx + 12 * s, cy + 22 * s], [cx + 16 * s, cy + 10 * s]], true, 'S');
      }
    });
    paint(3, () => {
      drawKawaiiFace(page, cx - 17 * s, cy - 1 * s, s * 0.82, 'happy');
      page.arc(cx + 1 * s, cy, 7 * s, 9 * s, -70, 70, 10, 'S');
      if (fishStyle === 'streamlined-koi') {
        page.curve(cx - 2 * s, cy - 12 * s, cx + 8 * s, cy - 19 * s, cx + 18 * s, cy - 15 * s, cx + 21 * s, cy - 7 * s, 'S');
        page.curve(cx + 1 * s, cy + 9 * s, cx + 12 * s, cy + 17 * s, cx + 22 * s, cy + 13 * s, cx + 25 * s, cy + 5 * s, 'S');
      } else if (fishStyle === 'slim-guppy') {
        page.circle(cx + 3 * s, cy - 8 * s, 2.2 * s, 'S');
        page.circle(cx + 11 * s, cy - 6 * s, 1.8 * s, 'S');
      }
    });
    paint(4, () => {
      drawAccent(page, cx, cy, s, 'bubbles');
      if (fishStyle === 'deep-fan') {
        page.arc(cx + 34 * s, cy, 11 * s, 18 * s, -65, 65, 8, 'S');
      } else if (fishStyle === 'flowing-betta') {
        page.curve(cx + 20 * s, cy - 18 * s, cx + 35 * s, cy - 38 * s, cx + 49 * s, cy - 32 * s, cx + 43 * s, cy - 16 * s, 'S');
      } else if (fishStyle === 'streamlined-koi') {
        page.circle(cx + 5 * s, cy - 5 * s, 3 * s, 'S');
        page.circle(cx + 17 * s, cy + 5 * s, 2.5 * s, 'S');
      } else {
        page.polyline([[cx + 27 * s, cy - 6 * s], [cx + 38 * s, cy - 15 * s], [cx + 43 * s, cy - 5 * s]], false, 'S');
      }
    });
  } else if (arch === 'turtle') {
    paint(1, () => {
      page.arc(cx - 4 * s, cy + 10 * s, 28 * s, 24 * s, 180, 360, 16, 'S');
      page.line(cx - 32 * s, cy + 10 * s, cx + 24 * s, cy + 10 * s);
    });
    paint(2, () => {
      page.circle(cx + 30 * s, cy + 2 * s, 13 * s, 'S');
      page.ellipse(cx - 20 * s, cy + 18 * s, 8 * s, 6 * s, 'S');
      page.ellipse(cx + 12 * s, cy + 18 * s, 8 * s, 6 * s, 'S');
      page.polyline([[cx - 32 * s, cy + 10 * s], [cx - 40 * s, cy + 14 * s], [cx - 30 * s, cy + 14 * s]], false, 'S');
    });
    paint(3, () => {
      page.setFill('#111111');
      page.circle(cx + 33 * s, cy - 1 * s, 2.8 * s, 'F');
      page.arc(cx + 33 * s, cy + 4 * s, 4 * s, 3 * s, 15, 165, 8, 'S');
      page.polyline([[cx - 16 * s, cy + 10 * s], [cx - 10 * s, cy - 8 * s], [cx + 4 * s, cy - 8 * s], [cx + 10 * s, cy + 10 * s]], false, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx, cy, s, accent);
      page.line(cx - 38 * s, cy + 25 * s, cx + 38 * s, cy + 25 * s);
    });
  } else if (arch === 'dino') {
    paint(1, () => {
      page.ellipse(cx - 4 * s, cy + 12 * s, 24 * s, 22 * s, 'S');
      page.ellipse(cx + 12 * s, cy - 16 * s, 20 * s, 16 * s, 'S');
    });
    paint(2, () => {
      page.curve(cx - 26 * s, cy + 18 * s, cx - 44 * s, cy + 22 * s, cx - 44 * s, cy + 4 * s, cx - 24 * s, cy + 4 * s, 'S');
      page.ellipse(cx - 14 * s, cy + 34 * s, 8 * s, 7 * s, 'S');
      page.ellipse(cx + 10 * s, cy + 34 * s, 8 * s, 7 * s, 'S');
      // Cute spikes along back
      page.polyline([[cx - 18 * s, cy - 6 * s], [cx - 26 * s, cy - 12 * s], [cx - 15 * s, cy - 14 * s]], false, 'S');
      page.polyline([[cx - 12 * s, cy - 18 * s], [cx - 18 * s, cy - 26 * s], [cx - 6 * s, cy - 24 * s]], false, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx + 14 * s, cy - 16 * s, s * 0.85, 'happy');
      page.circle(cx - 10 * s, cy + 12 * s, 5 * s, 'S');
      page.circle(cx + 4 * s, cy + 18 * s, 3.5 * s, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx + 10 * s, cy - 14 * s, s, accent);
      page.ellipse(cx - 2 * s, cy + 43 * s, 28 * s, 3.5 * s, 'S');
    });
  } else if (arch === 'unicorn') {
    paint(1, () => {
      page.ellipse(cx, cy - 10 * s, 26 * s, 23 * s, 'S');
      page.ellipse(cx, cy + 24 * s, 20 * s, 19 * s, 'S');
    });
    paint(2, () => {
      // Spiral horn
      page.polyline([[cx - 5 * s, cy - 32 * s], [cx, cy - 52 * s], [cx + 5 * s, cy - 32 * s]], true, 'S');
      page.polyline([[cx - 22 * s, cy - 22 * s], [cx - 17 * s, cy - 40 * s], [cx - 8 * s, cy - 30 * s]], false, 'S');
      page.polyline([[cx + 22 * s, cy - 22 * s], [cx + 17 * s, cy - 40 * s], [cx + 8 * s, cy - 30 * s]], false, 'S');
      page.ellipse(cx - 11 * s, cy + 41 * s, 7 * s, 5 * s, 'S');
      page.ellipse(cx + 11 * s, cy + 41 * s, 7 * s, 5 * s, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx, cy - 10 * s, s, 'happy');
      page.line(cx - 3.5 * s, cy - 37 * s, cx + 3.5 * s, cy - 39 * s);
      page.line(cx - 2.5 * s, cy - 43 * s, cx + 2.5 * s, cy - 45 * s);
      page.curve(cx + 18 * s, cy + 22 * s, cx + 40 * s, cy + 16 * s, cx + 38 * s, cy + 36 * s, cx + 20 * s, cy + 34 * s, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx, cy - 10 * s, s, 'star');
      page.ellipse(cx, cy + 47 * s, 24 * s, 3.5 * s, 'S');
    });
  } else if (arch === 'dessert-cup' || arch === 'dessert-cake') {
    paint(1, () => {
      if (arch === 'dessert-cup') {
        page.polyline([
          [cx - 24 * s, cy - 4 * s],
          [cx + 24 * s, cy - 4 * s],
          [cx + 18 * s, cy + 38 * s],
          [cx - 18 * s, cy + 38 * s],
        ], true, 'S');
      } else {
        page.roundRect(cx - 28 * s, cy - 4 * s, 56 * s, 40 * s, 6 * s, 'S');
      }
    });
    paint(2, () => {
      // Swirl frosting / lid
      page.arc(cx, cy - 4 * s, 26 * s, 22 * s, 180, 360, 16, 'S');
      page.circle(cx, cy - 28 * s, 6 * s, 'S');
      page.curve(cx, cy - 34 * s, cx + 4 * s, cy - 42 * s, cx + 10 * s, cy - 42 * s, cx + 12 * s, cy - 38 * s, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx, cy + 16 * s, s * 0.9, 'happy');
      // Drip line
      page.curve(cx - 24 * s, cy - 4 * s, cx - 14 * s, cy + 8 * s, cx - 6 * s, cy - 6 * s, cx, cy + 4 * s, 'S');
      page.curve(cx, cy + 4 * s, cx + 8 * s, cy + 10 * s, cx + 16 * s, cy - 6 * s, cx + 24 * s, cy - 4 * s, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx, cy, s, accent);
      page.line(cx - 12 * s, cy - 16 * s, cx - 8 * s, cy - 14 * s);
      page.line(cx + 8 * s, cy - 18 * s, cx + 13 * s, cy - 15 * s);
      page.line(cx - 2 * s, cy - 12 * s, cx + 3 * s, cy - 11 * s);
    });
  } else if (arch === 'vehicle-boat') {
    // Rescue boat: a hull, raised cabin, porthole, rescue ring and waterline.
    paint(1, () => {
      page.polyline([
        [cx - 40 * s, cy + 2 * s],
        [cx + 40 * s, cy + 2 * s],
        [cx + 30 * s, cy + 24 * s],
        [cx - 28 * s, cy + 24 * s],
      ], true, 'S');
    });
    paint(2, () => {
      page.roundRect(cx - 17 * s, cy - 24 * s, 34 * s, 25 * s, 5 * s, 'S');
      page.line(cx - 11 * s, cy - 15 * s, cx + 11 * s, cy - 15 * s);
      page.circle(cx + 25 * s, cy + 10 * s, 7 * s, 'S');
      page.circle(cx + 25 * s, cy + 10 * s, 3 * s, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx, cy - 12 * s, s * 0.62, 'happy');
      page.line(cx - 25 * s, cy + 11 * s, cx - 9 * s, cy + 11 * s);
      page.line(cx - 25 * s, cy + 16 * s, cx - 5 * s, cy + 16 * s);
    });
    paint(4, () => {
      page.polyline([
        [cx - 43 * s, cy + 31 * s],
        [cx - 28 * s, cy + 27 * s],
        [cx - 12 * s, cy + 31 * s],
        [cx + 4 * s, cy + 27 * s],
        [cx + 20 * s, cy + 31 * s],
        [cx + 38 * s, cy + 27 * s],
      ], false, 'S');
      page.line(cx - 12 * s, cy - 24 * s, cx - 12 * s, cy - 31 * s);
      page.circle(cx - 12 * s, cy - 33 * s, 3 * s, 'S');
    });
  } else {
    // Vehicle (truck / rescue / air)
    paint(1, () => {
      page.roundRect(cx - 34 * s, cy - 12 * s, 68 * s, 32 * s, 8 * s, 'S');
    });
    paint(2, () => {
      page.roundRect(cx - 18 * s, cy - 28 * s, 36 * s, 18 * s, 6 * s, 'S');
      page.circle(cx - 18 * s, cy + 22 * s, 10 * s, 'S');
      page.circle(cx + 18 * s, cy + 22 * s, 10 * s, 'S');
      page.circle(cx - 18 * s, cy + 22 * s, 4 * s, 'S');
      page.circle(cx + 18 * s, cy + 22 * s, 4 * s, 'S');
    });
    paint(3, () => {
      drawKawaiiFace(page, cx, cy + 3 * s, s * 0.85, 'happy');
      page.roundRect(cx - 12 * s, cy - 24 * s, 24 * s, 10 * s, 3 * s, 'S');
    });
    paint(4, () => {
      drawAccent(page, cx, cy - 2 * s, s, 'star');
      page.line(cx - 42 * s, cy + 33 * s, cx + 42 * s, cy + 33 * s);
    });
  }
}

export function stepInstruction(subject, stepNum) {
  const arch = subject.archetype || 'pet-sitting';
  if (stepNum === 1) {
    if (arch === 'vehicle-boat') return 'Sketch a long, shallow hull with a pointed front.';
    if (arch === 'vehicle-truck') return 'Draw the rounded body rectangle first.'
    if (arch === 'dessert-cup' || arch === 'dessert-cake') return 'Sketch the main cup or cake base lightly.';
    return `Start with simple circles for the ${subject.name.toLowerCase()} head and body.`;
  }
  if (stepNum === 2) {
    if (arch === 'vehicle-boat') return 'Add the raised cabin, porthole, and rescue ring.';
    if (arch === 'vehicle-truck') return 'Add the cab roof and two big round wheels.'
    if (arch === 'dessert-cup' || arch === 'dessert-cake') return 'Top it with puffy frosting and a cherry.';
    if (arch === 'bird') return 'Draw both wings and two little feet.';
    if (arch === 'fish') return 'Add the tail fin, top fin, and side fin.';
    if (arch === 'turtle') return 'Add the head, four legs, and tiny tail.';
    return 'Add the ears, paws, and cute tail.';
  }
  if (stepNum === 3) {
    if (arch === 'vehicle-boat') return 'Give the cabin friendly eyes and a smiling face.';
    return 'Draw big sparkly eyes, a happy smile, and details.';
  }
  return subject.tip || 'Add final accents, trace neatly, and color it in!';
}
