/* The live model.
 *
 * Every design is built from its own measurements, so the piece on screen is
 * the proportion the shopper typed. Nothing draws unless something moved: no
 * loop runs while the page is still. */
import {
  ACESFilmicToneMapping, Box3, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, EdgesGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, LatheGeometry, LineBasicMaterial,
  LineSegments, Mesh, MeshPhysicalMaterial, PCFShadowMap, Path, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator,
  Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer
} from 'three';

const ACCENT = '#d3ee62', MARK = '#ff8a4c';
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

/* ---------- surface: how each way of making actually looks ---------- */
const PATTERN = {
  fdm: 'float g = sin(vP.y * 190.0); n += vec3(0.0, g * 0.13, 0.0);',
  laser: 'float g = sin(vP.x * 9.0 + sin(vP.z * 31.0 + vP.y * 17.0) * 1.4) * 0.5 + sin(vP.z * 120.0) * 0.25; tint = 1.0 + g * 0.10;',
  stitch: 'float g = sin(vP.x * 330.0) * sin(vP.y * 330.0 + vP.z * 330.0); n += vec3(g * 0.10); tint = 1.0 + g * 0.05;',
  press: 'vec2 q = abs(fract(vP.xz * 6.0) - 0.5); float g = step(0.475, max(q.x, q.y)); tint = 1.0 + g * 0.5;',
  vinyl: '', cast: 'float g = fract(sin(dot(floor(vP * 150.0), vec3(12.9, 78.2, 37.7))) * 43758.5); tint = 0.96 + g * 0.08;'
};
function material(hex, method, clear) {
  const m = new MeshPhysicalMaterial({
    color: new Color(hex), side: DoubleSide, metalness: 0,
    roughness: method === 'fdm' ? 0.58 : method === 'cast' ? 0.8 : method === 'vinyl' ? 0.42 : 0.86,
    clearcoat: method === 'fdm' ? 0.18 : 0, clearcoatRoughness: 0.5
  });
  if (clear) Object.assign(m, { transparent: true, opacity: 0.36, roughness: 0.06, clearcoat: 1 });
  const code = clear ? '' : PATTERN[method] || '';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 n = vec3(0.0); float tint = 1.0; ${code} float fade = clamp(1.6 - length(fwidth(vP)) * 60.0, 0.0, 1.0); normal = normalize(normal + n * fade); diffuseColor.rgb *= mix(1.0, tint, max(fade, 0.35)); }`);
  };
  m.customProgramCacheKey = () => method + (clear ? '-clear' : '');
  return m;
}

/* ---------- small solid helpers, all sitting on y = 0 ---------- */
function rr(w, d, r) {
  const s = new Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2.01, d / 2.01);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const up = (g) => g.rotateX(-Math.PI / 2);
const slab = (w, d, h, r) => up(new ExtrudeGeometry(rr(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 6 }));
function ringWall(w, d, h, t, r) {
  const s = rr(w, d, r), hole = new Path(rr(w - 2 * t, d - 2 * t, Math.max(r - t, 0.001)).getPoints(6).reverse());
  s.holes.push(hole);
  return up(new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }));
}
const box = (w, h, d) => new BoxGeometry(w, h, d).translate(0, h / 2, 0);
const profile = (pts, width) => { const s = new Shape(pts.map(([x, y]) => new Vector2(x, y))); return new ExtrudeGeometry(s, { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2); };

/* A flat sheet whose far end is still rolled, the way it arrives. */
function rolledSheet(w, d, t) {
  const R = clamp(d * 0.07, 0.03, 0.09), turns = 2.1, flat = d * 0.8, N = 90, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N; let z, y;
    if (u < 0.55) { z = -d / 2 + flat * (u / 0.55); y = 0; }
    else { const a = (u - 0.55) / 0.45 * turns * Math.PI * 2, r = R * (1 - 0.2 * a / (turns * Math.PI * 2)); z = -d / 2 + flat + Math.sin(a) * r; y = R - Math.cos(a) * r; }
    pos.push(-w / 2, y + t, z, w / 2, y + t, z);
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- the forms. Sizes arrive scaled so the longest side is about 1. ---------- */
/* Each part: [geometry, [x, y, z], [explode x, y, z], accent?] */
const FORMS = {
  tray({ w, d, h, mm, method }) {
    if (method === 'cast') {
      const H = 0.13, t = 0.03, dish = [[ringWall(w, d, H, t, 0.09), [0, 0, 0], [0, 0, 0]], [slab(w - t, d - t, 0.04, 0.07), [0, 0, 0], [0, 0, 0]]];
      for (let i = 0; i < 5; i++) dish.push([slab(w * 0.045, d * 0.62, 0.035, 0.012), [(i - 2) * w * 0.15, 0.04, 0], [0, 0.12, 0], true]);
      return dish;
    }
    const out = [], cols = clamp(Math.round(mm.w / 115), 1, 8), t = Math.min(0.012, w / 40), gap = 0.008;
    for (let i = 0; i < cols; i++) {
      const rows = clamp(Math.round(mm.d / 110) - (i % 2), 1, 6), bw = w / cols, bd = d / rows;
      for (let j = 0; j < rows; j++) {
        const x = -w / 2 + bw * (i + 0.5), z = -d / 2 + bd * (j + 0.5), hot = i === cols - 1 && j === 0 && cols * rows > 1;
        const lift = 0.16 + ((i * 2 + j * 3) % 4) * 0.07;
        out.push([ringWall(bw - gap, bd - gap, h, t, 0.022), [x, 0, z], [x * 0.5, lift, z * 0.5], hot]);
        out.push([slab(bw - gap - t, bd - gap - t, t, 0.02), [x, 0, z], [x * 0.5, lift, z * 0.5], hot]);
      }
    }
    return out;
  },
  divider({ w, d, h, mm, method }) {
    const t = 0.014, out = [], nx = clamp(Math.round(mm.w / 120), 2, 6), nz = method === 'laser' && mm.d > 200 ? clamp(Math.round(mm.d / 150), 1, 4) : 1;
    for (let i = 0; i <= nx; i++) out.push([box(t, h, d), [-w / 2 + t / 2 + (w - t) * i / nx, 0, 0], [0, 0.22 + (i % 2) * 0.08, 0], i === 1]);
    for (let j = 0; j <= nz; j++) out.push([box(w, method === 'fdm' ? h * 0.3 : h, t), [0, 0, -d / 2 + t / 2 + (d - t) * j / nz], [0, -0.02, (j / nz - 0.5) * 0.3]]);
    return out;
  },
  steps({ w, d, h }) {
    const out = [], t = 0.016;
    for (let i = 0; i < 3; i++) {
      const y = h * (i + 1) / 3, z = d / 2 - d * (i + 0.5) / 3;
      out.push([box(w, t, d / 3 + t), [0, y - t, z], [0, 0.12 + i * 0.09, 0], i === 2], [box(w, h / 3, t), [0, y - h / 3, z + d / 6], [0, 0.04 + i * 0.05, 0.16]]);
    }
    for (const s of [-1, 1]) out.push([profile([[-d / 2, 0], [d / 2, 0], [d / 2, h], [d / 6, h], [d / 6, h * 2 / 3], [-d / 6, h * 2 / 3], [-d / 6, h / 3], [-d / 2, h / 3]], t).rotateY(Math.PI / 2), [s * (w / 2 - t), 0, 0], [s * 0.18, 0, 0]]);
    return out;
  },
  clip({ w, h }) {
    const t = 0.055, H = clamp(h, 0.16, 0.5), L = 0.42, W = clamp(w, 0.16, 0.5);
    const c = () => profile([[0, 0], [L, 0], [L, t], [t, t], [t, t + H], [L * 0.8, t + H], [L * 0.8, t * 0.6 + H * 0.82], [L * 0.8 + 0.03, t * 0.6 + H * 0.82], [L * 0.8 + 0.03, 2 * t + H], [0, 2 * t + H]], W);
    return [[c(), [-0.45, 0, -0.18], [-0.12, 0, 0]], [c().rotateY(0.5), [0.06, 0, 0.12], [0.14, 0, 0.1], true]];
  },
  ring({ w, d, h, method, mm }) {
    if (method === 'cast') {
      const r = 0.2, lip = [[0, 0], [r, 0], [r + 0.012, 0.03], [r, 0.036], [r - 0.02, 0.018], [0, 0.018]].map(([x, y]) => new Vector2(x, y));
      return [0, 1, 2, 3].map((i) => [new LatheGeometry(lip, 56), i < 3 ? [-0.18, i * 0.04, 0] : [0.27, 0, 0.12], i < 3 ? [0, i * 0.16, 0] : [0.08, 0, 0.05], i === 3]);
    }
    const n = clamp(Math.round(mm.w / 90), 2, 5), nz = clamp(Math.round(mm.d / 90), 1, 4), H = clamp(h, 0.06, 0.18);
    const s = rr(w, d, 0.03);
    for (let i = 0; i < n; i++) for (let j = 0; j < nz; j++) { const r = Math.min(w / n, d / nz) * 0.38, q = new Path(); q.absarc(-w / 2 + w * (i + 0.5) / n, -d / 2 + d * (j + 0.5) / nz, r, 0, Math.PI * 2, true); s.holes.push(q); }
    return [[up(new ExtrudeGeometry(s, { depth: H * 0.4, bevelEnabled: false, curveSegments: 28 })), [0, H * 0.6, 0], [0, 0.26, 0]], [slab(w, d, 0.014, 0.03), [0, 0, 0], [0, 0, 0], true], [ringWall(w, d, H * 0.6, 0.014, 0.03), [0, 0, 0], [0, 0.1, 0]]];
  },
  stand({ w }) {
    const W = clamp(w, 0.3, 0.9), L = 0.42, t = 0.03;
    return [[profile([[-L / 2, 0], [L / 2, 0], [L / 2, 0.09], [L / 2 - t, 0.09], [L / 2 - t, t], [-L / 2, t]], W).rotateY(-Math.PI / 2), [0, 0, 0], [0, 0, 0]],
      [profile([[-L / 2, 0], [-L / 2 + t, 0], [-L * 0.1 + t, 0.46], [-L * 0.1, 0.46]].map(([x, y]) => [x + L * 0.25, y]), W * 0.86).rotateY(-Math.PI / 2), [0, t, 0], [0, 0.2, 0], true]];
  },
  label({ w, h, method }) {
    const W = clamp(w, 0.4, 0.95), H = clamp(h, 0.18, 0.95), t = method === 'vinyl' ? 0.006 : 0.03, out = [];
    const many = method === 'vinyl' ? 3 : 1;
    for (let i = 0; i < many; i++) {
      const s = many === 1 ? 1 : 0.62, tilt = 0.16 + i * 0.06, z = i * 0.14 - (many > 1 ? 0.14 : 0), x = many > 1 ? (i - 1) * 0.24 : 0;
      const put = (g) => g.rotateX(-tilt);
      out.push([put(new ExtrudeGeometry(rr(W * s, H * s, 0.035), { depth: t, bevelEnabled: false }).translate(0, H * s / 2, 0)), [x, 0, z], [0, 0, 0], i === 1]);
      out.push([put(box(W * s * 0.62, H * s * 0.1, 0.012).translate(0, H * s * 0.56, t + 0.006)), [x, 0, z], [0, 0, 0.12], i !== 1]);
      out.push([put(box(W * s * 0.4, H * s * 0.06, 0.012).translate(0, H * s * 0.34, t + 0.006)), [x, 0, z], [0, 0, 0.12], i !== 1]);
    }
    if (many === 1) out.push([box(W * 0.5, 0.03, 0.16), [0, 0, -0.05], [0, 0, -0.18]]);
    return out;
  },
  cap() {
    const pts = (r, h) => [[0, h], [r * 0.9, h], [r, h - 0.03], [r * 1.03, 0], [r * 0.9, 0], [r * 0.86, h - 0.06], [0, h - 0.06]].map(([x, y]) => new Vector2(x, y));
    return [[new LatheGeometry(pts(0.24, 0.24), 56), [-0.24, 0, 0], [-0.06, 0.12, 0]], [new LatheGeometry(pts(0.16, 0.2), 48), [0.24, 0, 0.14], [0.08, 0.06, 0.05], true], [new CylinderGeometry(0.08, 0.08, 0.14, 40).translate(0, 0.07, 0), [-0.24, 0, 0], [0, 0, 0]]];
  },
  brush() {
    const out = [[slab(0.12, 0.44, 0.07, 0.05), [0, 0.02, 0.2], [0, 0, 0.16]], [slab(0.46, 0.1, 0.08, 0.02), [0, 0.02, -0.05], [0, 0, 0]]];
    for (let i = 0; i < 5; i++) out.push([box(0.05, 0.05, 0.24), [-0.18 + i * 0.09, 0.03, -0.21], [0, 0.05 + i * 0.02, -0.14], true]);
    return out;
  },
  nozzle() {
    const p = [[0.14, 0], [0.14, 0.22], [0.1, 0.28], [0.045, 0.62], [0.035, 0.62], [0.085, 0.28], [0.12, 0.22], [0.12, 0]].map(([x, y]) => new Vector2(x, y));
    return [[new LatheGeometry(p, 48).rotateZ(-Math.PI / 2 + 0.12), [-0.3, 0.15, 0], [0.12, 0, 0]], [new CylinderGeometry(0.155, 0.155, 0.07, 48, 1, true).rotateZ(Math.PI / 2), [-0.36, 0.16, 0], [-0.16, 0, 0], true]];
  },
  board({ w, h }) {
    const lean = -0.2, f = (g) => g.rotateX(lean), out = [[f(new ExtrudeGeometry(rr(w, h, 0.03), { depth: 0.02, bevelEnabled: false }).translate(0, h / 2, 0)), [0, 0, 0], [0, 0, 0]]];
    out.push([f(box(w * 0.86, h * 0.2, 0.014).translate(0, h * 0.5, 0.075)), [0, 0, 0], [0, 0, 0.22], true], [f(box(w * 0.86, 0.014, 0.07).translate(0, h * 0.5, 0.04)), [0, 0, 0], [0, 0, 0.12]]);
    for (let i = 0; i < 4; i++) out.push([f(new CylinderGeometry(0.011, 0.011, 0.08, 16).rotateX(Math.PI / 2).translate(-w * 0.33 + w * 0.22 * i, h * 0.28, 0.055)), [0, 0, 0], [0, 0, 0.18]]);
    out.push([f(box(w, 0.03, 0.05).translate(0, 0, 0.03)), [0, 0, 0], [0, 0, 0.08]]);
    return out;
  },
  screen({ w, h, method }) {
    const t = method === 'vinyl' ? 0.008 : 0.03, out = [];
    const fr = rr(w, h, 0.012); fr.holes.push(new Path(rr(w - 2 * t, h - 2 * t, 0.008).getPoints(4).reverse()));
    out.push([new ExtrudeGeometry(fr, { depth: 0.016, bevelEnabled: false }).translate(0, h / 2, 0), [0, 0, 0], [0, 0, 0.16], true]);
    const net = new PlaneGeometry(w - t, h - t).translate(0, h / 2, 0.008); net.userData.mesh = method === 'vinyl' ? 'film' : 'net';
    out.push([net, [0, 0, 0], [0, 0, 0]]);
    return out;
  },
  cover({ w, d, h, method }) {
    const flat = method === 'press', H = flat ? Math.max(h, 0.08) : h, r = flat ? 0.05 : 0.07;
    const g = new ExtrudeGeometry(rr(w - 0.05, d - 0.05, r), { depth: H - 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 10 });
    const out = [[up(g), [0, 0.025, 0], [0, flat ? 0.2 : 0.3, 0]], [ringWall(w + 0.012, d + 0.012, 0.035, 0.012, r + 0.02), [0, 0, 0], [0, flat ? 0.2 : 0.3, 0], true]];
    const ghost = box(w * 0.9, H * 0.92, d * 0.9); ghost.userData.mesh = 'ghost'; out.push([ghost, [0, 0, 0], [0, 0, 0]]);
    return out;
  },
  bin({ w, d, h }) {
    const t = 0.02, H = Math.max(h, 0.1), y = H * 0.7;
    return [[ringWall(w, d, H, t, 0.04), [0, 0, 0], [0, 0.18, 0]], [slab(w - t * 2, d - t * 2, 0.02, 0.03), [0, 0, 0], [0, 0, 0]], [ringWall(w + 0.012, d + 0.012, 0.035, 0.014, 0.045), [0, H - 0.03, 0], [0, 0.24, 0], true],
      [box(w * 0.32, 0.035, 0.012), [0, y, d / 2 + 0.03], [0, 0.18, 0.12], true], [box(0.02, 0.035, 0.03), [-w * 0.15, y, d / 2 + 0.015], [0, 0.18, 0.12], true], [box(0.02, 0.035, 0.03), [w * 0.15, y, d / 2 + 0.015], [0, 0.18, 0.12], true]];
  },
  sheet({ w, d }) { return [[rolledSheet(w, d, 0.004), [0, 0, 0], [0, 0.1, 0]]]; },
  planter({ w, d, h }) {
    const t = 0.03, out = [[ringWall(w, d, h, t, 0.05), [0, 0.03, 0], [0, 0.14, 0]], [slab(w - t, d - t, 0.03, 0.04), [0, 0.03, 0], [0, 0.14, 0]], [slab(w + 0.05, d + 0.05, 0.016, 0.06), [0, 0, 0], [0, 0, 0], true], [ringWall(w + 0.05, d + 0.05, 0.03, 0.012, 0.06), [0, 0, 0], [0, 0, 0], true]];
    const soil = slab(w - t * 1.6, d - t * 1.6, 0.01, 0.04); soil.userData.mesh = 'soil'; out.push([soil, [0, h * 0.86, 0], [0, 0.2, 0]]);
    for (let i = 0; i < 16; i++) { const leaf = new SphereGeometry(0.05, 10, 8).scale(0.32, 1.7 + (i % 3) * 0.5, 0.14).translate(0, 0.075, 0).rotateZ(Math.sin(i * 2.4) * 0.65).rotateY(i * 1.7); leaf.userData.mesh = 'leaf'; out.push([leaf, [(i / 15 - 0.5) * (w - 0.16), h * 0.86, Math.sin(i * 5) * d * 0.12], [0, 0.34, 0]]); }
    return out;
  },
  bookend({ d, h }) {
    const D = clamp(d, 0.3, 0.8) * 0.62, H = clamp(h, 0.4, 1) * 0.72, one = (s) => profile([[0, 0], [s * 0.24, 0], [s * 0.24, 0.045], [s * 0.05, H], [0, H]], D);
    const out = [[one(-1), [-0.2, 0, 0], [-0.18, 0, 0]], [one(1), [0.2, 0, 0], [0.18, 0, 0]]];
    [0.075, 0.05, 0.09, 0.06, 0.055].reduce((x, t, i) => { const g = box(t - 0.004, H * (0.72 + (i % 3) * 0.12), D * 0.85); g.userData.mesh = i % 2 ? 'ghost' : 'book'; out.push([g, [x + t / 2, 0, 0], [0, 0.08 * (i % 2), 0]]); return x + t; }, -0.165);
    return out;
  }
};
const SHAPE = { tray: [240, 240, 60], divider: [240, 200, 80], steps: [400, 280, 150], clip: [30, 30, 30], ring: [240, 160, 40], stand: [140, 90, 120], label: [90, 20, 50], cap: [40, 40, 40], brush: [200, 200, 30], nozzle: [60, 60, 60], board: [300, 60, 380], screen: [900, 20, 1200], cover: [300, 300, 300], bin: [300, 300, 220], sheet: [600, 400, 3], planter: [300, 100, 110], bookend: [200, 200, 220] };
const HOLDER = { tray: 'drawer', divider: 'drawer', ring: 'drawer', steps: 'shelf', bin: 'shelf' };

export function sizeFor(form, dims) {
  const s = SHAPE[form] || SHAPE.tray, W = Number(dims.w) || s[0], D = Number(dims.d) || s[1], H = Number(dims.h) || s[2];
  return { w: W, d: D, h: H };
}

export function supported() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}



export function mount(host, opts) {
  const still = opts.reduced ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.capture, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.localClippingEnabled = true;
  const cv = renderer.domElement;
  cv.tabIndex = 0; cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', (opts.name || 'Design') + ', live 3D model. Drag or use the arrow keys to turn it.');
  host.appendChild(cv);

  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.05, 30), root = new Group();
  scene.add(root);
  // A softbox above and a window to one side, drawn once and baked into reflections.
  const env = new Scene(); env.background = new Color('#8d9b94');
  const card = (w, h, x, y, z, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: k, side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  card(6, 4, 0, 6, 1, 5); card(3, 5, -6, 2, 2, 3.4); card(3, 3, 5, 1, -4, 1.4);
  const pm = new PMREMGenerator(renderer), baked = pm.fromScene(env, 0.03); scene.environment = baked.texture; scene.environmentIntensity = 0.62; pm.dispose();
  const key = new DirectionalLight('#fff4e2', 2.5); key.position.set(-1.6, 3.2, 1.7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 8 }); key.shadow.normalBias = 0.012; key.shadow.radius = 5;
  scene.add(key, new HemisphereLight('#eaf5ee', '#33463d', 0.55));
  const floor = new Mesh(new PlaneGeometry(8, 8), new ShadowMaterial({ opacity: opts.shadow ?? 0.34 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; scene.add(floor);

  let form = opts.form, method = opts.method || 'fdm', dims = { ...opts.dims }, hex = opts.finish || '#dfe8d2', clear = !!opts.clear;
  let parts = [], holder = null, marks = null, main, second, size, scale = 1, dead = false, onScreen = true;
  const clip = new Plane(new Vector3(0, -1, 0), 9), tip = new Mesh(new BoxGeometry(1, 0.004, 1), new MeshPhysicalMaterial({ color: '#000', emissive: MARK, emissiveIntensity: 2.4, transparent: true, opacity: 0.35 }));
  tip.visible = false; root.add(tip);
  const state = { explode: 0, build: 1, yaw: opts.yaw ?? -0.62, pitch: opts.pitch ?? 0.52, holder: opts.holder ? 1 : 0, marks: opts.marks ? 1 : 0, show: 1 }, goal = { ...state };
  const labels = opts.capture ? null : ['w', 'd', 'h'].map((k) => { const s = document.createElement('span'); s.className = 'dim-tag'; s.dataset.k = k; s.setAttribute('aria-hidden', 'true'); host.appendChild(s); return s; });

  const special = {
    net: () => new MeshPhysicalMaterial({ color: '#23302b', transparent: true, opacity: 0.85, side: DoubleSide, alphaMap: netTexture(), alphaTest: 0.05, roughness: 0.9 }),
    film: () => new MeshPhysicalMaterial({ color: '#dff0ee', transparent: true, opacity: 0.72, roughness: 0.5, side: DoubleSide }),
    ghost: () => new MeshPhysicalMaterial({ color: '#f3f7f2', transparent: true, opacity: 0.55, roughness: 0.4 }),
    book: () => new MeshPhysicalMaterial({ color: '#e07a4b', roughness: 0.8 }),
    soil: () => new MeshPhysicalMaterial({ color: '#4a3a2f', roughness: 1 }),
    leaf: () => new MeshPhysicalMaterial({ color: '#5f9a4c', roughness: 0.7 })
  };
  const extra = {};
  function netTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#bbb';
    for (let i = 0; i < 512; i += 8) { g.fillRect(i, 0, 2, 512); g.fillRect(0, i, 512, 2); }
    const t = new CanvasTexture(c); t.anisotropy = 8; return t;
  }
  function lines(pairs, color, dashed) {
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pairs.flat(), 3));
    const l = new LineSegments(g, new LineBasicMaterial({ color, transparent: true })); return l;
  }
  function drop(o) { if (!o) return; o.traverse((n) => { if (n.geometry) n.geometry.dispose(); }); root.remove(o); }

  function rebuild() {
    parts.forEach((p) => { root.remove(p.mesh); p.mesh.geometry.dispose(); }); parts = [];
    size = sizeFor(form, dims);
    scale = 1 / Math.max(size.w, size.d, size.h);
    // Very thin or very long pieces keep their proportion but stay visible.
    const s = { w: Math.max(size.w * scale, 0.14), d: Math.max(size.d * scale, 0.12), h: Math.max(size.h * scale, 0.05), mm: size, method };
    if (!main) { main = material(hex, method, clear); second = material(ACCENT, method, false); main.clippingPlanes = second.clippingPlanes = [clip]; }
    for (const [geo, at, off, hot] of (FORMS[form] || FORMS.tray)(s)) {
      const sp = geo.userData.mesh; if (sp && !extra[sp]) extra[sp] = special[sp]();
      const mesh = new Mesh(geo, sp ? extra[sp] : hot ? second : main);
      mesh.castShadow = sp !== 'ghost' && sp !== 'film'; mesh.receiveShadow = !sp;
      mesh.position.set(...at); root.add(mesh); parts.push({ mesh, at, off });
    }
    const b = new Box3(); parts.forEach((p) => { p.mesh.geometry.computeBoundingBox(); b.union(p.mesh.geometry.boundingBox.clone().translate(new Vector3(...p.at))); });
    drop(holder); drop(marks);
    const c = b.getCenter(new Vector3()), z = b.getSize(new Vector3()), pad = 0.022;
    const hb = new BoxGeometry(z.x + pad * 2, z.y * 1.35 + 0.02, z.z + pad * 2);
    holder = new Group();
    const edge = new LineSegments(new EdgesGeometry(hb), new LineBasicMaterial({ color: opts.lineColor || '#eaf3e6', transparent: true })); holder.add(edge); hb.dispose();
    holder.position.set(c.x, (z.y * 1.35 + 0.02) / 2 - 0.001, c.z); root.add(holder);
    const x0 = b.min.x, x1 = b.max.x, z0 = b.min.z, z1 = b.max.z, y1 = b.max.y, o = 0.075, k = 0.02;
    marks = lines([[x0, 0, z1 + o], [x1, 0, z1 + o], [x0, 0, z1 + o - k], [x0, 0, z1 + o + k], [x1, 0, z1 + o - k], [x1, 0, z1 + o + k],
      [x0 - o, 0, z0], [x0 - o, 0, z1], [x0 - o - k, 0, z0], [x0 - o + k, 0, z0], [x0 - o - k, 0, z1], [x0 - o + k, 0, z1],
      [x1 + o, 0, z1], [x1 + o, y1, z1], [x1 + o - k, 0, z1], [x1 + o + k, 0, z1], [x1 + o - k, y1, z1], [x1 + o + k, y1, z1]], MARK);
    marks.userData = { w: new Vector3((x0 + x1) / 2, 0, z1 + o * 1.7), d: new Vector3(x0 - o * 1.7, 0, (z0 + z1) / 2), h: new Vector3(x1 + o * 1.3, y1 / 2, z1) };
    root.add(marks);
    root.userData = { c, z, top: b.max.y };
    tip.scale.set(z.x * 1.02, 1, z.z * 1.02); tip.position.set(c.x, 0, c.z);
    root.position.set(-c.x, 0, -c.z);
  }

  function pose() {
    const { z, top } = root.userData;
    for (const p of parts) p.mesh.position.set(p.at[0] + p.off[0] * state.explode, p.at[1] + p.off[1] * state.explode, p.at[2] + p.off[2] * state.explode), p.mesh.visible = state.show > 0.5 && state.build > 0.005;
    clip.constant = state.build >= 0.999 ? 9 : top * state.build;
    tip.visible = state.build > 0.005 && state.build < 0.995; tip.position.y = top * state.build;
    holder.visible = state.holder > 0.02 && !!(HOLDER[form] || opts.alwaysHolder); holder.children[0].material.opacity = state.holder * 0.85;
    marks.visible = state.marks > 0.02; marks.material.opacity = state.marks;
    const reach = Math.hypot(z.x, z.y, z.z) * (1 + state.explode * 0.32) * (opts.zoom || 1), aspect = cam.aspect;
    const dist = (reach / 2) / Math.sin((cam.fov * Math.PI / 180) / 2) / Math.min(1, aspect) * 1.02;
    const ty = z.y / 2 + state.explode * 0.16;
    cam.position.set(Math.sin(state.yaw) * Math.cos(state.pitch) * dist, ty + Math.sin(state.pitch) * dist, Math.cos(state.yaw) * Math.cos(state.pitch) * dist);
    cam.lookAt(0, ty, 0);
  }
  const v = new Vector3();
  function tags() {
    if (!labels) return;
    const r = host.getBoundingClientRect(), given = opts.given || { w: 1, d: 1, h: 1 };
    for (const t of labels) {
      const k = t.dataset.k;
      v.copy(marks.userData[k]).add(root.position).project(cam);
      t.style.opacity = given[k] ? state.marks : 0;
      t.textContent = Math.round(size[k]) + ' mm';
      t.style.transform = `translate(${clamp((v.x + 1) / 2 * r.width, 30, r.width - 34).toFixed(1)}px,${clamp((1 - v.y) / 2 * r.height, 12, r.height - 12).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  let raf = 0, last = 0, vel = 0;
  function frame(now) {
    raf = 0; if (dead) return;
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
    let busy = false;
    for (const k in goal) {
      const gap = goal[k] - state[k], step = still ? gap : k === 'build' ? Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.62) : gap * (1 - Math.exp(-dt * 7));
      if (Math.abs(gap) > 0.0008) { state[k] += step; busy = true; } else state[k] = goal[k];
    }
    if (Math.abs(vel) > 0.0005 && !still) { goal.yaw += vel; state.yaw += vel; vel *= Math.exp(-dt * 4); busy = true; } else vel = 0;
    pose(); renderer.render(scene, cam); tags();
    host.dataset.frames = String((Number(host.dataset.frames) || 0) + 1);
    if (busy) wake();
  }
  function wake() { if (!raf && !dead && onScreen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function fit() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake();
  }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) wake(); }); io.observe(host);

  // Sideways drags turn it; up and down still scrolls the page on a phone.
  let hold = null;
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY }; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!hold) return;
    const dx = (e.clientX - hold.x) * 0.0085, dy = (e.clientY - hold.y) * 0.006; hold = { x: e.clientX, y: e.clientY };
    goal.yaw = state.yaw = state.yaw - dx; vel = -dx * 0.6; goal.pitch = state.pitch = clamp(state.pitch + dy, 0.06, 1.45); wake();
  });
  const let_go = () => { hold = null; wake(); };
  cv.addEventListener('pointerup', let_go); cv.addEventListener('pointercancel', let_go);
  cv.addEventListener('keydown', (e) => {
    const m = { ArrowLeft: ['yaw', 0.35], ArrowRight: ['yaw', -0.35], ArrowUp: ['pitch', 0.2], ArrowDown: ['pitch', -0.2] }[e.key]; if (!m) return;
    e.preventDefault(); goal[m[0]] += m[1]; goal.pitch = clamp(goal.pitch, 0.06, 1.45); wake();
  });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.dispose(); if (opts.onLost) opts.onLost(); });

  const api = {
    set(o) {
      if (o.dims) { dims = { ...dims, ...o.dims }; rebuild(); }
      if (o.finish) { hex = o.finish; if (!!o.clear !== clear) { clear = !!o.clear; main.dispose(); second.dispose(); main = null; rebuild(); } else main.color.set(hex); }
      for (const k of Object.keys(goal)) if (k in o) goal[k] = o[k];
      if (o.now) Object.assign(state, goal);
      wake();
    },
    replay() { state.build = still ? 1 : 0; goal.build = 1; wake(); },
    get state() { return { ...state }; },
    snap() { pose(); renderer.render(scene, cam); return cv.toDataURL('image/png'); },
    dispose() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); env.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); baked.dispose(); renderer.dispose();
      cv.remove(); if (labels) labels.forEach((l) => l.remove());
    }
  };
  rebuild(); fit();
  return api;
}

