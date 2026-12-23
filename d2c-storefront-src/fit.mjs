/* The fit rules. One file, used by the pages, the shopper's browser and the
 * order server, so a price or a refusal can never differ between them. */

/* One printed set fills a 250 x 250 mm footprint, the size of the printer bed.
 * A bigger drawer takes more sets, and the price says so before the bag does. */
export const SET_MM = 250;

export function setsNeeded(product, measurements) {
  if (!product.tiled) return 1;
  const size = (role) => {
    const f = product.fields.find((x) => x.role === role);
    if (!f) return 0;
    const v = Number((measurements || {})[f.label]);
    return v > 0 ? v : f.def;
  };
  return Math.max(1, Math.ceil(size('w') / SET_MM)) * Math.max(1, Math.ceil(size('d') / SET_MM));
}

/* null when every measurement is usable, otherwise a sentence for the shopper. */
export function measurementError(product, measurements) {
  const m = measurements || {};
  for (const f of product.fields) {
    const raw = String(m[f.label] == null ? '' : m[f.label]).trim();
    if (!raw) return f.label + ' is missing for ' + product.name + '.';
    if (f.type === 'text') continue;
    const v = Number(raw);
    if (!isFinite(v)) return f.label + ' must be a number in millimetres.';
    if (v < f.min || v > f.max) return f.label + ' must be between ' + f.min + ' and ' + f.max + ' mm. We cannot make ' + product.name + ' at ' + raw + ' mm.';
  }
  return null;
}
