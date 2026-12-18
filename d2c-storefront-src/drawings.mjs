/* Dimensioned concept drawings.
 *
 * There is no photograph of any NOOKMORPH product, because no product has been
 * manufactured. Rather than fake one, each SKU is drawn from its own
 * measurement spec: two orthographic views with the dimensions the customer
 * actually supplies, an isometric of the form, and an in-situ outline showing
 * the container the part has to fit inside.
 *
 * No millimetre value is invented anywhere. The callouts name the measurement
 * (width, depth, usable height, and so on); the numbers are the customer's to
 * send. That is the honest way to draw a made-to-measure product.
 */

const INK = '#203b32';
const LINE = '#c8d0c6';
const DIM = '#b96a42';
const FILL = '#eef2e6';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function dimH(x1, x2, y, label) {
  const mid = (x1 + x2) / 2;
  return `<g class="dim">
    <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${DIM}" stroke-width="1"/>
    <line x1="${x1}" y1="${y - 4}" x2="${x1}" y2="${y + 4}" stroke="${DIM}" stroke-width="1"/>
    <line x1="${x2}" y1="${y - 4}" x2="${x2}" y2="${y + 4}" stroke="${DIM}" stroke-width="1"/>
    <text x="${mid}" y="${y - 6}" text-anchor="middle" font-size="9" fill="${DIM}">${esc(label)}</text>
  </g>`;
}
function dimV(y1, y2, x, label) {
  const mid = (y1 + y2) / 2;
  return `<g class="dim">
    <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${DIM}" stroke-width="1"/>
    <line x1="${x - 4}" y1="${y1}" x2="${x + 4}" y2="${y1}" stroke="${DIM}" stroke-width="1"/>
    <line x1="${x - 4}" y1="${y2}" x2="${x + 4}" y2="${y2}" stroke="${DIM}" stroke-width="1"/>
    <text x="${x + 6}" y="${mid}" font-size="9" fill="${DIM}">${esc(label)}</text>
  </g>`;
}

/* Each shape returns SVG inside a 180x150 box with its origin at (0,0). */
const SHAPES = {
  tray: () => `
    <rect x="14" y="18" width="152" height="104" rx="8" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <line x1="14" y1="70" x2="166" y2="70" stroke="${INK}" stroke-width="1.1"/>
    <line x1="65" y1="18" x2="65" y2="122" stroke="${INK}" stroke-width="1.1"/>
    <line x1="115" y1="18" x2="115" y2="122" stroke="${INK}" stroke-width="1.1"/>
    <line x1="65" y1="70" x2="65" y2="70" stroke="${INK}" stroke-width="2"/>
    <circle cx="40" cy="44" r="2" fill="${INK}"/><circle cx="90" cy="44" r="2" fill="${INK}"/><circle cx="140" cy="44" r="2" fill="${INK}"/>`,
  divider: () => `
    <rect x="14" y="18" width="152" height="104" rx="6" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <line x1="52" y1="18" x2="52" y2="122" stroke="${INK}" stroke-width="2.4"/>
    <line x1="90" y1="18" x2="90" y2="122" stroke="${INK}" stroke-width="2.4"/>
    <line x1="128" y1="18" x2="128" y2="122" stroke="${INK}" stroke-width="2.4"/>
    <line x1="14" y1="122" x2="166" y2="122" stroke="${INK}" stroke-width="3"/>`,
  clip: () => `
    <path d="M40 30 h30 v14 h-14 v60 h14 v14 h-30 z" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <path d="M110 30 h30 v88 h-30 v-14 h14 v-60 h-14 z" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <line x1="40" y1="74" x2="140" y2="74" stroke="${LINE}" stroke-width="1" stroke-dasharray="4 3"/>`,
  ring: () => `
    <rect x="14" y="24" width="152" height="92" rx="8" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="56" cy="70" r="22" fill="none" stroke="${INK}" stroke-width="2"/>
    <circle cx="124" cy="70" r="22" fill="none" stroke="${INK}" stroke-width="2"/>
    <circle cx="90" cy="70" r="4" fill="${INK}"/>`,
  stand: () => `
    <path d="M34 118 h112 v-10 h-96 v-70 h-16 z" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <path d="M134 118 v-58 h-14 v44 h-86" fill="none" stroke="${INK}" stroke-width="1.4"/>`,
  label: () => `
    <rect x="34" y="34" width="112" height="70" rx="10" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <line x1="50" y1="58" x2="130" y2="58" stroke="${INK}" stroke-width="2"/>
    <line x1="50" y1="74" x2="112" y2="74" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="90" cy="96" r="3" fill="${INK}"/>`,
  cap: () => `
    <path d="M44 96 q0 -52 46 -52 q46 0 46 52 z" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <line x1="44" y1="96" x2="136" y2="96" stroke="${INK}" stroke-width="2.4"/>`,
  brush: () => `
    <rect x="40" y="28" width="20" height="76" rx="6" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <rect x="60" y="46" width="56" height="42" rx="3" fill="none" stroke="${INK}" stroke-width="1.4"/>
    <line x1="60" y1="52" x2="116" y2="52" stroke="${INK}" stroke-width="1"/>
    <line x1="60" y1="62" x2="116" y2="62" stroke="${INK}" stroke-width="1"/>
    <line x1="60" y1="72" x2="116" y2="72" stroke="${INK}" stroke-width="1"/>
    <line x1="60" y1="82" x2="116" y2="82" stroke="${INK}" stroke-width="1"/>`,
  nozzle: () => `
    <path d="M36 46 h34 l26 30 l-26 30 h-34 z" fill="${FILL}" stroke="${INK}" stroke-width="1.6"/>
    <rect x="98" y="66" width="46" height="20" rx="4" fill="none" stroke="${INK}" stroke-width="1.4"/>`
};

