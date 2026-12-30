/**
 * Pure-Node PDF 1.4 vector writer (zero external dependencies).
 * Produces KDP-compliant print-ready interior and wraparound cover PDFs.
 */
import zlib from 'node:zlib';

const PT = 72; // 1 inch = 72 points

export function inches(n) {
  return Number((n * PT).toFixed(3));
}

function pdfEscape(str) {
  return String(str)
    .replace(/[^\x20-\x7E]/g, (ch) => {
      const map = {
        '\u2018': "'",
        '\u2019': "'",
        '\u201C': '"',
        '\u201D': '"',
        '\u2013': '-',
        '\u2014': '-',
        '\u00D7': 'x',
        '\u2022': '*',
        '\u00A9': '(c)',
      };
      return map[ch] || ' ';
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  ].map((v) => Number(v.toFixed(4)));
}

export class PdfPage {
  constructor(widthPt, heightPt) {
    this.width = widthPt;
    this.height = heightPt;
    this.ops = [];
    this.ops.push('1 J 1 j'); // round line cap & join for kid-friendly strokes
  }

  // Convert top-down y (0 at top) to PDF bottom-up y
  y(topY) {
    return Number((this.height - topY).toFixed(3));
  }

  save() {
    this.ops.push('q');
  }

  restore() {
    this.ops.push('Q');
  }

  setStroke(hex) {
    const [r, g, b] = hexToRgb(hex);
    this.ops.push(`${r} ${g} ${b} RG`);
  }

  setFill(hex) {
    const [r, g, b] = hexToRgb(hex);
    this.ops.push(`${r} ${g} ${b} rg`);
  }

  setLineWidth(w) {
    this.ops.push(`${Number(w.toFixed(3))} w`);
  }

  setDash(pattern = []) {
    if (!pattern.length) this.ops.push('[] 0 d');
    else this.ops.push(`[${pattern.join(' ')}] 0 d`);
  }

  rect(x, topY, w, h, mode = 'S') {
    const by = this.y(topY + h);
    this.ops.push(`${x.toFixed(2)} ${by.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${mode}`);
  }

  roundRect(x, topY, w, h, r, mode = 'S') {
    const rr = Math.min(r, w / 2, h / 2);
    const k = rr * 0.55228475;
    const x0 = x;
    const x1 = x + w;
    const y0 = this.y(topY); // top
    const y1 = this.y(topY + h); // bottom
    const p = [
      `${(x0 + rr).toFixed(2)} ${y0.toFixed(2)} m`,
      `${(x1 - rr).toFixed(2)} ${y0.toFixed(2)} l`,
      `${(x1 - rr + k).toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 - rr + k).toFixed(2)} ${x1.toFixed(2)} ${(y0 - rr).toFixed(2)} c`,
      `${x1.toFixed(2)} ${(y1 + rr).toFixed(2)} l`,
      `${x1.toFixed(2)} ${(y1 + rr - k).toFixed(2)} ${(x1 - rr + k).toFixed(2)} ${y1.toFixed(2)} ${(x1 - rr).toFixed(2)} ${y1.toFixed(2)} c`,
      `${(x0 + rr).toFixed(2)} ${y1.toFixed(2)} l`,
      `${(x0 + rr - k).toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 + rr - k).toFixed(2)} ${x0.toFixed(2)} ${(y1 + rr).toFixed(2)} c`,
      `${x0.toFixed(2)} ${(y0 - rr).toFixed(2)} l`,
      `${x0.toFixed(2)} ${(y0 - rr + k).toFixed(2)} ${(x0 + rr - k).toFixed(2)} ${y0.toFixed(2)} ${(x0 + rr).toFixed(2)} ${y0.toFixed(2)} c`,
      mode,
    ];
    this.ops.push(p.join('\n'));
  }

  ellipse(cx, topCy, rx, ry, mode = 'S') {
    const cy = this.y(topCy);
    const kx = rx * 0.55228475;
    const ky = ry * 0.55228475;
    const p = [
      `${(cx + rx).toFixed(2)} ${cy.toFixed(2)} m`,
      `${(cx + rx).toFixed(2)} ${(cy + ky).toFixed(2)} ${(cx + kx).toFixed(2)} ${(cy + ry).toFixed(2)} ${cx.toFixed(2)} ${(cy + ry).toFixed(2)} c`,
      `${(cx - kx).toFixed(2)} ${(cy + ry).toFixed(2)} ${(cx - rx).toFixed(2)} ${(cy + ky).toFixed(2)} ${(cx - rx).toFixed(2)} ${cy.toFixed(2)} c`,
      `${(cx - rx).toFixed(2)} ${(cy - ky).toFixed(2)} ${(cx - kx).toFixed(2)} ${(cy - ry).toFixed(2)} ${cx.toFixed(2)} ${(cy - ry).toFixed(2)} c`,
      `${(cx + kx).toFixed(2)} ${(cy - ry).toFixed(2)} ${(cx + rx).toFixed(2)} ${(cy - ky).toFixed(2)} ${(cx + rx).toFixed(2)} ${cy.toFixed(2)} c`,
      mode,
    ];
    this.ops.push(p.join('\n'));
  }

  circle(cx, topCy, r, mode = 'S') {
    this.ellipse(cx, topCy, r, r, mode);
  }

  line(x1, y1, x2, y2) {
    this.ops.push(`${x1.toFixed(2)} ${this.y(y1).toFixed(2)} m ${x2.toFixed(2)} ${this.y(y2).toFixed(2)} l S`);
  }

  polyline(pts, close = false, mode = 'S') {
    if (!pts.length) return;
    const parts = [`${pts[0][0].toFixed(2)} ${this.y(pts[0][1]).toFixed(2)} m`];
    for (let i = 1; i < pts.length; i++) {
      parts.push(`${pts[i][0].toFixed(2)} ${this.y(pts[i][1]).toFixed(2)} l`);
    }
    if (close) parts.push('h');
    parts.push(mode);
    this.ops.push(parts.join(' '));
  }

  curve(x0, y0, cx1, cy1, cx2, cy2, x1, y1, mode = 'S') {
    this.ops.push(
      `${x0.toFixed(2)} ${this.y(y0).toFixed(2)} m ` +
      `${cx1.toFixed(2)} ${this.y(cy1).toFixed(2)} ` +
      `${cx2.toFixed(2)} ${this.y(cy2).toFixed(2)} ` +
      `${x1.toFixed(2)} ${this.y(y1).toFixed(2)} c ${mode}`
    );
  }

  arc(cx, topCy, rx, ry, startDeg, endDeg, steps = 20, mode = 'S') {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const deg = startDeg + ((endDeg - startDeg) * i) / steps;
      const rad = (deg * Math.PI) / 180;
      pts.push([cx + Math.cos(rad) * rx, topCy + Math.sin(rad) * ry]);
    }
    this.polyline(pts, false, mode);
  }

  text(str, x, topY, opts = {}) {
    const size = opts.size || 12;
    const font = opts.bold ? 'F2' : 'F1';
    const color = opts.color || '#111111';
    const [r, g, b] = hexToRgb(color);
    const by = this.y(topY);
    this.ops.push(`BT /${font} ${size} Tf ${r} ${g} ${b} rg 1 0 0 1 ${x.toFixed(2)} ${by.toFixed(2)} Tm (${pdfEscape(str)}) Tj ET`);
  }

  // Approximate Helvetica width for clean centering without font metric tables
  estimateWidth(str, size, bold = false) {
    let sum = 0;
    for (const ch of String(str)) {
      if ('ilI.,;:\'!|'.includes(ch)) sum += 0.28;
      else if ('mwMW@'.includes(ch)) sum += 0.84;
      else if (ch === ' ') sum += 0.28;
      else if (ch >= 'A' && ch <= 'Z') sum += 0.66;
      else sum += 0.53;
    }
    return sum * size * (bold ? 1.05 : 1.0);
  }

  textCentered(str, centerX, topY, opts = {}) {
    const size = opts.size || 12;
    const w = this.estimateWidth(str, size, !!opts.bold);
    this.text(str, centerX - w / 2, topY, opts);
  }

  textWrapped(str, x, topY, maxWidth, opts = {}) {
    const size = opts.size || 11;
    const lineHeight = opts.lineHeight || size * 1.45;
    const words = String(str).split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (this.estimateWidth(next, size, !!opts.bold) <= maxWidth || !current) {
        current = next;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    let y = topY;
    for (const line of lines) {
      if (opts.center) this.textCentered(line, x + maxWidth / 2, y, opts);
      else this.text(line, x, y, opts);
      y += lineHeight;
    }
    return y;
  }
}

export class PdfDocument {
  constructor(meta = {}) {
    this.pages = [];
    this.meta = meta;
  }

  addPage(widthPt, heightPt) {
    const page = new PdfPage(widthPt, heightPt);
    this.pages.push(page);
    return page;
  }

  toBuffer() {
    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj(null); // 1
    const pagesId = addObj(null); // 2
    const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4

    const pageIds = [];
    for (const page of this.pages) {
      const raw = Buffer.from(page.ops.join('\n'), 'utf8');
      const compressed = zlib.deflateSync(raw);
      const streamHeader = Buffer.from(`<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`, 'utf8');
      const streamFooter = Buffer.from('\nendstream', 'utf8');
      const contentId = addObj(Buffer.concat([streamHeader, compressed, streamFooter]));
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${page.width.toFixed(3)} ${page.height.toFixed(3)}] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    const infoId = addObj(
      `<< /Title (${pdfEscape(this.meta.title || 'Doodle Lane Book')}) ` +
      `/Author (${pdfEscape(this.meta.author || 'Anchit Tandon')}) ` +
      `/Producer (Doodle Lane KDP Book Engine) >>`
    );

    const chunks = [Buffer.from('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n', 'binary')];
    const offsets = [0];
    let offset = chunks[0].length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(offset);
      const header = Buffer.from(`${i + 1} 0 obj\n`, 'utf8');
      const body = Buffer.isBuffer(objects[i]) ? objects[i] : Buffer.from(objects[i], 'utf8');
      const footer = Buffer.from('\nendobj\n', 'utf8');
      chunks.push(header, body, footer);
      offset += header.length + body.length + footer.length;
    }

    const xrefStart = offset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    const trailer =
      `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\n` +
      `startxref\n${xrefStart}\n%%EOF\n`;
    chunks.push(Buffer.from(xref + trailer, 'utf8'));
    return Buffer.concat(chunks);
  }
}
