/* ============ 9. UNIT ECONOMICS ============ */
  tab('unit', 'Unit economics', function () {
    var u = unitNow(), inp = state.inputs;
    var groups = [['revenue', 'Revenue'], ['manufacturing', 'Manufacturing'], ['fulfilment', 'Fulfilment'], ['channel', 'Channel, payment and returns'], ['total', 'Totals']];
    var html = '<h1>Unit economics</h1><p class="lede">One delivered order at ' + money(aovNow().aov) + ' on the own D2C site, built from the bottom up. Turn on <b>Formulas</b> to see the arithmetic behind each line; nothing here is typed in by hand.</p>';

    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Net revenue', money(u.netRevenue), 'Ex-GST at ' + pc(u.gstRate), 'derived') +
      kpi('Variable cost', money(u.variableCost), 'Everything except acquisition', 'derived') +
      kpi('Contribution', money(u.contribution), pc(u.contributionMarginPct) + ' of net revenue', 'derived', cls(u.contribution)) +
      kpi('After marketing', money(u.contributionAfterMarketing), pc(u.contributionAfterMarketingPct) + ' of net revenue', 'derived', cls(u.contributionAfterMarketing)) +
      '</div>';

    var table = '<div class="tbl-wrap"><table><thead><tr><th>Line</th><th class="r">₹ / order</th><th class="r">% of net</th><th>Basis</th></tr></thead><tbody>';
    groups.forEach(function (g) {
      var lines = u.lines.filter(function (l) { return l.group === g[0]; });
      if (!lines.length) return;
      table += '<tr><td colspan="4" style="padding-top:14px"><h3 style="margin:0">' + g[1] + '</h3></td></tr>';
      table += lines.map(function (l) {
        var isTotal = l.key === 'variableCost' || l.key === 'contribution' || l.key === 'contributionAfterMarketing' || l.key === 'manufacturing' || l.key === 'fulfilment';
        return '<tr class="' + (isTotal ? 'derived' : '') + '"><td>' + (isTotal ? '<b>' + esc(l.label) + '</b>' : esc(l.label)) + ' ' + badge(l.kind) + formula(l.formula) + '</td>' +
          '<td class="r num">' + money2(l.value) + '</td>' +
          '<td class="r num dim">' + pc((l.value / u.realisedRevenue) * 100) + '</td>' +
          '<td class="small muted">' + esc(l.formula) + '</td></tr>';
      }).join('');
    });
    table += '</tbody></table></div>';
    html += panel('Per-order build', table, 'At ' + money(aovNow().aov) + ' customer price');

    var bridge = '<div class="tbl-wrap"><table><thead><tr><th>Bridge</th><th class="r">₹</th><th class="r">Running</th></tr></thead><tbody>';
    var run = u.price;
    bridge += '<tr><td>Customer price (incl. GST)</td><td class="r num">' + money2(u.price) + '</td><td class="r num">' + money2(run) + '</td></tr>';
    run -= (u.price - u.netRevenue);
    bridge += '<tr><td>GST collected, not earned</td><td class="r num neg">−' + money2(u.price - u.netRevenue) + '</td><td class="r num">' + money2(run) + '</td></tr>';
    [['manufacturing', 'Manufacturing'], ['fulfilment', 'Fulfilment']].forEach(function (k) {
      run -= u[k[0]];
      bridge += '<tr><td>' + k[1] + '</td><td class="r num neg">−' + money2(u[k[0]]) + '</td><td class="r num">' + money2(run) + '</td></tr>';
    });
    var other = u.variableCost - u.manufacturing - u.fulfilment;
    run -= other;
    bridge += '<tr><td>Channel, payment, COD and returns</td><td class="r num neg">−' + money2(other) + '</td><td class="r num">' + money2(run) + '</td></tr>';
    run -= u.acquisition;
    bridge += '<tr><td>Acquisition at ' + money(scen().cac) + '</td><td class="r num neg">−' + money2(u.acquisition) + '</td><td class="r num ' + cls(run) + '"><b>' + money2(run) + '</b></td></tr>';
    bridge += '</tbody></table></div>';
    html += '<div style="margin-top:14px">' + panel('From price to profit, one order', bridge, '', 'tight') + '</div>';

    html += '<div style="margin-top:14px">' + panel('Price and tax', '<div class="grid g4">' +
      '<div class="row"><span class="lbl">Selling price<small>Incl. GST</small></span>' + inputNum('inputs.price.price', inp.price.price, { min: 0, step: 50 }) + '</div>' +
      '<div class="row"><span class="lbl">GST rate<small>Verify HSN with a CA</small></span>' + inputNum('inputs.tax.gstRate', inp.tax.gstRate, { min: 0, max: 28, step: 1 }) + '</div>' +
      '<div class="row"><span class="lbl">Units per order<small>AOV is price × this × the scenario factor</small></span>' + inputNum('inputs.price.unitsPerOrder', inp.price.unitsPerOrder, { min: 1, max: 4, step: 1 }) + '</div>' +
      '</div><p class="sticky-note">The GST rate is an assumption for illustration. Confirm the HSN classification and input-credit treatment before invoicing anyone.</p>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 10. PRICING, DISCOUNTS & COUPONS ============ */
  tab('pricing', 'Pricing & coupons', function () {
    var inp = state.inputs, u = unitNow();
    var eff = aovNow();
    var html = '<h1>Pricing, discounts and coupons</h1><p class="lede">The real selling price, what a discount actually costs, and the coupon rules that would apply if this launched. Coupons are proposals with stated limits, not running promotions. No SKU has an MRP, so nothing is priced against a struck-through anchor.</p>';

    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Selling price', money(inp.price.price), 'Incl. GST, the highest of the costed SKUs', 'assumption') +
      kpi('Units per order', num(inp.price.unitsPerOrder), 'One unit unless a bundle is bought', 'assumption') +
      kpi('Effective AOV', money(eff.aov), eff.capped ? 'Capped at the top SKU price' : 'Price × units × scenario factor', 'derived') +
      kpi('Contribution at this price', money(u.contributionAfterMarketing), 'After acquisition', 'derived', cls(u.contributionAfterMarketing)) +
      '</div>';

    var probe = [499, 599, 699, 799, 899, 999];
    if (probe.indexOf(Number(inp.price.price)) < 0) probe.push(Number(inp.price.price));
    probe.sort(function (a, b) { return a - b; });
    var grid = E.driver(state.inputs, scen(), 'price.price', probe);
    html += panel('What a discount actually costs', '<div class="tbl-wrap"><table><thead><tr><th class="r">Selling price</th><th class="r">Contribution / order</th><th class="r">Margin</th><th class="r">Break-even orders / mo</th><th>Read</th></tr></thead><tbody>' +
      grid.map(function (g) {
        var be = g.contribution > 0 ? fixedMonthly() / g.contribution : null;
        return '<tr' + (Number(g.value) === Number(inp.price.price) ? ' class="hl"' : '') + '><td class="r num">' + money(g.value) + (Number(g.value) === Number(inp.price.price) ? ' ←' : '') + '</td><td class="r num ' + cls(g.contribution) + '">' + money2(g.contribution) + '</td><td class="r num">' + pc(g.marginPct) + '</td><td class="r num">' + (be ? num(be) : 'never') + '</td><td class="small muted">' + (g.contribution > 0 ? (be < 400 ? 'workable' : 'needs volume') : 'loses money per order') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="sticky-note">Each row recomputes the whole cost stack at that price, including channel fees that move with price. This is why a 10% discount costs more than 10% of margin. The arrow marks the price the model is actually using; change the selling price on the unit economics tab and both this table and the row marker follow.</p>', '', 'tight');

    html += '<div class="split" style="margin-top:14px">' +
      panel('Proposed coupon rules', '<div class="tbl-wrap"><table><thead><tr><th>Code</th><th>Rule</th><th>Status</th></tr></thead><tbody>' +
        D.pricing.coupons.map(function (c) { return '<tr><td class="num"><b>' + esc(c.code) + '</b></td><td>' + esc(c.rule) + '</td><td>' + badge(c.kind) + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="small muted" style="margin-top:10px"><b>Stacking:</b> ' + esc(D.pricing.stacking) + '</p>') +
      panel('Rules that protect margin', '<ul class="clean">' +
        ['One code per order, never two', 'A discount code cannot combine with bundle pricing on the same item', 'Free shipping starts at ₹499, so it only builds baskets for the ₹299 to ₹449 designs; the ₹999 hero already ships free and the cost is in its margin', 'Cash on delivery capped at ₹2,000. The ₹35 fee should become a prepaid saving: extra cash charges are under a government probe', 'No countdown timers and no fake scarcity: urgency only from real stock or a real offer end date'].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', '', 'tight') +
      '</div>';

    html += '<div style="margin-top:14px">' + panel('Gifts and loyalty', '<p class="small muted">' + esc(D.pricing.gifts.note) + '</p><div class="row"><span class="lbl">Repeat purchase rate assumed in the model<small>Affects nothing until repeat revenue is modelled separately</small></span>' + inputNum('demand.repeatRatePct', state.demand.repeatRatePct, { min: 0, max: 60, step: 1 }) + '</div>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 11. MARKETING SPEND & CAC ============ */
  tab('marketing', 'Marketing & CAC', function () {
    var sc = scen(), p = proj();
    var spend12 = p.totals.marketing;
    var orders12 = p.totals.orders;
    var blendedCac = orders12 ? spend12 / orders12 : 0;
    var html = '<h1>Marketing spend and CAC</h1><p class="lede">What acquisition would cost by channel, what the plan implies in total, and how much room there is between CAC and contribution per order.</p>';

    var planCac = E.planCac(state.inputs);
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Planned CAC', money(sc.cac), sc.cac < planCac ? 'Below the channel plan blend of ' + money(planCac) + ', which cannot be right' : 'At or above the channel plan blend of ' + money(planCac), sc.cac < planCac ? 'missing' : 'assumption') +
      kpi('Blended CAC, 12 months', money(blendedCac), 'Spend ÷ orders', 'derived') +
      kpi('Marketing, 12 months', compact(spend12), pc((spend12 / p.totals.netRevenue) * 100) + ' of net revenue', 'derived') +
      kpi('Headroom per order', money(blend().contributionPerOrder), 'Contribution before acquisition', 'derived', cls(blend().contributionPerOrder)) +
      '</div>';

    var planRows = (state.inputs.marketing.channelPlan || []).map(function (c, i) {
      return '<tr><td>' + esc(c.channel) + '</td><td class="r">' + inputNum('inputs.marketing.channelPlan.' + i + '.sharePct', c.sharePct, { min: 0, max: 100, step: 5 }) + '%</td><td class="r">' + inputNum('inputs.marketing.channelPlan.' + i + '.cac', c.cac, { min: 0, step: 10 }) + '</td><td class="r num">' + money(c.sharePct * c.cac / 100) + '</td></tr>';
    }).join('');
    var planShare = (state.inputs.marketing.channelPlan || []).reduce(function (a, c) { return a + Number(c.sharePct); }, 0);
    html += panel('Blended CAC from the channel plan', '<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="r">Share of orders</th><th class="r">CAC ₹</th><th class="r">Weighted ₹</th></tr></thead><tbody>' + planRows +
      '</tbody><tfoot><tr><td>Blended</td><td class="r num">' + num(planShare) + '%</td><td></td><td class="r num"><b>' + money(planCac) + '</b></td></tr></tfoot></table></div>' +
      '<p class="sticky-note">A blended CAC below every channel it is blended from is arithmetic, not optimism. The scenario CAC is compared with this figure above, and flagged when it is lower.</p>', '', 'tight');
    html += '<div style="margin-top:14px">' + panel('Channel notes', '<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>Job</th><th class="r">CAC ₹</th><th>Status</th></tr></thead><tbody>' +
      D.marketing.channels.map(function (c) { return '<tr><td><b>' + esc(c.channel) + '</b></td><td>' + esc(c.job) + '</td><td class="r num">' + money(c.cac) + '</td><td>' + badge(c.kind) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="sticky-note">No campaign has run. These are planned acquisition costs to be replaced by the first real campaign result.</p>', '', 'tight') + '</div>';

    var maxCac = blend().contributionPerOrder;
    html += '<div style="margin-top:14px">' + panel('CAC sensitivity', '<div class="tbl-wrap"><table><thead><tr><th class="r">CAC</th><th class="r">Contribution after marketing</th><th class="r">Break-even orders / mo</th><th>Read</th></tr></thead><tbody>' +
      E.driver(state.inputs, sc, 'cac', [60, 100, 150, 200, 250, 300, 400]).map(function (d) {
        var be = d.contribution > 0 ? fixedMonthly() / d.contribution : null;
        return '<tr><td class="r num">' + money(d.value) + '</td><td class="r num ' + cls(d.contribution) + '">' + money2(d.contribution) + '</td><td class="r num">' + (be ? num(be) : 'never') + '</td><td class="small muted">' + (d.contribution > 0 ? 'profitable per order' : 'loses money per order') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="sticky-note">Ceiling: at the ' + money(aovNow().aov) + ' AOV this scenario uses, a CAC above about ' + money(maxCac) + ' makes every order loss-making before fixed costs.</p>', '', 'tight') + '</div>';

    html += '<div style="margin-top:14px">' + panel('Missing before this is a real plan', '<ul class="clean">' + D.marketing.missing.map(function (x) { return '<li>' + esc(x) + ' ' + badge('missing') + '</li>'; }).join('') + '</ul>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 12. SALES & CHANNEL PERFORMANCE ============ */
  tab('sales', 'Sales & channels', function () {
    var sc = scen();
    var chans = Object.keys(sc.channel);
    var html = '<h1>Sales and channel performance</h1><p class="lede">The same product earns different margins depending on where it is sold. Channel mix is an input; per-channel contribution is computed with that channel\'s fees and realisation.</p>';

    var mixRows = chans.map(function (k) {
      var c = E.channels()[k];
      var u = E.unit(state.inputs, { price: aovNow().aov, units: state.inputs.price.unitsPerOrder, channel: k, returnPct: sc.returnPct, rtoPct: rtoNow(), codSharePct: sc.codSharePct, cac: sc.cac });
      return '<tr><td><b>' + esc(c.label) + '</b></td><td class="r">' + inputNum('scenarios.' + state.scenario + '.channel.' + k, sc.channel[k], { min: 0, max: 100, step: 5 }) + '%</td>' +
        '<td class="r num">' + money(u.realisedRevenue) + '</td><td class="r num">' + money(u.variableCost) + '</td>' +
        '<td class="r num ' + cls(u.contributionAfterMarketing) + '">' + money(u.contributionAfterMarketing) + '</td>' +
        '<td class="r num">' + pc(u.contributionAfterMarketingPct) + '</td></tr>';
    }).join('');

    var sum = chans.reduce(function (a, k) { return a + Number(sc.channel[k] || 0); }, 0);
    html += panel('Channel economics at ' + money(aovNow().aov), '<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="r">Mix</th><th class="r">Realised ₹</th><th class="r">Variable ₹</th><th class="r">After mktg ₹</th><th class="r">Margin</th></tr></thead><tbody>' + mixRows +
      '</tbody><tfoot><tr><td>Blended</td><td class="r num ' + (sum === 100 ? '' : 'warnc') + '">' + num(sum) + '%</td><td class="r num">' + money(blend().revenuePerOrder) + '</td><td class="r num">' + money(blend().variablePerOrder) + '</td><td class="r num ' + cls(blend().contributionAfterMarketingPerOrder) + '">' + money(blend().contributionAfterMarketingPerOrder) + '</td><td class="r num">' + pc(blend().afterMarketingMarginPct) + '</td></tr></tfoot></table></div>' +
      (sum === 100 ? '' : '<p class="note warn">Channel mix adds to ' + num(sum) + '%, not 100%. The blend is still computed on the shares given, but fix the mix before quoting a blended figure.</p>'), '', 'tight');

    var rows = proj().rows;
    html += '<div style="margin-top:14px">' + panel('Volume by channel', '<div class="tbl-wrap"><table><thead><tr><th>Month</th>' + chans.map(function (k) { return '<th class="r">' + esc(E.channels()[k].label) + '</th>'; }).join('') + '<th class="r">Orders</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>M' + r.month + '</td>' + chans.map(function (k) { return '<td class="r num">' + num(r.orders * sc.channel[k] / 100) + '</td>'; }).join('') + '<td class="r num"><b>' + num(r.orders) + '</b></td></tr>';
      }).join('') + '</tbody></table></div>', '', 'tight') + '</div>';

    html += '<div style="margin-top:14px">' + panel('Channel roles', '<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>Role</th></tr></thead><tbody>' +
      D.channelsData.map(function (c) { return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.role) + ' ' + badge(c.kind) + '</td></tr>'; }).join('') + '</tbody></table></div>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 13. REVENUE & COLLECTIONS ============ */
  tab('revenue', 'Revenue & collections', function () {
    var p = proj(), inp = state.inputs;
    var gstTotal = p.totals.grossSales - p.totals.netRevenue;
    var receivables = p.rows[11].receivables;
    var html = '<h1>Revenue and collections</h1><p class="lede">Gross sales, GST that belongs to the government, and the cash that arrives later than the order.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Gross sales, 12m', compact(p.totals.grossSales), 'Incl. GST', 'derived') +
      kpi('Net revenue, 12m', compact(p.totals.netRevenue), 'Ex-GST', 'derived') +
      kpi('GST collected', compact(gstTotal), 'A liability, not income', 'derived') +
      kpi('Receivables at M12', compact(receivables), 'Marketplace payouts and cash the courier still holds', 'derived') +
      '</div>';
    html += panel('Monthly revenue', '<div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="r">Orders</th><th class="r">AOV</th><th class="r">Gross ₹</th><th class="r">GST ₹</th><th class="r">Net ₹</th><th class="r">Cumulative net ₹</th></tr></thead><tbody>' +
      (function () { var cum = 0; return p.rows.map(function (r) { cum += r.netRevenue; return '<tr><td>M' + r.month + '</td><td class="r num">' + num(r.orders) + '</td><td class="r num">' + money(r.aov) + '</td><td class="r num">' + money(r.grossSales) + '</td><td class="r num dim">' + money(r.gst) + '</td><td class="r num">' + money(r.netRevenue) + '</td><td class="r num">' + money(cum) + '</td></tr>'; }).join(''); })() +
      '</tbody><tfoot><tr><td>Total</td><td class="r num">' + num(p.totals.orders) + '</td><td></td><td class="r num">' + money(p.totals.grossSales) + '</td><td class="r num">' + money(gstTotal) + '</td><td class="r num">' + money(p.totals.netRevenue) + '</td><td></td></tr></tfoot></table></div>', '', 'tight');
    html += '<div class="grid g2" style="margin-top:14px">' +
      panel('Collection terms', '<div class="row"><span class="lbl">Marketplace payout lag<small>Days after dispatch</small></span>' + inputNum('inputs.workingCapital.marketplacePayoutDays', inp.workingCapital.marketplacePayoutDays, { min: 0, max: 45, step: 1 }) + '</div>' +
        '<div class="row"><span class="lbl">Courier pays cash orders after<small>Days, an assumption until a contract exists</small></span>' + inputNum('inputs.workingCapital.codRemitDays', inp.workingCapital.codRemitDays, { min: 0, max: 45, step: 1 }) + '</div>' +
        '<div class="row"><span class="lbl">GST remittance lag<small>Months between collection and payment</small></span>' + inputNum('inputs.workingCapital.gstRemitLagMonths', inp.workingCapital.gstRemitLagMonths, { min: 0, max: 3, step: 1 }) + '</div>', '', 'tight') +
      panel('Reality check', '<p class="small muted">No payment gateway account is connected, so nothing here has been collected. Prepaid orders settle in days; marketplace settlements and COD remittances take longer, which is why receivables sit in working capital rather than being assumed away.</p>', '', 'tight') +
      '</div>';
    return html;
  });

  /* ============ 14. RETURNS, REFUNDS & RTO ============ */
  tab('returns', 'Returns & RTO', function () {
    var sc = scen(), inp = state.inputs, p = proj();
    var u = unitNow();
    var rtoCost = u.lines.filter(function (l) { return l.key === 'rto'; })[0].value;
    var retCost = u.lines.filter(function (l) { return l.key === 'returns'; })[0].value;
    var monthly = (rtoCost + retCost) * p.rows[11].orders;
    var html = '<h1>Returns, refunds and COD RTO</h1><p class="lede">A fit product that arrives wrong is a return twice: the parcel comes back and the customer does not. These are the lines that decide whether COD is affordable.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Return rate', pc(sc.returnPct), 'Scenario input', 'assumption') +
      kpi('Failed deliveries', pc(rtoNow()), 'From the cash share and both rates', 'derived') +
      kpi('Return + RTO cost / order', money(rtoCost + retCost), 'Blended across orders', 'derived') +
      kpi('Monthly cost at M12', compact(monthly), num(p.rows[11].orders) + ' orders', 'derived', 'warnc') +
      '</div>';
    html += '<div class="split">' +
      panel('Policy', '<ul class="clean">' +
        ['Free replacement when the printed part does not fit the measurements supplied, verified against the order record', 'Returns accepted within 7 days for unused items in original packaging', 'Refunds to the original payment method within 5 working days of inspection', 'COD orders refunded by bank transfer only, with the customer\'s account details collected once', 'No restocking fee on a fit failure caused by us; a restocking fee may apply to change-of-mind returns'].map(function (x) { return '<li>' + esc(x) + ' ' + badge('proposed') + '</li>'; }).join('') + '</ul>', '', 'tight') +
      panel('Drivers', '<div class="row"><span class="lbl">Return rate<small>Change of mind plus damage</small></span>' + inputNum('scenarios.' + state.scenario + '.returnPct', sc.returnPct, { min: 0, max: 30, step: 0.5 }) + '</div>' +
        rtoRows() +
        '<div class="row"><span class="lbl">COD share<small>Of all orders</small></span>' + inputNum('scenarios.' + state.scenario + '.codSharePct', sc.codSharePct, { min: 0, max: 100, step: 5 }) + '</div>' +
        '<div class="row"><span class="lbl">Reverse shipping<small>Per returned parcel</small></span>' + inputNum('inputs.returns.reverseShipping', inp.returns.reverseShipping, { min: 0, step: 5 }) + '</div>', '', 'tight') +
      '</div>';
    var grid = E.sensitivity(state.inputs, sc, 'codSharePct', [0, 20, 40, 60, 80], 'rtoCodPct', [10, 15, 24, 37]);
    html += '<div style="margin-top:14px">' + panel('Contribution per order: how many pay cash × how many of those come back', '<div class="tbl-wrap"><table><thead><tr><th>Cash orders returned ↓ / cash share →</th>' + [0, 20, 40, 60, 80].map(function (x) { return '<th class="r">' + x + '%</th>'; }).join('') + '</tr></thead><tbody>' +
      grid.map(function (row) { return '<tr><td class="num">' + row[0].y + '%</td>' + row.map(function (c) { return '<td class="r num ' + cls(c.value) + '">' + money(c.value) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 15. CONTRIBUTION & PROFITABILITY ============ */
  tab('contribution', 'Contribution & profitability', function () {
    var p = proj(), t = p.totals, u = unitNow();
    var gross = t.grossSales, net = t.netRevenue, gst = gross - net;
    var ebitdaMargin = net ? (t.ebitda / net) * 100 : 0;
    var html = '<h1>Contribution and profitability</h1><p class="lede">The full waterfall for twelve months at the current scenario, with the margin each step leaves behind.</p>';
    var steps = [
      ['Gross sales (incl. GST)', gross, 'orders × AOV', 'derived'],
      ['GST', -gst, 'collected, not earned', 'derived'],
      ['Net revenue', net, 'ex-GST sales', 'derived'],
      ['Variable costs', -t.variableCost, 'manufacturing, fulfilment, channel, returns', 'derived'],
      ['Contribution', t.contribution, pc((t.contribution / net) * 100) + ' of net', 'derived'],
      ['Marketing', -t.marketing, 'acquisition at plan CAC', 'derived'],
      ['Contribution after marketing', t.contributionAfterMarketing, pc((t.contributionAfterMarketing / net) * 100) + ' of net', 'derived'],
      ['Fixed operating costs', -t.fixed, money(fixedMonthly()) + ' / month', 'assumption'],
      ['Machine wear added back', t.depreciation, 'Not cash: printers are bought in the cash plan', 'derived'],
      ['EBITDA', t.ebitda, pc(ebitdaMargin) + ' of net', 'derived']
    ];
    html += panel('Twelve-month waterfall, ' + scen().label.toLowerCase() + ' case', '<div class="tbl-wrap"><table><thead><tr><th>Line</th><th class="r">₹</th><th class="r">% of net revenue</th><th>Basis</th></tr></thead><tbody>' +
      steps.map(function (s, i) {
        var strong = s[0] === 'Contribution' || s[0] === 'EBITDA' || s[0] === 'Net revenue';
        return '<tr class="' + (strong ? 'derived' : '') + '"><td>' + (strong ? '<b>' + s[0] + '</b>' : s[0]) + '</td><td class="r num ' + cls(s[1]) + '">' + money(s[1]) + '</td><td class="r num dim">' + pc(net ? (s[1] / net) * 100 : 0) + '</td><td class="small muted">' + esc(s[2]) + ' ' + (s[3] === 'assumption' ? badge('assumption') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>', '', '');

    html += '<div class="grid g3" style="margin-top:14px">' +
      kpi('Contribution margin', pc(p.blend.marginPct), 'Before acquisition', 'derived') +
      kpi('After marketing', pc(p.blend.afterMarketingMarginPct), 'The number that has to beat fixed costs', 'derived') +
      kpi('Fixed cost cover', p.breakEvenOrdersPerMonth ? num(p.breakEvenOrdersPerMonth) + ' orders' : 'not reachable', 'At ' + money(p.blend.contributionAfterMarketingPerOrder) + ' per order', 'derived', p.breakEvenOrdersPerMonth ? '' : 'neg') +
      '</div>';

    html += '<div style="margin-top:14px">' + panel('Fixed cost structure', '<div class="grid g4">' +
      ['salaries', 'tech', 'office', 'other'].map(function (k) {
        return '<div class="row"><span class="lbl">' + k.charAt(0).toUpperCase() + k.slice(1) + '<small>per month</small></span>' + inputNum('inputs.fixed.' + k, state.inputs.fixed[k], { min: 0, step: 1000 }) + '</div>';
      }).join('') + '</div><p class="sticky-note">Owner compensation is not included in salaries. Add it if it should be covered by the business rather than the founder.</p>', '', 'tight') + '</div>';
    return html;
  });
