/* ============ 16. CASH FLOW & WORKING CAPITAL ============ */
  tab('cash', 'Cash flow & working capital', function () {
    var p = proj(), inp = state.inputs, rows = p.rows;
    var html = '<h1>Cash flow and working capital</h1><p class="lede">Profit is an opinion; cash is the constraint. This is where a profitable plan still runs out of money.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Opening cash', compact(inp.workingCapital.openingCash), 'Day one', 'assumption') +
      kpi('Lowest balance', compact(p.lowestCash), 'Month ' + p.fundingNeedMonth, 'derived', p.lowestCash < 0 ? 'neg' : 'pos') +
      kpi('Peak funding need', compact(p.fundingNeed), p.fundingNeed > 0 ? 'Arrange before launch' : 'Not needed at these inputs', 'derived', p.fundingNeed > 0 ? 'warnc' : 'pos') +
      kpi('Closing cash, M12', compact(rows[11].cashClosing), 'After inventory and GST', 'derived', cls(rows[11].cashClosing)) +
      '</div>';
    html += panel('Monthly cash', chartLine(rows.map(function (r) { return { v: r.cashClosing, label: 'Month ' + r.month, text: compact(r.cashClosing) }; }), { label: 'Cash balance', height: 150 }), 'Balance at month end');
    html += '<div style="margin-top:14px">' + panel('Cash bridge by month', '<div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="r">Cash collected</th><th class="r">Variable</th><th class="r">Marketing</th><th class="r">Fixed</th><th class="r">Inventory Δ</th><th class="r">GST paid</th><th class="r">Printer capex</th><th class="r">Net cash</th><th class="r">Closing</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>M' + r.month + '</td><td class="r num">' + money(r.cashCollected) + '</td><td class="r num neg">' + money(-r.variableCost) + '</td><td class="r num neg">' + money(-r.marketing) + '</td><td class="r num neg">' + money(-r.fixed) + '</td><td class="r num ' + cls(-r.inventoryDelta) + '">' + money(-r.inventoryDelta) + '</td><td class="r num neg">' + money(-r.gstDue) + '</td><td class="r num ' + (r.capex ? 'neg' : 'muted') + '">' + (r.capex ? money(-r.capex) : '—') + '</td><td class="r num ' + cls(r.cashFlow) + '">' + money(r.cashFlow) + '</td><td class="r num ' + cls(r.cashClosing) + '"><b>' + money(r.cashClosing) + '</b></td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>Year</td><td class="r num">' + money(rows.reduce(function (a, r) { return a + r.cashCollected; }, 0)) + '</td><td class="r num neg">' + money(-p.totals.variableCost) + '</td><td class="r num neg">' + money(-p.totals.marketing) + '</td><td class="r num neg">' + money(-p.totals.fixed) + '</td><td class="r num">' + money(-(rows[11].inventoryValue)) + '</td><td class="r num neg">' + money(-rows.reduce(function (a, r) { return a + r.gstDue; }, 0)) + '</td><td class="r num neg">' + money(-p.capexTotal) + '</td><td class="r num">' + money(rows[11].cashClosing - inp.workingCapital.openingCash) + '</td><td class="r num">' + money(rows[11].cashClosing) + '</td></tr></tfoot></table></div><p class="sticky-note">Printer capex is cash out in the month a printer is bought and never appears in EBITDA, so a plan can look better on EBITDA than it does in the bank. That gap is the whole reason this table exists.</p>', '', 'tight') + '</div>';

    var wc = '<div class="tbl-wrap"><table><thead><tr><th>Working capital item</th><th class="r">Value</th><th>Note</th></tr></thead><tbody>' +
      '<tr><td>Inventory (raw material)</td><td class="r num">' + money(rows[11].inventoryValue) + '</td><td class="small muted">' + inp.workingCapital.inventoryDays + ' days of demand at month 12</td></tr>' +
      '<tr><td>Money in transit</td><td class="r num">' + money(rows[11].receivables) + '</td><td class="small muted">marketplace payouts at ' + inp.workingCapital.marketplacePayoutDays + ' days, courier cash at ' + inp.workingCapital.codRemitDays + ' days</td></tr>' +
      '<tr><td>GST payable</td><td class="r num">' + money(rows[11].gst) + '</td><td class="small muted">one month in arrears</td></tr>' +
      '<tr><td>Supplier credit</td><td class="r num">' + money(0) + '</td><td class="small muted">filament bought prepaid; no terms agreed</td></tr>' +
      '</tbody></table></div>';
    html += '<div class="split" style="margin-top:14px">' + panel('Working capital at month 12', wc, '', 'tight') +
      panel('Funding note', '<p class="small muted">' + (p.fundingNeed > 0
        ? 'At these inputs the business needs about ' + money(p.fundingNeed) + ' of funding before it can run this plan, peaking in month ' + p.fundingNeedMonth + '. That is either founder capital, a small loan, or a slower plan.'
        : 'At these inputs the plan funds itself from the opening balance. That is unusual and worth double-checking: a single wrong assumption, especially CAC or conversion, moves it.') + '</p><p class="small muted">No financing is in place and none has been sought.</p>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 17. MONTHLY OPERATING PLAN ============ */
  tab('plan', 'Monthly operating plan', function () {
    var p = proj(), rows = p.rows, inp = state.inputs;
    var html = '<h1>Monthly operating plan</h1><p class="lede">The whole business month by month: demand, production, spend and the result. This is the table to run the business against.</p>';
    html += panel('Twelve months, ' + scen().label.toLowerCase() + ' case', '<div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="r">Demand</th><th class="r">Shipped</th><th class="r">Unshipped</th><th class="r">AOV</th><th class="r">Net ₹</th><th class="r">EBITDA ₹</th><th class="r">Capex ₹</th><th class="r">Printers</th><th class="r">Util.</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>M' + r.month + '</td><td class="r num">' + num(r.demandOrders) + '</td><td class="r num">' + num(r.orders) + '</td><td class="r num ' + (r.unshippedOrders ? 'warnc' : '') + '">' + (r.unshippedOrders ? num(r.unshippedOrders) : '—') + '</td><td class="r num">' + money(r.aov) + '</td><td class="r num">' + money(r.netRevenue) + '</td><td class="r num ' + cls(r.ebitda) + '"><b>' + money(r.ebitda) + '</b></td><td class="r num">' + (r.capex ? money(r.capex) : '—') + '</td><td class="r num">' + r.printersAtStart + '→' + r.printersEnd + '</td><td class="r num">' + pc(r.capacityUtilPct) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>Year</td><td class="r num">' + num(p.totals.orders + p.totals.unshipped) + '</td><td class="r num">' + num(p.totals.orders) + '</td><td class="r num">' + num(p.totals.unshipped) + '</td><td></td><td class="r num">' + money(p.totals.netRevenue) + '</td><td class="r num ' + cls(p.totals.ebitda) + '">' + money(p.totals.ebitda) + '</td><td class="r num">' + money(p.totals.capex) + '</td><td colspan="2"></td></tr></tfoot></table></div>' +
      (p.capacityBound ? '<p class="note warn">Capacity binds: ' + num(p.totals.unshipped) + ' orders of demand cannot ship on the printers this plan owns, so they are not counted as revenue. Buying ' + num(p.printersBought) + ' more printer(s) for ' + money(p.capexTotal) + ' is what closes the gap, and that spend is in the cash flow.</p>' : '<p class="sticky-note">Capacity covers demand every month in this scenario.</p>') +
      '<p class="sticky-note">Shipped orders carry revenue; unshipped demand is shown and deliberately not sold. Capex is cash out in the month a printer is bought, which is why EBITDA and cash can disagree.</p>', 'Edit the scenario inputs to change the plan', '');

    html += '<div class="split" style="margin-top:14px">' +
      panel('Capacity', '<div class="tbl-wrap"><table><thead><tr><th>Input</th><th class="r">Value</th></tr></thead><tbody>' +
        '<tr><td>Printers owned or planned</td><td class="r">' + inputNum('inputs.capacity.printers', inp.capacity.printers, { min: 0, step: 1 }) + '</td></tr>' +
        '<tr><td>Scheduled hours / day</td><td class="r">' + inputNum('inputs.capacity.scheduledHoursPerDay', inp.capacity.scheduledHoursPerDay, { min: 1, max: 24, step: 1 }) + '</td></tr>' +
        '<tr><td>Uptime</td><td class="r">' + inputNum('inputs.capacity.uptimePct', inp.capacity.uptimePct, { min: 0, max: 100, step: 5 }) + '%</td></tr>' +
        '<tr><td>Good-unit yield</td><td class="r">' + inputNum('inputs.capacity.yieldPct', inp.capacity.yieldPct, { min: 0, max: 100, step: 1 }) + '%</td></tr>' +
        '<tr><td>Units / printer / month</td><td class="r num">' + num(unitsPerPrinter()) + '</td></tr>' +
        '<tr><td>Printers at month 12 (owned or bought)</td><td class="r num">' + rows[11].printersEnd + ' of ' + Math.ceil(rows[11].printersNeeded || 0) + ' needed for full demand</td></tr>' +
        '<tr><td>Unshipped demand, year 1</td><td class="r num">' + num(proj().totals.unshipped) + ' orders, ' + money(proj().capexTotal) + ' of printer capex</td></tr>' +
        '</tbody></table></div>', '', 'tight') +
      panel('Operating notes', '<ul class="clean">' +
        ['One unit per order is assumed; bundles would raise units per order and change capacity', 'Print time is an estimate per SKU, not a measured slicer figure', 'Peak months need spare capacity, not full utilisation', 'Delivery promises should be capacity-gated, not demand-gated'].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', '', 'tight') +
      '</div>';
    return html;
  });

  /* ============ 18. FORECASTS & SCENARIOS ============ */
  tab('scenarios', 'Forecasts & scenarios', function () {
    var keys = ['conservative', 'base', 'aggressive'];
    var html = '<h1>Forecasts and scenarios</h1><p class="lede">Three cases you can edit line by line. The differences are demand and acquisition, not cost optimism: the cost structure is shared across all three.</p>';

    var rows = [
      ['ordersStart', 'Orders in month 1', 0, 1],
      ['growthPct', 'Monthly growth %', 0, 1],
      ['aovFactor', 'AOV factor (× selling price)', 0.5, 0.05],
      ['cac', 'CAC ₹', 0, 10],
      ['returnPct', 'Return rate %', 0, 0.5],
      ['rtoCodPct', 'Cash orders returned %', 0, 0.5],
      ['rtoPrepaidPct', 'Prepaid orders returned %', 0, 0.5],
      ['codSharePct', 'COD share %', 0, 5],
      ['marketingFloor', 'Marketing floor ₹/month', 0, 5000]
    ];
    var table = '<div class="tbl-wrap"><table><thead><tr><th>Input</th>' + keys.map(function (k) { return '<th class="r">' + esc(state.scenarios[k].label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(r[1]) + '</td>' + keys.map(function (k) {
          return '<td class="r">' + inputNum('scenarios.' + k + '.' + r[0], state.scenarios[k][r[0]], { min: r[2], step: r[3] }) + '</td>';
        }).join('') + '</tr>';
      }).join('') +
      '<tr><td>Channel mix (D2C / marketplace / partner)</td>' + keys.map(function (k) {
        var c = state.scenarios[k].channel;
        return '<td class="r small">' + inputNum('scenarios.' + k + '.channel.d2c', c.d2c, { min: 0, max: 100, step: 5 }) + ' / ' + inputNum('scenarios.' + k + '.channel.marketplace', c.marketplace, { min: 0, max: 100, step: 5 }) + ' / ' + inputNum('scenarios.' + k + '.channel.partner', c.partner, { min: 0, max: 100, step: 5 }) + '</td>';
      }).join('') + '</tr>' +
      '</tbody></table></div>';
    html += panel('Scenario inputs', table, 'Shared cost structure applies to all three', '') +
      '<p class="sticky-note">AOV is not an independent number: it is the selling price on the Unit economics tab, times units per order, times each scenario factor. Effective AOVs now: ' +
      keys.map(function (k) { return esc(state.scenarios[k].label) + ' ' + money(aovNow(k).aov) + (aovNow(k).capped ? ' (capped at the highest SKU price)' : ''); }).join(' · ') + '.</p>';

    var summary = keys.map(function (k) {
      var p = proj(k);
      return '<tr' + (k === state.scenario ? ' style="background:var(--panel-2)"' : '') + '><td><b>' + esc(state.scenarios[k].label) + '</b></td>' +
        '<td class="r num">' + num(p.totals.orders) + '</td>' +
        '<td class="r num">' + compact(p.totals.grossSales) + '</td>' +
        '<td class="r num ' + cls(p.totals.contributionAfterMarketing) + '">' + compact(p.totals.contributionAfterMarketing) + '</td>' +
        '<td class="r num ' + cls(p.totals.ebitda) + '">' + compact(p.totals.ebitda) + '</td>' +
        '<td class="r num">' + (p.breakEvenOrdersPerMonth ? num(p.breakEvenOrdersPerMonth) : 'never') + '</td>' +
        '<td class="r num ' + (p.fundingNeed > 0 ? 'warnc' : 'pos') + '">' + compact(p.fundingNeed) + '</td>' +
        '<td class="r num">' + (p.firstProfitableMonth ? 'M' + p.firstProfitableMonth : '—') + '</td></tr>';
    }).join('');
    html += '<div style="margin-top:14px">' + panel('Twelve-month outcome', '<div class="tbl-wrap"><table><thead><tr><th>Scenario</th><th class="r">Orders</th><th class="r">Gross ₹</th><th class="r">Contribution after mktg</th><th class="r">EBITDA</th><th class="r">Break-even / mo</th><th class="r">Peak funding</th><th class="r">First profit</th></tr></thead><tbody>' + summary + '</tbody></table></div>', '', 'tight') + '</div>';

    keys.forEach(function (k) {
      var p = proj(k);
      html += '<div style="margin-top:14px">' + panel(esc(state.scenarios[k].label) + ' case, month by month',
        '<div class="tbl-wrap"><table><thead><tr><th>M</th><th class="r">Orders</th><th class="r">Gross ₹</th><th class="r">Contribution ₹</th><th class="r">After mktg ₹</th><th class="r">EBITDA ₹</th><th class="r">Cash ₹</th></tr></thead><tbody>' +
        p.rows.map(function (r) {
          return '<tr><td>M' + r.month + '</td><td class="r num">' + num(r.orders) + '</td><td class="r num">' + money(r.grossSales) + '</td><td class="r num">' + money(r.contribution) + '</td><td class="r num">' + money(r.contributionAfterMarketing) + '</td><td class="r num ' + cls(r.ebitda) + '">' + money(r.ebitda) + '</td><td class="r num ' + cls(r.cashClosing) + '">' + money(r.cashClosing) + '</td></tr>';
        }).join('') + '</tbody></table></div>', '', 'tight') + '</div>';
    });
    return html;
  });

  /* ============ 19. RISKS & SENSITIVITIES ============ */
  tab('risk', 'Risks & sensitivities', function () {
    var html = '<h1>Risks and sensitivities</h1><p class="lede">What would break this business, and how much each driver has to move before the plan stops working.</p>';
    html += panel('Risk register', '<div class="tbl-wrap"><table><thead><tr><th>Risk</th><th>Severity</th><th>Mitigation</th><th>Status</th></tr></thead><tbody>' +
      D.risks.map(function (r) {
        var sev = r.severity === 'Existential' ? 'neg' : r.severity === 'High' ? 'warnc' : 'muted';
        return '<tr><td><b>' + esc(r.risk) + '</b></td><td class="' + sev + '">' + esc(r.severity) + '</td><td class="small muted">' + esc(r.mitigation) + '</td><td>' + badge(r.kind) + '</td></tr>';
      }).join('') + '</tbody></table></div>', '', '');

    var cacAxis = [80, 120, 160, 200, 260];
    var priceAxis = [749, 849, 949, 999];
    var grid = E.sensitivity(state.inputs, scen(), 'cac', cacAxis, 'price.price', priceAxis);
    html += '<div class="split" style="margin-top:14px">' +
      panel('Contribution after marketing: CAC × AOV', '<div class="tbl-wrap"><table><thead><tr><th>Selling price ↓ / CAC →</th>' + cacAxis.map(function (x) { return '<th class="r">' + money(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        grid.map(function (row) { return '<tr' + (Number(row[0].y) === Number(state.inputs.price.price) ? ' class="hl"' : '') + '><td class="num">' + money(row[0].y) + '</td>' + row.map(function (c) { return '<td class="r num ' + cls(c.value) + '">' + money(c.value) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div><p class="sticky-note">Rows are the selling price, columns the CAC, cells the contribution per order after marketing. The axis stops at ₹999 because that is the highest costed SKU price. The highlighted row is the price in the model.</p>', 'Green is profitable per order') +
      panel('One-at-a-time drivers', '<div class="tbl-wrap"><table><thead><tr><th>Driver</th><th>Range</th><th class="r">Contribution swing</th></tr></thead><tbody>' +
        [['material.filamentPerKg', 'Filament ₹/kg', [800, 1000, 1400]], ['machine.printHours', 'Print hours', [2.5, 4, 6]], ['fulfilment.forwardShipping', 'Forward shipping ₹', [50, 70, 110]], ['cac', 'CAC ₹', [100, 150, 250]]].map(function (d) {
          var res = E.driver(state.inputs, scen(), d[0], d[2]);
          var vals = res.map(function (r) { return r.contribution; });
          return '<tr><td>' + esc(d[1]) + '</td><td class="small muted">' + d[2].join(' / ') + '</td><td class="r num ' + cls(vals[2] - vals[0]) + '">' + money(vals[0]) + ' → ' + money(vals[2]) + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="sticky-note">Each row recomputes the whole cost stack; the swing is what that single driver can do to per-order contribution.</p>', '') +
      '</div>';
    return html;
  });

  /* ============ 20. LAUNCH ROADMAP & TRACKER ============ */
  tab('roadmap', 'Launch roadmap', function () {
    var html = '<h1>Launch roadmap and execution tracker</h1><p class="lede">Thirty days to an invest, iterate or stop decision, with the gates that decide it. Tick items as they happen; ticks are stored in this browser.</p>';
    html += '<div class="split">' +
      panel('Plan', D.roadmap.map(function (r) {
        return '<div style="margin-bottom:14px"><h3>' + esc(r.phase) + ' ' + badge(r.kind) + '</h3><ul class="clean">' +
          r.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
      }).join(''), '', 'tight') +
      panel('Gates to pass', '<div class="tbl-wrap"><table><thead><tr><th>Gate</th><th>Threshold</th></tr></thead><tbody>' +
        D.decisionGates.map(function (g) { return '<tr><td>' + esc(g.metric) + '</td><td class="small">' + esc(g.threshold) + ' ' + badge(g.kind) + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="small muted" style="margin-top:10px">Stop if standard alternatives solve the problem at a much lower price, if fit fails repeatedly, or if scaled cost cannot reach the target margin.</p>', '', 'tight') +
      '</div>';

    var items = [];
    D.roadmap.forEach(function (r) { r.items.forEach(function (i) { items.push(r.phase + ' · ' + i); }); });
    html += '<div style="margin-top:14px">' + panel('Tracker', '<div>' + items.map(function (i) {
      var k = 'chk:' + i;
      return '<label class="row" style="cursor:pointer"><input type="checkbox" data-check="' + esc(k) + '" ' + (state.checked[k] ? 'checked' : '') + ' style="max-width:auto;width:16px;height:16px"><span class="lbl">' + esc(i) + '</span></label>';
    }).join('') + '</div><p class="sticky-note">' + Object.keys(state.checked).filter(function (k) { return state.checked[k]; }).length + ' of ' + items.length + ' complete.</p>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 21. ASSUMPTIONS & DATA QUALITY ============ */
  tab('assumptions', 'Assumptions & data quality', function () {
    var flat = [];
    (function walk(o, prefix) {
      Object.keys(o).forEach(function (k) {
        var v = o[k], path = prefix ? prefix + '.' + k : k;
        if (v && typeof v === 'object') walk(v, path); else if (typeof v === 'number') flat.push([path, v]);
      });
    })(state.inputs, '');
    var html = '<h1>Assumptions and data quality</h1><p class="lede">Every input the model uses, where it came from, and what is still missing. If a number here is wrong, the model is wrong, so this is the tab to argue with.</p>';

    html += '<div class="note">' + badge('actual') + ' <b>Actuals: ' + D.actuals.orders + ' orders, ' + money(D.actuals.revenue) + ' revenue, ' + D.actuals.customers + ' customers.</b> ' + esc(D.actuals.note) + '</div>';

    html += panel('Model inputs', '<div class="tbl-wrap"><table><thead><tr><th>Input</th><th class="r">Value</th><th>Type</th></tr></thead><tbody>' +
      flat.map(function (f) {
        return '<tr><td class="num">' + esc(f[0]) + '</td><td class="r">' + inputNum('inputs.' + f[0], f[1], {}) + '</td><td>' + badge('assumption') + '</td></tr>';
      }).join('') + '</tbody></table></div>', flat.length + ' inputs', 'tight');

    html += '<div class="split" style="margin-top:14px">' +
      panel('What is missing', '<ul class="clean">' +
        D.manufacturing.missing.concat(D.marketing.missing).concat(['No supplier quotation for filament, packaging or courier', 'No measured slicer time for any SKU', 'No customer interviews completed', 'No payment gateway connected', 'No GST registration or HSN classification confirmed']).map(function (x) { return '<li>' + esc(x) + ' ' + badge('missing') + '</li>'; }).join('') + '</ul>', '', 'tight') +
      panel('Sources', '<ul class="clean">' + D.sources.map(function (s) { return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>'; }).join('') + '</ul><p class="small muted" style="margin-top:10px">These are public benchmarks used to shape cost structure, not quotations. Every figure derived from them is marked as an estimate.</p>', '', 'tight') +
      '</div>';

    html += '<div style="margin-top:14px">' + panel('How to change the model', '<ul class="clean">' +
      ['Edit any number with a box around it: every dependent figure recalculates immediately', 'Turn on Formulas to see the arithmetic behind a derived line', 'Switch scenario from the selector at the top of the Inputs drawer', 'Export writes the full model to a JSON file you can keep or share', 'Import restores a previously exported model', 'Reset restores every input to the December 2026 defaults'].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', '', 'tight') + '</div>';

    html += '<footer class="deck"><span>NOOKMORPH business workspace · ' + esc(D.meta.prepared) + '</span><span>Prepared for ' + esc(D.meta.owner) + '</span><span>Not linked from the storefront</span><span>No trading has occurred</span></footer>';
    return html;
  });

  /* ================= shell ================= */
  var rail = document.getElementById('rail');
  var main = document.getElementById('main');

  function renderRail() {
    var html = '', group = '', i = 0;
    var byId = {}; TABS.forEach(function (t) { byId[t.id] = t; });
    TABS = GROUPS.reduce(function (a, g) { return a.concat(g[1].map(function (id) { return byId[id]; })); }, []);
    GROUPS.forEach(function (g) { g[1].forEach(function (id) {
      var t = byId[id];
      if (group !== g[0]) { group = g[0]; html += '<h2>' + esc(group) + '</h2>'; }
      i++;
      html += '<button data-tab="' + t.id + '" aria-current="' + (state.tab === t.id) + '"><span class="n">' + String(i).padStart(2, '0') + '</span><span>' + esc(t.label) + '</span></button>';
    }); });
    rail.innerHTML = html;
  }
  /* The rail follows the business: the plan, making, moving, selling, money. */
  var GROUPS = [
    ['Start here', ['overview', 'setup', 'roadmap']],
    ['Orders', ['desk', 'flow']],
    ['Make', ['methods', 'scheduler', 'quality', 'manufacturing', 'inventory', 'team']],
    ['Move', ['warehouse', 'logistics', 'orderops', 'returns']],
    ['Sell', ['portfolio', 'demand', 'market', 'pricing', 'marketing', 'sales']],
    ['Money', ['unit', 'contribution', 'revenue', 'cash', 'plan', 'scenarios']],
    ['Risk and rules', ['compliance', 'risk', 'assumptions']]
  ];
  function currentTab() {
    return TABS.filter(function (t) { return t.id === state.tab; })[0] || TABS[0];
  }
  var pendingFocus = null, renderTimer = null;
  function render() {
    var t = currentTab();
    try {
      main.innerHTML = t.render();
    } catch (err) {
      main.innerHTML = '<h1>Something broke in this tab</h1><p class="lede">' + esc(err && err.message) + '</p>';
      if (window.console) console.error(err);
    }
    renderRail();
    if (pendingFocus) {
      var el = main.querySelector('[data-path="' + pendingFocus + '"]');
      if (el) el.focus({ preventScroll: true });
      pendingFocus = null;
    }
  }
  function renderDrawer() {
    var body = document.getElementById('drawer-body');
    var html = '<h3>Scenario</h3><div class="seg" role="group" aria-label="Scenario">' +
      Object.keys(state.scenarios).map(function (k) {
        return '<button data-scenario="' + k + '" aria-pressed="' + (state.scenario === k) + '">' + esc(state.scenarios[k].label) + '</button>';
      }).join('') + '</div>';
    html += '<h3 style="margin-top:16px">Shared cost structure</h3>';
    var sections = [
      ['price', 'Price'], ['material', 'Material'], ['machine', 'Machine'], ['labour', 'Labour'],
      ['overheads', 'Overheads'], ['fulfilment', 'Fulfilment'], ['payments', 'Payments'],
      ['returns', 'Returns'], ['marketing', 'Marketing'], ['fixed', 'Fixed costs'],
      ['capacity', 'Capacity'], ['workingCapital', 'Working capital']
    ];
    sections.forEach(function (s) {
      var obj = state.inputs[s[0]];
      html += '<div style="margin-top:10px"><h3>' + esc(s[1]) + '</h3>';
      Object.keys(obj).forEach(function (k) {
        if (typeof obj[k] !== 'number') return; // the channel plan has its own table on Marketing
        html += '<div class="row"><span class="lbl">' + esc(k.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); })) + '</span>' + inputNum('inputs.' + s[0] + '.' + k, obj[k], {}) + '</div>';
      });
      html += '</div>';
    });
    body.innerHTML = html;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var mm = e.target.closest('[data-method]');
    if (mm) { state.method = mm.getAttribute('data-method'); save(); render(); return; }
    if (deskClick(e)) return;
    var t = e.target.closest('[data-tab]');
    if (t) { state.tab = t.getAttribute('data-tab'); save(); render(); window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    var f = e.target.closest('[data-filter]');
    if (f) {
      var key = f.getAttribute('data-filter');
      if (key === 'q') return;
      state.filters[key] = f.getAttribute('data-value'); save(); render(); return;
    }
    var sc = e.target.closest('[data-scenario]');
    if (sc) { state.scenario = sc.getAttribute('data-scenario'); save(); renderDrawer(); render(); return; }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.matches('[data-filter="q"]')) {
      state.filters.q = el.value; save();
      var pos = el.selectionStart;
      render();
      var again = main.querySelector('[data-filter="q"]');
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
      return;
    }
    if (el.matches('[data-path]')) {
      var path = el.getAttribute('data-path');
      var val = el.value === '' ? null : Number(el.value);
      if (val !== null && !isFinite(val)) return;
      if (path.indexOf('skuGrams.') === 0 || path.indexOf('skuPrices.') === 0) {
        var parts = path.split('.');
        var bucket = parts[0] === 'skuGrams' ? state.skuGrams : state.skuPrices;
        if (val === null) delete bucket[parts[1]]; else bucket[parts[1]] = val;
      } else if (path.indexOf('m.') === 0) {
        var mp = path.split('.'), mk = D.methods[mp[1]];
        if (val === null) return;
        mk[mp[2]] = val;
        state.methodEdits[mk.key] = Object.assign({}, state.methodEdits[mk.key]);
        state.methodEdits[mk.key][mp[2]] = val;
      } else if (path.indexOf('market') === 0) {
        setPath(state, path, val);
      } else {
        setPath(state, path, val == null ? 0 : val);
      }
      save();
      // Redrawing on every key would eat "0." and the caret, so the page
      // catches up once typing pauses, or at once when the field is left.
      clearTimeout(renderTimer);
      var inDrawer = document.getElementById('drawer').contains(el);
      renderTimer = setTimeout(function () { settle(inDrawer ? null : path); }, 700);
      return;
    }
  });

  function settle(path) {
    clearTimeout(renderTimer); renderTimer = null;
    var active = document.activeElement;
    pendingFocus = path && active && active.getAttribute('data-path') === path ? path : null;
    render();
  }
  document.addEventListener('focusout', function (e) {
    if (!renderTimer || !e.target.matches('[data-path]')) return;
    clearTimeout(renderTimer);
    // After the browser has moved focus, so the redraw can keep it there.
    renderTimer = setTimeout(function () {
      var a = document.activeElement;
      settle(a && main.contains(a) ? a.getAttribute('data-path') : null);
    }, 0);
  });

  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-check]')) {
      state.checked[e.target.getAttribute('data-check')] = e.target.checked; save(); render();
    }
  });

  document.getElementById('btn-formulas').addEventListener('click', function () {
    state.showFormulas = !state.showFormulas;
    this.setAttribute('aria-pressed', state.showFormulas);
    save(); render();
  });
  document.getElementById('btn-assumptions').addEventListener('click', function () {
    renderDrawer();
    document.getElementById('drawer').classList.add('open');
  });
  document.getElementById('btn-close-drawer').addEventListener('click', function () {
    document.getElementById('drawer').classList.remove('open');
  });
  document.getElementById('drawer').addEventListener('click', function (e) {
    if (e.target.id === 'drawer') this.classList.remove('open');
  });
  document.getElementById('btn-reset').addEventListener('click', function () {
    if (!window.confirm('Reset every input to the December 2026 defaults? Your edits in this browser will be lost.')) return;
    var tab = state.tab;
    state = freshState();
    state.tab = tab;
    applyMethodEdits(); save(); renderDrawer(); render();
  });
  document.getElementById('btn-export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), model: state }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nookmorph-model-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  });
  document.getElementById('btn-import').addEventListener('click', function () {
    document.getElementById('file-import').click();
  });
  document.getElementById('file-import').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        var model = parsed.model || parsed;
        if (!model || !model.inputs || !model.scenarios) throw new Error('Not a NOOKMORPH model file');
        if (model.v !== 2) migrate(model);
        state = deepMerge(freshState(), model);
        applyMethodEdits(); save(); renderDrawer(); render();
        alert('Model imported.');
      } catch (err) {
        alert('That file could not be read as a model: ' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });
  document.getElementById('btn-logout').addEventListener('click', function () {
    window.location.href = '{{DECK}}/signout';
  });

  /* ---------- boot ---------- */
  var whoEl = document.getElementById('who');
  var roleEl = document.getElementById('role');
  var user = window.NM_USER || {};
  if (whoEl) whoEl.innerHTML = user.name ? '<b>' + esc(user.name) + '</b>' : (user.email || '');
  if (roleEl) roleEl.textContent = user.role || 'owner';
  document.getElementById('saved').textContent = 'Saved in this browser';
  document.getElementById('btn-formulas').setAttribute('aria-pressed', state.showFormulas);
  render();
})();
