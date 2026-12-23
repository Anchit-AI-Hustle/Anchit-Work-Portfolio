/* The plan: a live, dimensioned outline of the piece at the sizes typed in.
 * It is what a small phone and a browser without 3D see, and it is always the
 * true proportion of the numbers beside it. */
const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FRONT = { screen: 1, board: 1, label: 1, clip: 1, stand: 1, cap: 1, cover: 1, bin: 1, planter: 1, bookend: 1, steps: 1, brush: 1 };

export function sizeOf(p, m) {
  const get = (r) => {
    const f = p.fields.find((x) => x.role === r);
    if (!f) return null;
    const v = Number((m || {})[f.label]);
    return { label: f.label, mm: v > 0 ? Math.min(Math.max(v, f.min), f.max) : f.def };
  };
  return { w: get('w'), d: get('d'), h: get('h'), x: get('x') };
}

export function plan(p, m) {
  const s = sizeOf(p, m);
  const front = FRONT[p.form] && s.h;
  const across = s.w || s.d || s.x || s.h;
  const down = front ? s.h : (s.w ? s.d || s.h : s.h) || (s.x !== across && s.x) || null;
  const w = across.mm, h = down ? down.mm : w * 0.62;
  const k = Math.min(300 / w, 190 / h), W = Math.max(w * k, 14), H = Math.max(h * k, 14);
  const x = 200 - W / 2, y = 140 - H / 2;
  const line = (a, b, c, d) => `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}"/>`;
  let inner = '';
  if (p.form === 'tray' || p.form === 'divider' || p.form === 'ring') {
    const cols = Math.max(1, Math.min(8, Math.round(w / 115)));
    for (let i = 1; i < cols; i++) inner += line(x + W * i / cols, y, x + W * i / cols, y + H);
    for (let i = 0; i < cols; i++) {
      const rows = Math.max(1, Math.min(6, Math.round(h / 110) - (i % 2)));
      for (let j = 1; j < rows; j++) inner += line(x + W * i / cols, y + H * j / rows, x + W * (i + 1) / cols, y + H * j / rows);
    }
  } else if (p.form === 'steps') inner = line(x, y + H / 3, x + W, y + H / 3) + line(x, y + H * 2 / 3, x + W, y + H * 2 / 3);
  else if (p.form === 'screen') for (let i = 1; i < 12; i++) inner += line(x + W * i / 12, y, x + W * i / 12, y + H);
  return `<svg class="plan" viewBox="0 0 400 280" role="img" aria-label="${e(`Plan of the ${p.name}: ${across.label} ${across.mm} mm${down ? `, ${down.label} ${down.mm} mm` : ''}`)}">
<g fill="none" stroke="currentColor" stroke-width="1" opacity=".6">${inner}</g>
<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="5" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width="2"/>
<g class="plan-dim" stroke-width="1.2">${line(x, y + H + 14, x + W, y + H + 14)}${line(x, y + H + 9, x, y + H + 19)}${line(x + W, y + H + 9, x + W, y + H + 19)}${down ? line(x - 14, y, x - 14, y + H) + line(x - 19, y, x - 9, y) + line(x - 19, y + H, x - 9, y + H) : ''}</g>
<text class="plan-num" x="200" y="${(y + H + 31).toFixed(1)}" text-anchor="middle">${across.mm} mm</text>${down ? `<text class="plan-num" transform="translate(${(x - 21).toFixed(1)} 140) rotate(-90)" text-anchor="middle">${down.mm} mm</text>` : ''}</svg>`;
}
