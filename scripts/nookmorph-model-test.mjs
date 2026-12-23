#!/usr/bin/env node
/* Acceptance tests for the NOOKMORPH model, catalogue and production methods.
 * Run: node scripts/nookmorph-model-test.mjs */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { catalogue, collections, problemTags } from '../d2c-business-deck/data.mjs';
import { methods, flow, compliance, sops, roles, ndr } from '../d2c-business-deck/operations.mjs';
import { products, setsNeeded, measurementError } from '../d2c-storefront-src/data.mjs';

const ctx = { module: { exports: {} } };
vm.createContext(ctx);
vm.runInContext(await readFile(new URL('../d2c-business-deck/engine.js', import.meta.url), 'utf8'), ctx);
const E = ctx.module.exports;
let bad = 0;
const ok = (name, cond, extra) => { if (cond) console.log('  ok   ' + name); else { bad++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra))); } };
const near = (a, b, tol = 0.51) => Math.abs(a - b) <= tol;
const I = E.defaults(), S = E.defaultScenarios();

console.log('Cash and revenue');
{
  const p = E.projection(I, S.base, 12);
  let cash = I.workingCapital.openingCash, okCash = true;
  for (const r of p.rows) {
    cash += r.cashCollected - r.variableCost + r.depreciation - r.marketing - r.fixed - r.inventoryDelta - r.gstDue - r.capex;
    if (!near(cash, r.cashClosing)) okCash = false;
  }
  ok('closing cash reconciles to its parts', okCash);
  ok('GST is collected before it is remitted: month 1 collects gross, remits nothing', p.rows[0].gstDue === 0 && p.rows[0].cashCollected > 0);
  const totGst = p.rows.reduce((s, r) => s + r.gst, 0), paid = p.rows.reduce((s, r) => s + r.gstDue, 0);
  ok('GST paid is GST collected, one month behind', near(totGst - paid, p.rows[11].gst));
  const collected = p.rows.reduce((s, r) => s + r.cashCollected, 0);
  ok('cash collected plus closing receivables equals gross sales', near(collected + p.rows[11].receivables, p.totals.grossSales, 2));
  ok('monthly revenue agrees with the per-order blend', p.rows.every((r) => near(r.netRevenue, r.delivered * p.blend.revenuePerOrder)));
  ok('a printer is paid for once: wear is added back to cash and EBITDA', p.totals.depreciation > 0 && near(p.totals.ebitda, p.totals.contributionAfterMarketing - p.totals.fixed + p.totals.depreciation, 1));
  { const f = JSON.parse(JSON.stringify(I)); f.machine.capex = 0; ok('added-back wear is exactly the machine share of cost', near(E.blendedUnit(I, S.base).variablePerOrder - E.blendedUnit(f, S.base).variablePerOrder, p.blend.depreciationPerOrder, 0.02)); }
  { const two = JSON.parse(JSON.stringify(I)); two.price.unitsPerOrder = 2; ok('two units in an order cost two units to make', near(E.unit(two, { units: 2 }).manufacturing, 2 * E.unit(I, {}).manufacturing, 0.02)); }
  ok('one printed product has one making cost', near(E.unit(I, {}).manufacturing, E.methodUnit(I, methods.find((m) => m.key === 'fdm'), S.base).manufacturing, 0.02), [E.unit(I, {}).manufacturing, E.methodUnit(I, methods.find((m) => m.key === 'fdm'), S.base).manufacturing]);
  ok('only delivered orders earn revenue', p.rows.every((r) => r.delivered <= r.orders) && p.rows[11].delivered < p.rows[11].orders);
}
console.log('Failed deliveries');
{
  ok('RTO follows the COD share', near(E.rtoPct(I, S.base), S.base.codSharePct / 100 * S.base.rtoCodPct + (1 - S.base.codSharePct / 100) * S.base.rtoPrepaidPct, 0.01));
  const all = { ...S.base, codSharePct: 100 }, none = { ...S.base, codSharePct: 0 };
  ok('COD-only is worse than prepaid-only', E.blendedUnit(I, all).contributionPerOrder < E.blendedUnit(I, none).contributionPerOrder);
  const u = E.unit(I, { rtoPct: 10 }); const rto = u.lines.find((l) => l.key === 'rto').value;
  ok('a failed made-to-measure delivery costs more than its freight', rto > 10 / 90 * (I.fulfilment.forwardShipping + I.returns.reverseShipping));
  ok('fit reprints are costed', u.lines.find((l) => l.key === 'reprint').value > 0);
}
console.log('Production methods');
ok('at least ten low-cost methods', methods.length >= 10, methods.length);
for (const m of methods) {
  const u = E.methodUnit(I, m, S.base), c = E.methodCapacity(I, m);
  ok(m.name + ': costed, with route, checks, safety, sources', u.manufacturing > 0 && isFinite(u.contribution) && c.unitsPerMonth > 0 && m.steps.length >= 5 && m.checks.length >= 3 && m.safety.length >= 1 && m.capexLow <= m.capex && m.capex <= m.capexHigh, { u: u.manufacturing, c });
}
ok('capacity is the smaller of machine and people', methods.every((m) => { const c = E.methodCapacity(I, m); return near(c.unitsPerMonth, Math.min(c.machineUnits, c.labourUnits)); }));
ok('order flow covers door to door', flow.length >= 12 && flow[0].id === 'order' && flow.some((f) => f.id === 'deliver'));
ok('operations blocks are filled', compliance.length >= 8 && sops.length >= 6 && roles.length >= 4 && ndr.length >= 4);
{
  const small = E.sizeRouter(I, { w: 200, d: 200, h: 45 }), big = E.sizeRouter(I, { w: 500, d: 450, h: 60 });
  ok('120 g is about a 200 x 200 x 45 drawer', near(small.find((x) => x.key === 'fdm').grams, 120, 12), small.find((x) => x.key === 'fdm').grams);
  ok('a large drawer routes away from printing', big[0].key !== 'fdm', big[0].key);
}
console.log('Catalogue');
ok('SKUs are unique', new Set(catalogue.map((p) => p.sku)).size === catalogue.length);
ok('five designs in every collection', collections.every((c) => catalogue.filter((p) => p.collection === c).length === 5));
ok('every problem tag is used and known', catalogue.every((p) => problemTags.includes(p.problemTag)) && problemTags.every((t) => catalogue.some((p) => p.problemTag === t)));
ok('every design names a real method', catalogue.every((p) => methods.some((m) => m.key === (p.method || 'fdm'))));
ok('prices stay in the ladder', catalogue.every((p) => p.price >= 299 && p.price <= 999));
ok('every design asks for at least one measurement, each with a type', products.every((p) => p.fields.length && p.fields.every((f) => f.type === 'text' || (f.min < f.max && f.def >= f.min && f.def <= f.max))));
{
  const t = products.find((p) => p.sku === 'NM-KITC-01');
  const m = Object.fromEntries(t.fields.map((f) => [f.label, String(f.def)]));
  ok('complete measurements pass', measurementError(t, m) === null, measurementError(t, m));
  ok('one missing measurement is refused', measurementError(t, { [t.fields[0].label]: '200' }) !== null);
  ok('nonsense is refused', measurementError(t, { ...m, [t.fields[0].label]: 'abc' }) !== null);
  ok('a 450 x 500 drawer needs four printed sets', setsNeeded(t, { ...m, [t.fields[0].label]: '450', [t.fields[1].label]: '500' }) === 4);
}
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
