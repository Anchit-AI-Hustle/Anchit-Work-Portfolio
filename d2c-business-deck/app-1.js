/* NOOKMORPH business workspace, client application.
 * Reads the JSON data block, drives every tab from NMEngine, and persists the
 * model in this browser only. No network calls, no server state.
 */
(function () {
  'use strict';
  var E = window.NMEngine;
  var D = JSON.parse(document.getElementById('deck-data').textContent);
  var KEY = 'nookmorph.deck.v1';

  /* ---------------- state ---------------- */
  function freshState() {
    return {
      v: 2,
      tab: 'overview',
      scenario: 'base',
      showFormulas: false,
      inputs: E.defaults(),
      scenarios: E.defaultScenarios(),
      skuGrams: {},
      skuPrices: {},
      demand: { sessions: 6000, conversionPct: 1.8, repeatRatePct: 0 },
      day: { fdm: 6, laser: 2, vinyl: 3, stitch: 2, press: 1, cast: 1 },
      box: { w: 450, d: 500, h: 60 },
      method: 'fdm',
      methodEdits: {},
      filters: { collection: 'All', status: 'All', q: '' },
      checked: {}
    };
  }
  var state = load();
  var METHOD_DEFAULTS = JSON.stringify(D.methods);
  function applyMethodEdits() {
    var fresh = JSON.parse(METHOD_DEFAULTS);
    D.methods.forEach(function (m, i) { Object.assign(m, fresh[i], (state.methodEdits || {})[m.key]); });
  }
  applyMethodEdits();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return freshState();
      var s = JSON.parse(raw);
      if (!s || (s.v !== 1 && s.v !== 2)) return freshState();
      if (s.v === 1) migrate(s);
      var base = freshState();
      // Merge so a new input added later still has a value.
      s.inputs = deepMerge(base.inputs, s.inputs || {});
      s.scenarios = deepMerge(base.scenarios, s.scenarios || {});
      s.demand = deepMerge(base.demand, s.demand || {});
      s.filters = deepMerge(base.filters, s.filters || {});
      s.skuGrams = s.skuGrams || {}; s.skuPrices = s.skuPrices || {}; s.checked = s.checked || {};
      s.day = deepMerge(base.day, s.day || {}); s.methodEdits = s.methodEdits || {}; s.box = deepMerge(base.box, s.box || {});
      return s;
    } catch (e) { return freshState(); }
  }
  /* Version 1 held one flat failed-delivery rate, far below any published
   * figure. It is replaced by separate cash and prepaid rates. */
  function migrate(s) {
    s.v = 2;
    if (s.inputs && s.inputs.returns) delete s.inputs.returns.rtoPct;
    Object.keys(s.scenarios || {}).forEach(function (k) { delete s.scenarios[k].rtoPct; });
  }
  function deepMerge(base, over) {
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!over) return out;
    Object.keys(over).forEach(function (k) {
      var b = out[k], o = over[k];
      if (b && typeof b === 'object' && !Array.isArray(b) && o && typeof o === 'object' && !Array.isArray(o)) out[k] = deepMerge(b, o);
      else if (o !== undefined) out[k] = o;
    });
    return out;
  }
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        var el = document.getElementById('saved');
        if (el) el.textContent = 'Saved in this browser';
      } catch (e) {}
    }, 250);
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj);
  }
  function setPath(obj, path, value) {
    var parts = path.split('.'), cur = obj;
    for (var i = 0; i < parts.length - 1; i++) cur = cur[parts[i]] = cur[parts[i]] || {};
    cur[parts[parts.length - 1]] = value;
  }

  /* ---------------- formatting ---------------- */
  var inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  var inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function money(v) { var r = Math.round(v || 0); return (r < 0 ? '−₹' : '₹') + inr.format(Math.abs(r)); }
  function money2(v) { return '₹' + inr2.format(v || 0); }
  function num(v) { return inr.format(Math.round(v || 0)); }
  function one(v) { return (Math.round((v || 0) * 10) / 10).toFixed(1); }
  function pc(v) { return one(v) + '%'; }
  function compact(v) {
    var a = Math.abs(v || 0), s = v < 0 ? '−₹' : '₹';
    if (a >= 10000000) return s + one(a / 10000000) + ' Cr';
    if (a >= 100000) return s + one(a / 100000) + ' L';
    if (a >= 1000) return s + one(a / 1000) + 'k';
    return money(v);
  }
  function cls(v) { return v > 0 ? 'pos' : v < 0 ? 'neg' : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  var KIND_LABEL = {
    actual: 'Actual', assumption: 'Assumption', estimate: 'Estimate', target: 'Target',
    hypothesis: 'Hypothesis', missing: 'Missing', planned: 'Planned', proposed: 'Proposed', derived: 'Calculated'
  };
  function badge(kind) {
    if (!kind) return '';
    return '<span class="badge b-' + kind + '">' + (KIND_LABEL[kind] || kind) + '</span>';
  }

  /* ---------------- small builders ---------------- */
  function kpi(k, v, sub, kind, klass) {
    return '<div class="kpi"><div class="k">' + esc(k) + (kind ? ' ' + badge(kind) : '') + '</div>' +
      '<div class="v ' + (klass || '') + '">' + v + '</div>' +
      (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
  }
  function panel(title, body, hint, cls) {
    return '<section class="panel ' + (cls || '') + '">' +
      (title ? '<div class="panel-h"><h3>' + title + '</h3>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>' : '') +
      body + '</section>';
  }
  function inputNum(path, value, opts) {
    opts = opts || {};
    return '<input type="number" data-path="' + path + '" value="' + (value == null ? '' : value) + '"' +
      (opts.min != null ? ' min="' + opts.min + '"' : '') +
      (opts.max != null ? ' max="' + opts.max + '"' : '') +
      (opts.step != null ? ' step="' + opts.step + '"' : ' step="any"') +
      ' aria-label="' + esc(opts.label || path) + '">';
  }
  function formula(text) { return state.showFormulas ? '<span class="formula">' + esc(text) + '</span>' : ''; }

  function chartBars(series, opts) {
    opts = opts || {};
    var w = 620, h = opts.height || 120, pad = 4;
    var max = Math.max.apply(null, series.map(function (d) { return Math.abs(d.v); }).concat([1]));
    var bw = (w - pad * 2) / series.length;
    var zero = h / 2;
    var maxNeg = series.some(function (d) { return d.v < 0; });
    var base = maxNeg ? h / 2 : h - 6;
    var scale = (maxNeg ? h / 2 - 6 : h - 12) / max;
    var bars = series.map(function (d, i) {
      var bh = Math.abs(d.v) * scale;
      var y = d.v >= 0 ? base - bh : base;
      return '<rect class="bar' + (d.v < 0 ? ' neg' : '') + '" x="' + (pad + i * bw + bw * 0.15) + '" y="' + y + '" width="' + (bw * 0.7) + '" height="' + Math.max(1, bh) + '" rx="2"><title>' + esc(d.label) + ': ' + esc(d.text || d.v) + '</title></rect>';
    }).join('');
    var labels = series.map(function (d, i) {
      if (series.length > 8 && i % 2) return '';
      return '<text x="' + (pad + i * bw + bw / 2) + '" y="' + (h - 1) + '" text-anchor="middle">' + esc(d.short || '') + '</text>';
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(opts.label || 'chart') + '">' +
      '<line class="axis" x1="0" y1="' + base + '" x2="' + w + '" y2="' + base + '"/>' + bars + labels + '</svg>';
  }
  function chartLine(series, opts) {
    opts = opts || {};
    var w = 620, h = opts.height || 140, pad = 6;
    var vals = series.map(function (d) { return d.v; });
    var min = Math.min.apply(null, vals.concat([0])), max = Math.max.apply(null, vals.concat([1]));
    var span = max - min || 1;
    var x = function (i) { return pad + (i * (w - pad * 2)) / Math.max(1, series.length - 1); };
    var y = function (v) { return h - pad - ((v - min) / span) * (h - pad * 2); };
    var d = series.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); }).join(' ');
    var zeroY = y(0);
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(opts.label || 'chart') + '">' +
      '<line class="axis" x1="0" y1="' + zeroY + '" x2="' + w + '" y2="' + zeroY + '"/>' +
      '<path class="line" d="' + d + '"/>' +
      series.map(function (p, i) { return '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="2.5" fill="var(--accent)"><title>' + esc(p.label + ': ' + (p.text || p.v)) + '</title></circle>'; }).join('') +
      '<text x="' + pad + '" y="10">' + esc(compact(max)) + '</text>' +
      '<text x="' + pad + '" y="' + (h - 2) + '">' + esc(compact(min)) + '</text></svg>';
  }

  /* ---------------- derived accessors ---------------- */
  function scen() { return state.scenarios[state.scenario]; }
  function aovNow(key) { return E.effectiveAov(state.inputs, state.scenarios[key || state.scenario]); }
  function rtoNow(key) { return E.rtoPct(state.inputs, state.scenarios[key || state.scenario]); }
  function unitNow(opts) { return E.unit(state.inputs, Object.assign({ price: aovNow().aov, units: state.inputs.price.unitsPerOrder, returnPct: scen().returnPct, rtoPct: rtoNow(), codSharePct: scen().codSharePct, cac: scen().cac }, opts || {})); }
  function proj(scenarioKey) { return E.projection(state.inputs, state.scenarios[scenarioKey || state.scenario]); }
  function blend(scenarioKey) { return E.blendedUnit(state.inputs, state.scenarios[scenarioKey || state.scenario]); }
  function fixedMonthly() { var f = state.inputs.fixed; return f.salaries + f.tech + f.office + f.other; }
  function skuGrams(item) { return state.skuGrams[item.sku] != null ? state.skuGrams[item.sku] : item.grams; }
  function skuPrice(item) { return state.skuPrices[item.sku] != null ? state.skuPrices[item.sku] : item.price; }

  /* ---------------- tabs ---------------- */
  var TABS = [];
  function tab(id, label, render) { TABS.push({ id: id, label: label, render: render }); }

  /* ============ 1. EXECUTIVE OVERVIEW ============ */
  tab('overview', 'Executive overview', function () {
    var p = proj(), b = blend(), u = unitNow();
    var rows = p.rows;
    var yearRevenue = p.totals.grossSales;
    var m12 = rows[11];
    var gatesMet = D.decisionGates.length;
    var html = '';
    html += '<h1>NOOKMORPH, the numbers behind the brand</h1>';
    html += '<p class="lede">A fit-led home-utility business sold direct to Indian households, manufactured on demand. This workspace is the whole operating model: every figure is an assumption you can change, a calculation that follows from it, or a target that has not been met. Nothing here is a trading result.</p>';
    html += '<div class="note warn">' + badge('actual') + ' <b>No actuals exist.</b> No orders, no revenue, no customers, no supplier quotes. Figures marked ' + badge('assumption') + ' or ' + badge('estimate') + ' are planning values; ' + badge('target') + ' marks a threshold to hit, not a result.</div>';

    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Orders, month 1', num(rows[0].orders), esc(scen().label) + ' scenario, ' + pc(scen().growthPct) + ' monthly growth', 'assumption') +
      kpi('Gross sales, 12 months', compact(yearRevenue), money(yearRevenue), 'derived') +
      kpi('Contribution after marketing', compact(p.totals.contributionAfterMarketing), pc((p.totals.contributionAfterMarketing / p.totals.netRevenue) * 100) + ' of net revenue', 'derived', cls(p.totals.contributionAfterMarketing)) +
      kpi('EBITDA, 12 months', compact(p.totals.ebitda), 'Before machine wear, owner salary and tax', 'derived', cls(p.totals.ebitda)) +
      '</div>';

    html += '<div class="grid g4" style="margin-bottom:16px">' +
      kpi('Contribution / order', money(b.contributionAfterMarketingPerOrder), 'After acquisition, blended channels', 'derived', cls(b.contributionAfterMarketingPerOrder)) +
      kpi('Break-even orders / month', p.breakEvenOrdersPerMonth ? num(p.breakEvenOrdersPerMonth) : 'never', p.breakEvenOrdersPerMonth ? 'At ' + money(fixedMonthly()) + ' fixed cost' : 'Contribution per order is negative at this CAC and price', 'derived', p.breakEvenOrdersPerMonth ? '' : 'neg') +
      kpi('Peak funding need', compact(p.fundingNeed), p.fundingNeed > 0 ? 'Lowest cash, month ' + p.fundingNeedMonth : 'Cash stays positive', 'derived', p.fundingNeed > 0 ? 'warnc' : 'pos') +
      kpi('First profitable month', p.firstProfitableMonth ? 'M' + p.firstProfitableMonth : 'none in 12', 'EBITDA positive', 'derived', p.firstProfitableMonth ? 'pos' : 'neg') +
      '</div>';

    var comparison = ['conservative', 'base', 'aggressive'].map(function (k) {
      var pp = proj(k), bb = blend(k), sc = state.scenarios[k];
      return '<tr' + (k === state.scenario ? ' style="background:var(--panel-2)"' : '') + '>' +
        '<td><b>' + esc(sc.label) + '</b><span class="sub">' + money(aovNow(k).aov) + ' AOV · CAC ' + money(sc.cac) + ' · ' + pc(sc.growthPct) + ' growth</span></td>' +
        '<td class="r num">' + num(pp.rows[11].orders) + '</td>' +
        '<td class="r num">' + compact(pp.totals.grossSales) + '</td>' +
        '<td class="r num ' + cls(pp.totals.contributionAfterMarketing) + '">' + compact(pp.totals.contributionAfterMarketing) + '</td>' +
        '<td class="r num ' + cls(pp.totals.ebitda) + '">' + compact(pp.totals.ebitda) + '</td>' +
        '<td class="r num">' + (pp.breakEvenOrdersPerMonth ? num(pp.breakEvenOrdersPerMonth) : 'never') + '</td>' +
        '<td class="r num ' + (pp.fundingNeed > 0 ? 'warnc' : 'pos') + '">' + compact(pp.fundingNeed) + '</td>' +
        '</tr>';
    }).join('');
    html += panel('Three scenarios, same cost structure', '<div class="tbl-wrap"><table><thead><tr><th>Scenario</th><th class="r">Orders M12</th><th class="r">Gross sales 12m</th><th class="r">Contribution after mktg</th><th class="r">EBITDA 12m</th><th class="r">Break-even / mo</th><th class="r">Peak funding</th></tr></thead><tbody>' + comparison + '</tbody></table></div>' +
      '<p class="sticky-note">Orders, the AOV factor and CAC are per-scenario inputs; AOV itself is the selling price times units per order times that factor, so no scenario can price above the top SKU. Costs come from the shared cost structure, so the difference between columns is demand and acquisition, not wishful cost cuts.</p>', 'Edit any cell on the Inputs panel', '');

    // What the model actually says, computed not written.
    var insights = [];
    insights.push('Failed deliveries are ' + pc(rtoNow()) + ' of dispatches at ' + pc(scen().codSharePct) + ' cash orders. At no cash orders they would be ' + pc(E.rtoPct(state.inputs, scen(), 0)) + ', worth ' + money(unitNow({ codSharePct: 0, rtoPct: E.rtoPct(state.inputs, scen(), 0) }).contributionAfterMarketing - unitNow().contributionAfterMarketing) + ' more on every delivered order.');
    var cons = proj('conservative'), agg = proj('aggressive');
    if (!cons.breakEvenOrdersPerMonth) insights.push('The conservative case never breaks even: at ' + money(aovNow('conservative').aov) + ' AOV and ' + money(state.scenarios.conservative.cac) + ' CAC, contribution after marketing is ' + money(blend('conservative').contributionAfterMarketingPerOrder) + ' per order. Either acquisition gets cheaper or the price rises before that case is worth running.');
    if (p.breakEvenOrdersPerMonth) insights.push('The ' + scen().label.toLowerCase() + ' case needs ' + num(p.breakEvenOrdersPerMonth) + ' orders a month to cover ' + money(fixedMonthly()) + ' of fixed cost, and ' + (p.firstProfitableMonth ? 'first turns a profit in month ' + p.firstProfitableMonth : 'does not reach that within 12 months') + ' at ' + pc(scen().growthPct) + ' monthly growth.');
    if (p.fundingNeed > 0) insights.push('Cash bottoms out at ' + money(p.fundingNeed) + ' below zero in month ' + p.fundingNeedMonth + '. That is the amount to arrange before launch, not after.');
    if (p.capacityBound) insights.push('Capacity binds before the year is out: ' + num(p.unshippedTotal) + ' orders of demand cannot ship on the printers the plan owns, and closing that gap costs ' + money(p.capexTotal) + ' of printer capex, paid in cash even though it never touches EBITDA. The year ends with ' + p.printersEnd + ' printers.');
    insights.push('Contribution per delivered order, blended across the channel mix, is ' + money(b.contributionPerOrder) + ' before acquisition (' + pc(b.marginPct) + ' of net revenue) and ' + money(b.contributionAfterMarketingPerOrder) + ' after it.');
    insights.push('The channel plan blends to a CAC of ' + money(E.planCac(state.inputs)) + '. This scenario assumes ' + money(scen().cac) + ', which is ' + (scen().cac < E.planCac(state.inputs) ? 'below that blend and therefore not credible without evidence' : 'at or above that blend') + '.');
    html += panel('What the model says', '<ul class="clean">' + insights.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>', 'Regenerated from the current inputs', '');

    html += '<div class="split" style="margin-top:14px">' +
      panel('Gross sales by month, ' + scen().label.toLowerCase() + ' case', chartBars(rows.map(function (r) { return { v: r.grossSales, label: 'Month ' + r.month, short: 'M' + r.month, text: money(r.grossSales) }; }), { label: 'Monthly gross sales', height: 130 }), '₹, incl. GST') +
      panel('Cash balance by month', chartLine(rows.map(function (r) { return { v: r.cashClosing, label: 'Month ' + r.month, text: compact(r.cashClosing) }; }), { label: 'Cash balance', height: 130 }), 'Opening ' + compact(state.inputs.workingCapital.openingCash)) +
      '</div>';

    var quality = [
      { k: 'actual', n: Object.keys(D.actuals).filter(function (x) { return x !== 'note'; }).filter(function (x) { return D.actuals[x]; }).length },
      { k: 'assumption', n: countInputs() },
      { k: 'target', n: D.decisionGates.length },
      { k: 'missing', n: D.manufacturing.missing.length + D.marketing.missing.length + 2 }
    ];
    html += panel('Where the numbers come from', '<div class="chips">' + quality.map(function (q) { return '<span class="chip">' + badge(q.k) + ' ' + q.n + '</span>'; }).join('') + '</div>' +
      '<p class="small muted">Every derived figure shows its formula when <b>Formulas</b> is on. Assumption sources and open gaps are listed on the last tab.</p>', '', 'tight');
    return html;
  });

  function countInputs() {
    var n = 0;
    (function walk(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (v && typeof v === 'object') walk(v); else n++; }); })(state.inputs);
    Object.keys(state.scenarios).forEach(function (k) { n += Object.keys(state.scenarios[k]).length - 1; });
    return n;
  }
