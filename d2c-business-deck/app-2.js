/* ============ 2. PRODUCT PORTFOLIO & SKU MANAGEMENT ============ */
  tab('portfolio', 'Product portfolio & SKUs', function () {
    var items = D.catalogue.filter(function (i) {
      if (state.filters.collection !== 'All' && i.collection !== state.filters.collection) return false;
      if (state.filters.status !== 'All' && i.status !== state.filters.status) return false;
      if (state.filters.q && (i.name + ' ' + i.sku + ' ' + i.problem).toLowerCase().indexOf(state.filters.q.toLowerCase()) < 0) return false;
      return true;
    });
    var costed = D.catalogue.filter(function (i) { return isCosted(i); }).length;
    var pilot = D.catalogue.filter(function (i) { return i.status === 'Pilot'; }).length;
    var prices = D.catalogue.map(function (i) { return skuPrice(i); });

    var html = '<h1>Product portfolio</h1><p class="lede">' + D.catalogue.length + ' designs across ' + D.collections.length + ' collections, ' + pilot + ' of them pilot candidates. A printed design is costed from its mass, so it stays uncosted until one is entered. The others are costed from their method.</p>';

    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Concepts', num(D.catalogue.length), D.collections.length + ' collections') +
      kpi('Pilot candidates', num(pilot), 'Validate before scaling', 'hypothesis') +
      kpi('Costed SKUs', num(costed) + ' / ' + D.catalogue.length, 'Mass target or method cost', 'assumption') +
      kpi('Price range', money(Math.min.apply(null, prices)) + '–' + money(Math.max.apply(null, prices)), 'Average ' + money(prices.reduce(function (a, b) { return a + b; }, 0) / prices.length)) +
      '</div>';

    html += '<div class="chips">' +
      ['All'].concat(D.collections).map(function (c) { return '<button class="chip" data-filter="collection" data-value="' + esc(c) + '" aria-pressed="' + (state.filters.collection === c) + '">' + esc(c) + '</button>'; }).join('') +
      '</div><div class="chips">' +
      ['All', 'Pilot', 'Future'].map(function (c) { return '<button class="chip" data-filter="status" data-value="' + esc(c) + '" aria-pressed="' + (state.filters.status === c) + '">' + esc(c) + '</button>'; }).join('') +
      '<input type="text" data-filter="q" value="' + esc(state.filters.q) + '" placeholder="Search name, SKU or problem" aria-label="Search SKUs">' +
      '</div>';

    var rows = items.map(function (i) {
      var g = skuGrams(i);
      var how = methodOf(i);
      var u = how.key !== 'fdm' ? methodCost(i, how) : g ? E.sku(state.inputs, { price: skuPrice(i), grams: g }, { returnPct: scen().returnPct, rtoPct: rtoNow(), codSharePct: scen().codSharePct, cac: scen().cac }) : null;
      return '<tr>' +
        '<td class="num" style="white-space:nowrap">' + esc(i.sku) + '</td>' +
        '<td><b>' + esc(i.name) + '</b><span class="sub">' + esc(i.problem) + '</span></td>' +
        '<td>' + esc(i.collection) + '<span class="sub">' + esc(how.name) + '</span></td>' +
        '<td class="r">' + inputNum('skuPrices.' + i.sku, skuPrice(i), { label: i.name + ' price', min: 0, step: 50 }) + '</td>' +
        '<td class="r">' + (how.key === 'fdm' ? inputNum('skuGrams.' + i.sku, g == null ? '' : g, { label: i.name + ' mass in grams', min: 0, step: 5 }) : '<span class="dim small">by method</span>') + '</td>' +
        '<td>' + (i.status === 'Pilot' ? badge('planned') + ' Pilot' : 'Future') + '</td>' +
        (u
          ? '<td class="r num ' + cls(u.contributionAfterMarketing) + '">' + money(u.contributionAfterMarketing) + '<span class="sub">' + pc(u.contributionAfterMarketingPct) + ' of net</span></td>'
          : '<td class="r dim">not costed<span class="sub">enter a mass</span></td>') +
        '</tr>';
    }).join('');

    html += panel('SKU register', '<div class="tbl-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Collection</th><th class="r">Price ₹</th><th class="r">Mass g</th><th>Status</th><th class="r">Contribution after mktg</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="sticky-note">Price and mass are editable: change either and the contribution beside it recalculates from the same engine as every other tab. Masses you enter are yours, not the model\'s.</p>',
      items.length + ' of ' + D.catalogue.length + ' shown');

    var byCollection = D.collections.map(function (c) {
      var list = D.catalogue.filter(function (i) { return i.collection === c; });
      var priced = list.map(function (i) { return skuPrice(i); });
      return '<tr><td>' + esc(c) + '</td><td class="r num">' + list.length + '</td><td class="r num">' + list.filter(function (i) { return i.status === 'Pilot'; }).length + '</td><td class="r num">' + money(Math.min.apply(null, priced)) + '–' + money(Math.max.apply(null, priced)) + '</td><td class="r num">' + list.filter(function (i) { return isCosted(i); }).length + '/' + list.length + '</td></tr>';
    }).join('');
    html += '<div style="margin-top:14px">' + panel('Collection coverage', '<div class="tbl-wrap"><table><thead><tr><th>Collection</th><th class="r">SKUs</th><th class="r">Pilot</th><th class="r">Price band</th><th class="r">Costed</th></tr></thead><tbody>' + byCollection + '</tbody></table></div>', '', 'tight') + '</div>';
    return html;
  });

  function methodOf(i) { var k = i.method || 'fdm'; return D.methods.filter(function (m) { return m.key === k; })[0]; }
  function isCosted(i) { return !!skuGrams(i) || methodOf(i).key !== 'fdm'; }
  function methodCost(i, m) {
    var u = E.methodUnit(state.inputs, m, scen(), { price: skuPrice(i) }).unit;
    return u;
  }

  /* ============ 3. CUSTOMER SEGMENTS & DEMAND ============ */
  tab('demand', 'Customer segments & demand', function () {
    var impliedOrders = state.demand.sessions * state.demand.conversionPct / 100;
    var html = '<h1>Segments and demand</h1><p class="lede">Who buys, why now, and what traffic and conversion would have to be true for the order plan to happen. The segments are hypotheses from the concept work, not interview findings.</p>';

    html += panel('Segments', '<div class="tbl-wrap"><table><thead><tr><th>Segment</th><th>Role</th><th>Job to be done</th><th>Trigger</th><th>Evidence</th></tr></thead><tbody>' +
      D.segments.map(function (s) {
        return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.role) + '</td><td>' + esc(s.job) + '</td><td>' + esc(s.trigger) + '</td><td>' + badge(s.kind) + '</td></tr>';
      }).join('') + '</tbody></table></div>', '');

    var funnel = '<div class="grid g4">' +
      kpi('Sessions / month', inputNum('demand.sessions', state.demand.sessions, { label: 'sessions per month', min: 0, step: 500 }), 'Assumption', 'assumption') +
      kpi('Conversion', inputNum('demand.conversionPct', state.demand.conversionPct, { label: 'conversion percent', min: 0, max: 20, step: 0.1 }) + '%', 'Assumption', 'assumption') +
      kpi('Implied orders / month', num(impliedOrders), 'Sessions × conversion', 'derived') +
      kpi('Gap to break-even', proj().breakEvenOrdersPerMonth ? (impliedOrders >= proj().breakEvenOrdersPerMonth ? 'covered' : num(proj().breakEvenOrdersPerMonth - impliedOrders) + ' short') : 'n/a', proj().breakEvenOrdersPerMonth ? 'Break-even is ' + num(proj().breakEvenOrdersPerMonth) + ' orders' : 'No break-even at this CAC', 'derived', impliedOrders >= (proj().breakEvenOrdersPerMonth || Infinity) ? 'pos' : 'warnc') +
      '</div>';
    html += '<div style="margin-top:14px">' + panel('Demand arithmetic', funnel + '<p class="sticky-note">1.8% is a typical small-store conversion, not a measurement of this brand. Until a real campaign runs, treat it as a placeholder to be replaced.</p>', '', 'tight') + '</div>';

    var plan = proj();
    html += '<div style="margin-top:14px">' + panel('Order plan vs traffic plan', '<div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="r">Plan orders</th><th class="r">Orders implied by traffic</th><th class="r">Difference</th></tr></thead><tbody>' +
      plan.rows.map(function (r) {
        var implied = impliedOrders * Math.pow(1 + scen().growthPct / 100, r.month - 1);
        return '<tr><td>M' + r.month + '</td><td class="r num">' + num(r.orders) + '</td><td class="r num">' + num(implied) + '</td><td class="r num ' + cls(r.orders - implied) + '">' + num(r.orders - implied) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="sticky-note">If the traffic plan cannot produce the order plan, the scenario is a wish. Keep these two honest with each other.</p>', '', 'tight') + '</div>';

    html += '<div style="margin-top:14px">' + panel('What must be measured before this tab is trustworthy', '<ul class="clean">' +
      ['30 household interviews: what they store, what they spent instead, what measurement they can take', 'Landing-page conversion on the measuring flow, not on a generic product page', 'Willingness to pay at ₹999 against the fixed-size retail alternative', 'Repeat purchase intent after a first fit succeeds'].map(function (x) { return '<li>' + esc(x) + ' ' + badge('missing') + '</li>'; }).join('') + '</ul>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 4. MARKET SIZING & COMPETITION ============ */
  tab('market', 'Market sizing & competition', function () {
    var m = D.market;
    var households = state.marketHouseholds != null ? state.marketHouseholds : m.households;
    var rate = state.marketRate != null ? state.marketRate : m.purchaseRatePct;
    var aov = state.marketAov != null ? state.marketAov : m.aov;
    var annual = households * rate / 100 * aov;
    var html = '<h1>Market and competition</h1><p class="lede">A bottom-up arithmetic scenario instead of a borrowed TAM slide, and the alternatives a customer already has. No market figure here has been measured.</p>';

    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Reachable households', inputNum('marketHouseholds', households, { label: 'reachable households', min: 0, step: 10000 }), 'Illustrative reach, not measured', 'assumption') +
      kpi('Annual purchase rate', inputNum('marketRate', rate, { label: 'annual purchase rate percent', min: 0, max: 100, step: 0.5 }) + '%', 'Assumption', 'assumption') +
      kpi('Average order value', inputNum('marketAov', aov, { label: 'average order value', min: 0, step: 100 }), 'Assumption', 'assumption') +
      kpi('Annual gross sales scenario', compact(annual), num(households) + ' × ' + one(rate) + '% × ' + money(aov), 'derived') +
      '</div>';

    html += panel('How to read this', '<p class="small muted">' + esc(m.note) + '</p><p class="small muted">Replace household reach with channel data (how many homes a partner installer touches a month, how many searches exist for the problem) before using this for any decision. The arithmetic is right; the inputs are guesses.</p>', '', 'tight');

    html += '<div style="margin-top:14px">' + panel('Competitive alternatives', '<div class="tbl-wrap"><table><thead><tr><th>Alternative</th><th>What they offer today</th><th>What NOOKMORPH would have to do better</th><th>Evidence</th></tr></thead><tbody>' +
      D.competitors.map(function (c) { return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.offer) + '</td><td>' + esc(c.edge) + '</td><td>' + badge(c.kind) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="sticky-note">Competitor feature gaps are not asserted here: each row is a hypothesis to test by ordering from them.</p>', '', 'tight') + '</div>';

    html += '<div style="margin-top:14px">' + panel('Sources carried from the concept work', '<ul class="clean">' + D.sources.map(function (s) { return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>'; }).join('') + '</ul>', '', 'tight') + '</div>';
    return html;
  });

  /* ============ 5. MANUFACTURING & SOURCING ============ */
  tab('manufacturing', 'Manufacturing & sourcing', function () {
    var inp = state.inputs, m = proj().rows[11];
    var html = '<h1>3D printing, costed line by line</h1><p class="lede">The printed range, with every cost line explicit. Other methods are on the Production methods tab. The moat claimed is the catalogue of verified fits, not ownership of a printer.</p>';

    var u = unitNow();
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Manufacturing / order', money(u.manufacturing), 'Filament, power, machine, labour, CAD, QA', 'derived') +
      kpi('Filament / order', money(getPath(u, 'lines').filter(function (l) { return l.key === 'material'; })[0].value), inp.material.weightG + ' g + ' + inp.material.wastePct + '% waste at ₹' + inp.material.filamentPerKg + '/kg', 'assumption') +
      kpi('Print time', one(inp.machine.printHours) + ' h', 'Per unit, an estimate until sliced', 'estimate') +
      kpi('Units / printer / month', num(unitsPerPrinter()), 'At ' + pc(inp.capacity.uptimePct) + ' uptime, ' + pc(inp.capacity.yieldPct) + ' yield', 'derived') +
      '</div>';

    html += '<div class="split">' +
      panel('Production steps', '<ol class="clean">' + D.manufacturing.process.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><p class="sticky-note">Month 12: demand of ' + num(m.demandOrders) + ' orders against capacity for ' + num(m.capacityOrders) + ' on ' + m.printersAtStart + ' printer(s), so ' + num(m.orders) + ' ship and ' + num(m.unshippedOrders) + ' wait. Utilisation ' + pc(m.capacityUtilPct) + '. Printers end the year at ' + m.printersEnd + '.</p>') +
      panel('Quality checks', '<ul class="clean">' + D.manufacturing.quality.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>', '', 'tight') +
      '</div>';

    html += '<div style="margin-top:14px">' + panel('Cost inputs', '<div class="tbl-wrap"><table><thead><tr><th>Input</th><th class="r">Value</th><th>Formula</th></tr></thead><tbody>' +
      '<tr><td>Mass per unit</td><td class="r">' + inputNum('inputs.material.weightG', inp.material.weightG, { min: 0, step: 5 }) + ' g</td><td class="dim small">from the hero SKU</td></tr>' +
      '<tr><td>Waste / failure allowance</td><td class="r">' + inputNum('inputs.material.wastePct', inp.material.wastePct, { min: 0, max: 100, step: 1 }) + ' %</td><td class="dim small">failed prints, purge, test pieces</td></tr>' +
      '<tr><td>Filament rate</td><td class="r">' + inputNum('inputs.material.filamentPerKg', inp.material.filamentPerKg, { min: 0, step: 50 }) + ' ₹/kg</td><td class="dim small">commodity PLA/PETG</td></tr>' +
      '<tr><td>Print time</td><td class="r">' + inputNum('inputs.machine.printHours', inp.machine.printHours, { min: 0.1, step: 0.25 }) + ' h</td><td class="dim small">measure with a slicer</td></tr>' +
      '<tr><td>Power draw</td><td class="r">' + inputNum('inputs.machine.powerW', inp.machine.powerW, { min: 0, step: 10 }) + ' W</td><td class="dim small">average, not peak</td></tr>' +
      '<tr><td>Tariff</td><td class="r">' + inputNum('inputs.machine.tariff', inp.machine.tariff, { min: 0, step: 0.5 }) + ' ₹/kWh</td><td class="dim small">commercial slab</td></tr>' +
      '<tr><td>Printer capex</td><td class="r">' + inputNum('inputs.machine.capex', inp.machine.capex, { min: 0, step: 1000 }) + '</td><td class="dim small">depreciated over useful hours</td></tr>' +
      '<tr><td>Useful life</td><td class="r">' + inputNum('inputs.machine.lifeHours', inp.machine.lifeHours, { min: 100, step: 500 }) + ' h</td><td class="dim small">before replacement</td></tr>' +
      '<tr><td>Maintenance</td><td class="r">' + inputNum('inputs.machine.maintPerHour', inp.machine.maintPerHour, { min: 0, step: 0.5 }) + ' ₹/h</td><td class="dim small">nozzles, beds, spares</td></tr>' +
      '<tr><td>Production labour</td><td class="r">' + inputNum('inputs.labour.minutes', inp.labour.minutes, { min: 0, step: 1 }) + ' min @ ' + inputNum('inputs.labour.ratePerHour', inp.labour.ratePerHour, { min: 0, step: 10 }) + '</td><td class="dim small">handling, removal, finishing</td></tr>' +
      '</tbody></table></div>', 'Change a value and the per-order cost above follows', 'tight') + '</div>';

    html += '<div class="split" style="margin-top:14px">' +
      panel('Materials', '<div class="tbl-wrap"><table><thead><tr><th>Material</th><th>Use</th><th>Limit</th></tr></thead><tbody>' +
        D.manufacturing.materials.map(function (x) { return '<tr><td><b>' + esc(x.name) + '</b></td><td>' + esc(x.use) + '</td><td class="small muted">' + esc(x.limit) + '</td></tr>'; }).join('') + '</tbody></table></div>') +
      panel('Sourcing status', '<div class="tbl-wrap"><table><thead><tr><th>Item</th><th>Status</th></tr></thead><tbody>' +
        D.manufacturing.sourcing.map(function (x) { return '<tr><td>' + esc(x.item) + '</td><td>' + esc(x.status) + ' ' + badge(x.kind) + '</td></tr>'; }).join('') + '</tbody></table></div>') +
      '</div>';

    html += '<div style="margin-top:14px">' + panel('Open gaps before a real unit cost exists', '<ul class="clean">' + D.manufacturing.missing.map(function (x) { return '<li>' + esc(x) + ' ' + badge('missing') + '</li>'; }).join('') + '</ul>', '', 'tight') + '</div>';
    return html;
  });

  function unitsPerPrinter() {
    var inp = state.inputs;
    var usable = inp.capacity.scheduledHoursPerDay * (inp.capacity.uptimePct / 100);
    var perDay = (usable / Math.max(0.01, inp.machine.printHours)) * (inp.capacity.yieldPct / 100);
    return perDay * inp.capacity.daysPerMonth;
  }

  /* ============ 6. INVENTORY & PROCUREMENT ============ */
  tab('inventory', 'Inventory & procurement', function () {
    var inp = state.inputs, rows = proj().rows;
    var kgPerUnit = (inp.material.weightG / 1000) * (1 + inp.material.wastePct / 100);
    var html = '<h1>Inventory and procurement</h1><p class="lede">Stock filament, not finished SKUs. Every possible size cannot be held, so the inventory question is how much raw material covers the order plan without tying up cash.</p>';

    var m12 = rows[11];
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Filament / unit', (kgPerUnit * 1000).toFixed(0) + ' g', 'Mass + waste allowance', 'derived') +
      kpi('Month 12 use', one(m12.materialKg) + ' kg', 'Filament the month consumes', 'derived') +
      kpi('Inventory value, M12', compact(m12.inventoryValue), 'Raw material at ₹' + inp.material.filamentPerKg + '/kg', 'derived') +
      kpi('Reorder at', one(reorderKg()) + ' kg', 'Daily use × (supplier lead time + safety days)', 'derived') +
      '</div>';

    html += panel('Procurement plan', '<div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="r">Units</th><th class="r">Used kg</th><th class="r">Stock held kg</th><th class="r">Stock value ₹</th><th class="r">Change in stock ₹</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>M' + r.month + '</td><td class="r num">' + num(r.units) + '</td><td class="r num">' + one(r.materialKg) + '</td><td class="r num">' + one(r.inventoryKg) + '</td><td class="r num">' + money(r.inventoryValue) + '</td><td class="r num ' + cls(-r.inventoryDelta) + '">' + money(-r.inventoryDelta) + '</td></tr>';
      }).join('') + '</tbody></table></div>', '', 'tight');

    html += '<div class="grid g2" style="margin-top:14px">' +
      panel('Stock policy', '<div class="row"><span class="lbl">Cover days<small>How many days of demand to hold</small></span>' + inputNum('inputs.workingCapital.inventoryDays', inp.workingCapital.inventoryDays, { min: 0, max: 120, step: 5 }) + '</div>' +
        '<div class="row"><span class="lbl">Safety stock<small>Days of demand on top of cover</small></span>' + inputNum('inputs.workingCapital.safetyDays', inp.workingCapital.safetyDays, { min: 0, max: 60, step: 1 }) + '</div>' +
        '<div class="row"><span class="lbl">Supplier lead time<small>Days from order to shelf, not yet measured</small></span>' + inputNum('inputs.workingCapital.leadDays', inp.workingCapital.leadDays, { min: 0, max: 60, step: 1 }) + '</div>' +
        '<div class="row"><span class="lbl">Opening cash<small>What is in the bank on day one</small></span>' + inputNum('inputs.workingCapital.openingCash', inp.workingCapital.openingCash, { min: 0, step: 10000 }) + '</div>', '', 'tight') +
      panel('What is not decided', '<ul class="clean">' +
        ['No filament supplier chosen or quoted', 'No storage location: home, small unit or 3PL', 'No minimum order quantity agreed', 'No lead time measured from any supplier'].map(function (x) { return '<li>' + esc(x) + ' ' + badge('missing') + '</li>'; }).join('') + '</ul>', '', 'tight') +
      '</div>';
    return html;
  });

  function reorderKg() {
    var inp = state.inputs;
    return proj().rows[11].materialKg / inp.capacity.daysPerMonth * (inp.workingCapital.leadDays + inp.workingCapital.safetyDays);
  }

  /* ============ 7. WAREHOUSING & FULFILMENT ============ */
  tab('warehouse', 'Warehousing & fulfilment', function () {
    var u = unitNow(), inp = state.inputs;
    var lines = u.lines.filter(function (l) { return l.group === 'fulfilment'; });
    var html = '<h1>Warehousing and fulfilment</h1><p class="lede">Pick, pack and dispatch, priced per order. At launch this is a table in a room, not a warehouse, and the cost model should say so.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Fulfilment / order', money(u.fulfilment), 'Packaging, pick-pack, freight', 'derived') +
      kpi('Orders / day, M12', one(proj().rows[11].orders / inp.capacity.daysPerMonth), 'Peak packing load', 'derived') +
      kpi('Pack minutes / order', '—', 'Not measured yet', 'missing') +
      kpi('Storage cost', '₹0 modelled', 'Home or shared space assumed', 'assumption') +
      '</div>';
    html += panel('Per-order fulfilment cost', '<div class="tbl-wrap"><table><thead><tr><th>Line</th><th class="r">₹ / order</th><th>Basis</th></tr></thead><tbody>' +
      lines.map(function (l) { return '<tr><td>' + esc(l.label) + ' ' + badge(l.kind) + '</td><td class="r num">' + money2(l.value) + '</td><td class="small muted">' + esc(l.formula) + '</td></tr>'; }).join('') +
      '<tr><td>Storage and rent</td><td class="r num">' + money2(0) + '</td><td class="small muted">carried in fixed costs instead</td></tr>' +
      '</tbody><tfoot><tr><td>Total</td><td class="r num">' + money2(u.fulfilment) + '</td><td></td></tr></tfoot></table></div>', '', 'tight');
    html += '<div style="margin-top:14px">' + panel('Editable allowances', '<div class="grid g3">' +
      '<div class="row"><span class="lbl">Packaging<small>Carton, insert, label</small></span>' + inputNum('inputs.fulfilment.packaging', inp.fulfilment.packaging, { min: 0, step: 5 }) + '</div>' +
      '<div class="row"><span class="lbl">Pick and pack<small>Per shipment handling</small></span>' + inputNum('inputs.fulfilment.pickPack', inp.fulfilment.pickPack, { min: 0, step: 5 }) + '</div>' +
      '<div class="row"><span class="lbl">Forward shipping<small>Blended zone allowance</small></span>' + inputNum('inputs.fulfilment.forwardShipping', inp.fulfilment.forwardShipping, { min: 0, step: 5 }) + '</div>' +
      '</div>', '', 'tight') + '</div>';
    return html;
  });

  function rtoRows() {
    var p = 'scenarios.' + state.scenario + '.';
    return '<div class="row"><span class="lbl">Cash orders that come back<small>24.2% on Meesho, 37.5% across a D2C courier network</small></span>' + inputNum(p + 'rtoCodPct', scen().rtoCodPct, { min: 0, max: 90, step: 0.5, label: 'cash order return to origin rate' }) + '</div>' +
      '<div class="row"><span class="lbl">Prepaid orders that come back<small>3.6% on Meesho, 5.3% across the same network</small></span>' + inputNum(p + 'rtoPrepaidPct', scen().rtoPrepaidPct, { min: 0, max: 90, step: 0.5, label: 'prepaid return to origin rate' }) + '</div>';
  }

  /* ============ 8. LOGISTICS & SHIPPING ============ */
  tab('logistics', 'Logistics & shipping', function () {
    var inp = state.inputs, u = unitNow();
    var html = '<h1>Logistics and shipping</h1><p class="lede">Forward freight by zone, reverse logistics for returns, and the COD decision that changes both.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Forward freight / order', money(inp.fulfilment.forwardShipping), 'Blended across zones', 'assumption') +
      kpi('Reverse freight', money(inp.returns.reverseShipping), 'Per returned parcel', 'assumption') +
      kpi('Cash-on-delivery share', pc(scen().codSharePct), 'Of all orders, ' + scen().label.toLowerCase() + ' case', 'assumption') +
      kpi('RTO cost / order', money(u.lines.filter(function (l) { return l.key === 'rto'; })[0].value), pc(rtoNow()) + ' of dispatches come back', 'derived') +
      '</div>';
    html += '<div class="split">' +
      panel('Zone plan', '<div class="tbl-wrap"><table><thead><tr><th>Zone</th><th>Transit</th><th class="r">Cost ₹</th><th>Evidence</th></tr></thead><tbody>' +
        D.logistics.forward.map(function (z) { return '<tr><td>' + esc(z.zone) + '</td><td>' + esc(z.days) + ' days</td><td class="r num">' + money(z.cost) + '</td><td>' + badge(z.kind) + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="sticky-note">' + esc(D.logistics.couriers.note) + ' ' + badge('missing') + '</p>', '', 'tight') +
      panel('Policy', '<p class="small">' + esc(D.logistics.cod) + '</p><div class="row"><span class="lbl">COD share<small>Blended into per-order cost</small></span>' + inputNum('scenarios.' + state.scenario + '.codSharePct', scen().codSharePct, { min: 0, max: 100, step: 5, label: 'cash on delivery share' }) + '</div>' +
        '<div class="row"><span class="lbl">COD fee<small>Per COD order</small></span>' + inputNum('inputs.payments.codFee', inp.payments.codFee, { min: 0, step: 5 }) + '</div>' +
        rtoRows(), '', 'tight') +
      '</div>';
    return html;
  });