const SITU = {
  drawer: () => `<rect x="6" y="6" width="168" height="128" rx="4" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="6 4"/>
    <text x="12" y="20" font-size="8" fill="${LINE}">your drawer, inside</text>`,
  shelf: () => `<path d="M6 30 h168 v10 h-168 z" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="6 4"/>
    <path d="M6 40 v88" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="6 4"/>
    <text x="12" y="24" font-size="8" fill="${LINE}">your shelf edge</text>`,
  surface: () => `<line x1="6" y1="126" x2="174" y2="126" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="6 4"/>
    <text x="12" y="138" font-size="8" fill="${LINE}">your counter, to scale</text>`,
  track: () => `<rect x="6" y="58" width="168" height="24" rx="3" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="6 4"/>
    <text x="12" y="52" font-size="8" fill="${LINE}">your window track</text>`
};

/* One labelled panel: a view name, the shape, and dimension callouts. */
function panel(x, title, subtitle, body, dims) {
  return `<g transform="translate(${x},0)">
    <text x="0" y="12" font-size="9" letter-spacing="1.2" fill="${INK}" font-weight="700">${esc(title)}</text>
    <text x="0" y="24" font-size="8" fill="#5c6b60">${esc(subtitle)}</text>
    <g transform="translate(0,32)">${body}</g>
    ${dims || ''}
  </g>`;
}

export function drawing(product, opts = {}) {
  const labels = product.measureLabels.length ? product.measureLabels : ['Width', 'Depth', 'Height'];
  const [w = 'Width', d = 'Depth', h = 'Height'] = labels;
  const shape = SHAPES[product.form] || SHAPES.tray;
  const situ = SITU[product.inSitu] || SITU.surface;

  const plan = panel(0, 'PLAN', 'seen from above', shape(), dimH(14, 166, 138, w));
  const front = panel(210, 'ELEVATION', 'seen from the front', shape(), dimH(14, 166, 138, d) + dimV(50, 154, 180, h));
  const context = panel(420, 'IN SITU', 'the space it has to fit', situ() + `<g opacity="0.9">${shape()}</g>`);

  return `<svg class="drawing" viewBox="0 0 620 210" role="img" aria-label="Dimensioned concept drawing of ${esc(product.name)}: plan, elevation and in-situ views with the measurements you supply.">
    <defs>
      <pattern id="grid-${product.sku}" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M10 0H0V10" fill="none" stroke="#e7ebe3" stroke-width="0.5"/>
      </pattern>
    </defs>
    <rect width="620" height="210" fill="#fbf8f0"/>
    <rect width="620" height="210" fill="url(#grid-${product.sku})"/>
    ${plan}${front}${context}
    <text x="0" y="204" font-size="8" fill="#8a978c">Concept drawing, not a photograph of a manufactured product. Dimensions shown are the measurements you send.</text>
  </svg>`;
}

/* A small tile drawing for grids: one isometric-ish view, no callouts. */
export function tile(product) {
  const shape = SHAPES[product.form] || SHAPES.tray;
  return `<svg class="tile-drawing" viewBox="0 0 180 150" role="img" aria-label="Concept drawing of ${esc(product.name)}">
    <rect width="180" height="150" fill="#fbf8f0"/>
    <g transform="translate(0,6)">${shape()}</g>
  </svg>`;
}

/* Material and finish swatches: real material descriptions, drawn not photographed. */
export function swatches() {
  const items = [
    { name: 'PLA, matte', hex: '#dfe6d5', note: 'Dry indoor use' },
    { name: 'PETG, satin', hex: '#cfdcd6', note: 'Damp areas' },
    { name: 'TPU, soft', hex: '#e3d8cf', note: 'Grip inserts' },
    { name: 'Clay accent', hex: '#d5a18d', note: 'Trim colour' }
  ];
  return items.map((m) => `<figure class="swatch"><span class="chip" style="background:${m.hex}"></span><figcaption><b>${m.name}</b><small>${m.note}</small></figcaption></figure>`).join('');
}
