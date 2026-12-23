/* ============ OPERATIONS ============
 * How the work is done: the live orders desk, every station an order passes
 * through, each low-cost way of making, the daily queue, checks, delivery
 * follow-up, rules and people. Content lives in operations.mjs. */
  function list(items, tag) { return '<' + (tag || 'ul') + ' class="clean">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + (tag || 'ul') + '>'; }
  function table(heads, rows) {
    return '<div class="tbl-wrap"><table><thead><tr>' + heads.map(function (h) { return '<th' + (h[0] === '>' ? ' class="r"' : '') + '>' + esc(h.replace(/^>/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function gap(inner) { return '<div style="margin-top:14px">' + inner + '</div>'; }

  tab('setup', 'Pick your setup', function () {
    var html = '<h1>Pick your setup</h1><p class="lede">Three sizes of workshop. Start at the smallest that can make what people have already paid for, and move up only when the trigger is met.</p>';
    html += '<div class="grid g3">' + D.setups.map(function (s) {
      return panel(esc(s.name), '<div class="kpi" style="margin-bottom:10px"><div class="k">Equipment ' + badge('assumption') + '</div><div class="v">' + esc(s.spend) + '</div></div>' +
        '<p><b>Buy:</b> ' + esc(s.kit) + '</p><p><b>Makes:</b> ' + esc(s.makes) + '</p><p><b>Handles:</b> ' + esc(s.handles) + '</p><p class="small muted"><b>Move up when:</b> ' + esc(s.move) + '</p>');
    }).join('') + '</div>';
    html += gap(panel('Where each method earns, at today\'s inputs', methodRows(), 'Select a method for its full card'));
    html += gap(panel('The first ten steps', list([
      'Talk to 30 homes and photograph what does not fit',
      'Sell five designs by message before buying a second machine',
      'Pay a local maker for the first units, so the first cost you learn is demand',
      'Buy the machine whose method won those orders',
      'Write the measuring guide from the mistakes people made',
      'Time every station for the first 30 orders',
      'Drop-test one parcel of each kind',
      'Open accounts with two couriers and compare real pincodes',
      'Register for tax before the first out-of-state sale',
      'Read the gates on the roadmap and decide: invest, change or stop'
    ], 'ol'), '', 'tight'));
    return html;
  });

  /* How many of an item one parcel must hold before the order pays its way. */
  function itemsToPay(m) {
    for (var n = 1; n <= 8; n++) {
      var many = Object.assign({}, m, { price: m.price * n, materialCost: m.materialCost * n, machineMin: m.machineMin * n, labourMin: m.labourMin * n });
      if (E.methodUnit(state.inputs, many, scen()).contributionAfterMarketing > 0) return n;
    }
    return 0;
  }
  function methodRows() {
    var rows = D.methods.map(function (m) {
      var u = E.methodUnit(state.inputs, m, scen()), c = E.methodCapacity(state.inputs, m);
      return { m: m, u: u, c: c };
    });
    return table(['Method', '>Machine ₹', '>Make cost', '>Sells at', '>Left after marketing', '>Items an order needs', '>Units / month', 'Runs out first'], rows.map(function (r) {
      return '<tr><td><button class="linklike" data-method="' + r.m.key + '" data-tab-go="methods"><b>' + esc(r.m.name) + '</b></button><span class="sub">' + esc(r.m.makes) + '</span></td>' +
        '<td class="r num">' + money(r.m.capex) + '<span class="sub">' + money(r.m.capexLow) + ' to ' + money(r.m.capexHigh) + '</span></td>' +
        '<td class="r num">' + money(r.u.manufacturing) + '</td><td class="r num">' + money(r.m.price) + '</td>' +
        '<td class="r num ' + cls(r.u.contributionAfterMarketing) + '">' + money(r.u.contributionAfterMarketing) + '</td>' +
        '<td class="r num">' + (itemsToPay(r.m) || 'Over 8') + '</td><td class="r num">' + num(r.c.unitsPerMonth) + '</td><td>' + (r.c.limit === 'machine' ? 'Machine hours' : 'Maker hours') + '</td></tr>';
    })) + '<p class="sticky-note">One machine and one maker each. Material cost, minutes, yield and selling price are planning assumptions until timed. "Left after marketing" uses this scenario\'s customer cost of ' + money(scen().cac) + ' and ' + pc(rtoNow()) + ' failed deliveries, on a single-item order. "Items an order needs" is how many of that item one parcel must hold before the order pays for itself: sell the cheaper methods in bundles or as add-ons, never as the reason for an ad.</p>';
  }

  tab('methods', 'Production methods', function () {
    var m = D.methods.filter(function (x) { return x.key === state.method; })[0] || D.methods[0];
    var i = D.methods.indexOf(m);
    var u = E.methodUnit(state.inputs, m, scen()), c = E.methodCapacity(state.inputs, m);
    var html = '<h1>Production methods</h1><p class="lede">Ten ways to make things to order without tooling or minimum runs. Pick one for its machine, cost, route, checks and safety rules.</p>';
    html += '<div class="chips">' + D.methods.map(function (x) { return '<button class="chip" data-method="' + x.key + '" aria-pressed="' + (x === m) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>';
    html += '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('Machine', money(m.capex), money(m.capexLow) + ' to ' + money(m.capexHigh), m.priceKind) +
      kpi('Cost to make one', money(u.manufacturing), 'Material ' + money(u.material) + ', labour ' + money(u.labour) + ', machine ' + money(u.machine + u.power), 'derived') +
      kpi('Left after marketing', money(u.contributionAfterMarketing), 'At ' + money(m.price) + ', one item an order', 'derived', cls(u.contributionAfterMarketing)) +
      kpi('One machine, one maker', num(c.unitsPerMonth) + ' / month', c.limit === 'machine' ? 'Machine hours run out first' : 'Maker hours run out first', 'derived') + '</div>';
    html += '<div class="split">' + panel(esc(m.name) + ': the route', list(m.steps, 'ol') + '<p class="sticky-note">Makes: ' + esc(m.makes) + '.</p>', esc(m.leadDays) + ' working day' + (m.leadDays > 1 ? 's' : '')) +
      panel('Before it leaves the bench', list(m.checks)) + '</div>';
    html += '<div class="grid g3" style="margin-top:14px">' + panel('Kit list', list(m.kit), '', 'tight') + panel('Safety', list(m.safety), '', 'tight') +
      panel('Fit', '<p><b>Best for:</b> ' + esc(m.best) + '</p><p><b>Avoid:</b> ' + esc(m.avoid) + '</p><p><b>Largest size:</b> ' + esc(m.maxSize) + '</p><p><b>Tolerance:</b> ' + esc(m.tolerance) + '</p><p><b>Space:</b> ' + esc(m.footprint) + '</p>', '', 'tight') + '</div>';
    html += gap(panel('Your numbers for this method', '<div class="grid g3">' + [['capex', 'Machine price ₹'], ['materialCost', 'Material a unit ₹'], ['machineMin', 'Machine minutes'], ['labourMin', 'Hands-on minutes'], ['yieldPct', 'Good units %'], ['price', 'Selling price ₹']].map(function (f) {
      return '<div class="row"><span class="lbl">' + f[1] + '</span>' + inputNum('m.' + i + '.' + f[0], m[f[0]], { min: 0, label: m.name + ' ' + f[1] }) + '</div>';
    }).join('') + '</div><p class="sticky-note">Saved in this browser with the rest of the model.</p>', '', 'tight'));
    var b = state.box, routes = E.sizeRouter(state.inputs, b);
    html += gap(panel('Which method for this drawer?', '<div class="grid g3">' + [['w', 'Inside width mm', 600], ['d', 'Inside depth mm', 600], ['h', 'Usable height mm', 200]].map(function (f) {
      return '<div class="row"><span class="lbl">' + f[1] + '</span>' + inputNum('box.' + f[0], b[f[0]], { min: 20, max: f[2], step: 10, label: f[1] }) + '</div>';
    }).join('') + '</div>' + table(['Method', '>Cost to make', 'Why'], routes.map(function (r, n) {
      return '<tr><td><b>' + esc(r.name) + '</b> ' + (n === 0 ? '<span class="badge b-actual">Cheapest</span>' : '') + '</td><td class="r num">' + money(r.cost) + '</td><td class="small muted">' + esc(r.note) + (r.grams ? ' About ' + num(r.grams) + ' g and ' + one(r.hours) + ' printer hours.' : '') + '</td></tr>';
    })) + '<p class="sticky-note">The ₹999 printed set was costed at 120 g, which is only a 200 × 200 × 45 mm drawer. The store therefore sells large drawers in sets, and offers the ply grid beside them.</p>'));
    html += gap(panel('All ten, side by side', methodRows()));
    return html;
  });

  tab('flow', 'Order to doorstep', function () {
    var total = D.flow.reduce(function (a, f) { return a + f.minutes; }, 0);
    var html = '<h1>Order to doorstep</h1><p class="lede">Every station an order passes through, who owns it, how long it may take, and the one thing that stops it. The same route works for every method; only the making step changes.</p>';
    html += '<div class="grid g3" style="margin-bottom:14px">' + kpi('Stations', num(D.flow.length), 'From payment to lesson learned') + kpi('Hands-on time', num(total) + ' min', 'Per order, 3D printed', 'assumption') + kpi('People cost in that', money(total / 60 * state.inputs.labour.ratePerHour), 'At ' + money(state.inputs.labour.ratePerHour) + ' an hour. The unit cost carries making, checks and packing; the order desk is in salaries', 'derived') + '</div>';
    var stages = []; D.flow.forEach(function (f) { if (stages.indexOf(f.stage) < 0) stages.push(f.stage); });
    html += '<div class="route">' + stages.map(function (s) {
      return '<section class="route-stage"><h3>' + esc(s) + '</h3>' + D.flow.filter(function (f) { return f.stage === s; }).map(function (f) {
        return '<article class="route-card"><header><b>' + esc(f.name) + '</b><span class="num">' + (f.minutes ? f.minutes + ' min' : '') + '</span></header><p>' + esc(f.does) + '</p><dl><dt>Owner</dt><dd>' + esc(f.owner) + '</dd><dt>By</dt><dd>' + esc(f.sla) + '</dd><dt>Produces</dt><dd>' + esc(f.out) + '</dd><dt>Stop if</dt><dd class="warnc">' + esc(f.stop) + '</dd></dl></article>';
      }).join('') + '</section>';
    }).join('') + '</div>';
    html += gap(panel('Procedures to print and pin up', '<div class="grid g3">' + D.sops.map(function (s) { return '<div><p style="margin:0"><b>' + esc(s.name) + '</b></p><p class="small muted">' + esc(s.when) + '</p>' + list(s.steps, 'ol') + '</div>'; }).join('') + '</div>'));
    return html;
  });

  tab('scheduler', 'Daily queue & capacity', function () {
    var s = E.schedule(state.inputs, D.methods, state.day);
    var html = '<h1>Daily queue and capacity</h1><p class="lede">Type a day\'s orders by method. The table answers three questions: how many machines, how many people, and what breaks first.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' + kpi('Orders a day', num(s.orders), num(s.orders * state.inputs.capacity.makerDaysPerMonth) + ' in a working month', 'assumption') +
      kpi('People needed', num(s.people), one(s.makingHours) + ' h making, ' + one(s.packHours) + ' h packing, ' + one(s.reviewHours) + ' h order checks', 'derived') +
      kpi('Machines to buy', compact(s.capex), 'At the prices on Production methods', 'derived') +
      kpi('Breaks first', s.bottleneck ? esc(s.bottleneck.name) : 'Nothing', s.bottleneck ? pc(s.bottleneck.load / s.bottleneck.machines * 100) + ' of its hours used' : 'No orders entered', 'derived', s.bottleneck && s.bottleneck.load / s.bottleneck.machines > 0.8 ? 'warnc' : '') + '</div>';
    html += panel('One day', table(['Method', '>Orders', '>Units started', '>Machine hours', '>Machines', '>Load', '>Maker hours'], s.rows.map(function (r) {
      var l = r.machines ? r.load / r.machines * 100 : 0;
      return '<tr><td><b>' + esc(r.name) + '</b></td><td class="r">' + inputNum('day.' + r.key, r.orders, { min: 0, max: 500, step: 1, label: r.name + ' orders a day' }) + '</td><td class="r num">' + one(r.units) + '</td><td class="r num">' + one(r.machineHours) + '</td><td class="r num">' + num(r.machines) + '</td><td class="r num ' + (l > 80 ? 'warnc' : '') + '">' + (r.machines ? pc(l) : '') + '</td><td class="r num">' + one(r.labourHours) + '</td></tr>';
    })) + '<p class="sticky-note">Units started is higher than orders because it includes expected rejects and fit remakes. Printers run ' + state.inputs.capacity.scheduledHoursPerDay + ' hours a day unattended; everything else only while a maker is there. Aim for 60 to 80% load, so one bad day does not break a promise.</p>');
    html += '<div class="grid g3" style="margin-top:14px">' + panel('Morning, 10:00', list(['Clear overnight prints and check them', 'Laser, press and sewing jobs in material batches', 'Approve measurements that came in overnight']), '', 'tight') + panel('Afternoon', list(['Finish, inspect, photograph', 'Pack by 16:00, hand over by 17:00', 'Chase failed deliveries the same day']), '', 'tight') + panel('Evening', list(['Load the longest prints', 'Watch every first layer finish', 'Pour castings so they cure overnight']), '', 'tight') + '</div>';
    return html;
  });

  tab('quality', 'Quality & remakes', function () {
    var html = '<h1>Quality and remakes</h1><p class="lede">A made-to-size part has one job: fit. Check against the approved drawing, not against memory, and treat every miss as a fault in the process.</p>';
    html += panel('Checks by method', table(['Method', 'Tolerance', 'Pass only if'], D.methods.map(function (m) { return '<tr><td><b>' + esc(m.name) + '</b></td><td>' + esc(m.tolerance) + '</td><td>' + list(m.checks) + '</td></tr>'; })) + '<p class="sticky-note">Tolerances are targets to test on your own machines ' + badge('target') + '</p>');
    html += gap(panel('Why parts miss, and what to change', table(['Cause', 'How it shows', 'Fix'], D.scrapCauses.map(function (c) { return '<tr><td><b>' + esc(c.cause) + '</b></td><td>' + esc(c.find) + '</td><td>' + esc(c.fix) + '</td></tr>'; }))));
    var u = unitNow(), rp = u.lines.filter(function (l) { return l.key === 'reprint'; })[0].value;
    html += '<div class="split" style="margin-top:14px">' + panel('What to measure every week', table(['Measure', 'Target', 'How'], D.opsKpis.map(function (k) { return '<tr><td><b>' + esc(k.name) + '</b></td><td>' + esc(k.target) + ' ' + badge('target') + '</td><td class="small muted">' + esc(k.how) + '</td></tr>'; }))) +
      panel('What the fit promise costs', '<div class="kpi"><div class="k">On every order ' + badge('derived') + '</div><div class="v">' + money(rp) + '</div></div><div class="row"><span class="lbl">Orders remade<small>% of delivered</small></span>' + inputNum('inputs.returns.reprintPct', state.inputs.returns.reprintPct, { min: 0, max: 60, step: 1 }) + '</div><div class="row"><span class="lbl">Value left in a returned part<small>% you can recover</small></span>' + inputNum('inputs.returns.salvagePct', state.inputs.returns.salvagePct, { min: 0, max: 100, step: 5 }) + '</div>', '', 'tight') + '</div>';
    return html;
  });

  tab('orderops', 'Failed deliveries', function () {
    var sc = scen(), now = rtoNow(), none = E.rtoPct(state.inputs, sc, 0);
    var a = unitNow().contributionAfterMarketing, b = unitNow({ codSharePct: 0, rtoPct: none }).contributionAfterMarketing;
    var html = '<h1>Failed deliveries</h1><p class="lede">The most expensive problem in selling made-to-size goods for cash. A part cut to one home cannot be sold to another, so every refusal loses the part, both freights and the ad that found the buyer.</p>';
    html += '<div class="grid g4" style="margin-bottom:14px">' + kpi('Come back undelivered', pc(now), 'At ' + pc(sc.codSharePct) + ' cash orders', 'derived', 'warnc') + kpi('If everyone prepaid', pc(none), 'Same buyers, no cash', 'derived') + kpi('Worth per delivered order', money(b - a), 'Moving every cash order to prepaid', 'derived', 'pos') + kpi('At month 12 volume', compact((b - a) * proj().rows[11].delivered), 'A month', 'derived', 'pos') + '</div>';
    html += '<div class="split">' + panel('When a delivery fails', table(['Courier says', 'First', 'Then', 'Last'], D.ndr.map(function (n) { return '<tr><td><b>' + esc(n.reason) + '</b></td><td>' + esc(n.first) + '</td><td>' + esc(n.second) + '</td><td>' + esc(n.then) + '</td></tr>'; })) + '<p class="sticky-note">Act the same day. Couriers return a parcel after a limited number of attempts; get that number in the contract ' + badge('missing') + '</p>') +
      panel('Your rates', rtoRows() + '<div class="row"><span class="lbl">Cash share<small>% of orders</small></span>' + inputNum('scenarios.' + state.scenario + '.codSharePct', sc.codSharePct, { min: 0, max: 100, step: 5 }) + '</div>', '', 'tight') + '</div>';
    html += gap(panel('Stop them before dispatch', table(['Do this', 'Why it works'], D.rtoLevers.map(function (l) { return '<tr><td><b>' + esc(l.lever) + '</b> ' + badge(l.kind) + '</td><td>' + esc(l.why) + '</td></tr>'; }))));
    html += gap(panel('Choosing a courier', list(['Compare on your own pincodes, not the brochure: success rate, days, damage', 'Billed weight is the larger of real weight and size: length × width × height in cm, divided by the courier\'s number, often 5,000', 'Keep a second courier live from day one', 'Photograph the packed parcel on the scale: it settles weight disputes', 'Know the days until cash is paid to you, and put it in the cash plan'])));
    return html;
  });

  tab('team', 'People & shifts', function () {
    var s = E.schedule(state.inputs, D.methods, state.day);
    var html = '<h1>People and shifts</h1><p class="lede">Who to add, in what order, and what tells you it is time. At ' + num(s.orders) + ' orders a day, the queue tab needs ' + num(s.people) + ' people.</p>';
    html += panel('Hiring order', table(['Role', '>From orders a day', 'Owns', 'Note'], D.roles.map(function (r) { return '<tr' + (s.orders >= r.from ? ' class="hl"' : '') + '><td><b>' + esc(r.role) + '</b></td><td class="r num">' + r.from + '</td><td>' + esc(r.owns) + '</td><td class="small muted">' + esc(r.first) + '</td></tr>'; })) + '<p class="sticky-note">Order counts are planning assumptions. Highlighted rows apply at today\'s queue.</p>');
    html += '<div class="split" style="margin-top:14px">' + panel('Working hours in the model', '<div class="grid g2">' + [['makerHoursPerDay', 'Shift length, hours'], ['makerDaysPerMonth', 'Working days a month'], ['scheduledHoursPerDay', 'Printer hours a day'], ['uptimePct', 'Machine uptime %']].map(function (f) { return '<div class="row"><span class="lbl">' + f[1] + '</span>' + inputNum('inputs.capacity.' + f[0], state.inputs.capacity[f[0]], { min: 1, step: 1, label: f[1] }) + '</div>'; }).join('') + '</div><p class="sticky-note">A person is counted as 80% hands-on. The rest is setting up, cleaning and breaks.</p>') +
      panel('Shop floor, in order', list(['Goods in and material shelf', 'Quiet corner for files and order checks', 'Machines, noisiest and dustiest furthest from sewing and packing', 'Finishing bench with extraction', 'Inspection bench with good light and one ruler everyone uses', 'Packing table beside the door', 'Red bin for failed parts, never mixed with good ones'], 'ol'), '', 'tight') + '</div>';
    return html;
  });

  tab('compliance', 'Rules & registrations', function () {
    var done = D.compliance.filter(function (c) { return state.checked['law:' + c.item]; }).length;
    var html = '<h1>Rules and registrations</h1><p class="lede">What has to be in place before taking money in India. This is a checklist to take to an accountant and a lawyer, not legal advice.</p>';
    html += panel(done + ' of ' + D.compliance.length + ' done', D.compliance.map(function (c) {
      var k = 'law:' + c.item;
      return '<label class="row" style="cursor:pointer;align-items:flex-start"><input type="checkbox" data-check="' + esc(k) + '" ' + (state.checked[k] ? 'checked' : '') + ' style="width:16px;height:16px;margin-top:3px"><span class="lbl"><b>' + esc(c.item) + '</b> ' + badge(c.kind) + '<small>' + esc(c.need) + '</small><small><b>When:</b> ' + esc(c.by) + '</small></span></label>';
    }).join(''));
    html += gap(panel('Sources read for this workspace', '<ul class="clean">' + D.sources.map(function (s) { return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>'; }).join('') + '</ul>', 'December 2026', 'tight'));
    return html;
  });

  /* ---------- live orders desk ---------- */
  var desk = { loading: false, data: null, error: '' };
  var DESK_URL = '{{DECK}}/ops';
  function deskLoad() {
    desk.loading = true; desk.error = '';
    fetch(DESK_URL, { headers: { accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'The store did not answer.');
      desk.data = j;
    }).catch(function (e) { desk.error = e.message; }).then(function () { desk.loading = false; if (state.tab === 'desk') render(); });
  }
  function deskSend(body) {
    fetch(DESK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'That change was not saved.');
      deskLoad();
    }).catch(function (e) { desk.error = e.message; render(); });
  }
  function deskClick(e) {
    var go = e.target.closest('[data-tab-go]');
    if (go) { state.tab = go.getAttribute('data-tab-go'); save(); render(); window.scrollTo(0, 0); return true; }
    if (e.target.closest('[data-desk-refresh]')) { deskLoad(); render(); return true; }
    var mv = e.target.closest('[data-desk-move]');
    if (mv) {
      var ref = mv.getAttribute('data-desk-move'), box = mv.closest('.desk-order');
      deskSend({ ref: ref, stage: box.querySelector('select').value, note: box.querySelector('input').value });
      return true;
    }
    var cx = e.target.closest('[data-desk-cancel]');
    if (cx) {
      // Two presses, because the shopper sees a cancellation at once.
      if (cx.getAttribute('data-sure')) deskSend({ ref: cx.getAttribute('data-desk-cancel'), cancel: true });
      else { cx.setAttribute('data-sure', '1'); cx.textContent = 'Press again to cancel'; }
      return true;
    }
    var rf = e.target.closest('[data-desk-refund]');
    if (rf) { deskSend({ ref: rf.getAttribute('data-desk-refund'), refunded: true }); return true; }
    var ms = e.target.closest('[data-desk-msg]');
    if (ms) { deskSend({ message: ms.getAttribute('data-desk-msg'), done: ms.getAttribute('data-done') === '1' }); return true; }
    return false;
  }
  tab('desk', 'Orders & messages', function () {
    if (!desk.data && !desk.loading && !desk.error) deskLoad();
    var html = '<h1>Orders and messages</h1><p class="lede">Live from the store. Moving an order here changes what the customer sees on their order page.</p>' +
      '<p><button class="btn" data-desk-refresh>Refresh</button></p>';
    if (desk.error) html += '<div class="note bad" role="alert">' + esc(desk.error) + '</div>';
    if (!desk.data) return html + (desk.loading ? '<p class="muted">Reading the order store…</p>' : '');
    var d = desk.data, name = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    var ready = d.orders.filter(function (o) { return o.status === 'paid' || o.status === 'cod_placed'; });
    var open = d.messages.filter(function (m) { return m.status === 'open'; });
    html += '<div class="grid g4" style="margin-bottom:14px">' + kpi('To work on', num(ready.filter(function (o) { return ['delivered', 'returned'].indexOf(o.stage) < 0; }).length), 'Paid or cash, not yet delivered', 'actual') + kpi('Not paid', num(d.unpaid), 'Never make these', 'actual') + kpi('Open messages', num(open.length), 'Complaints: answer within 48 hours', 'actual', open.length ? 'warnc' : '') + kpi('Value shown', compact(ready.reduce(function (a, o) { return a + o.totals.total; }, 0)), 'Paid and cash total, test orders included', 'actual') + '</div>';
    html += panel('Orders', d.orders.length ? d.orders.map(function (o) {
      var can = ready.indexOf(o) > -1;
      return '<article class="desk-order"><header><b class="num">' + esc(o.ref) + '</b> <span class="pill">' + esc(o.statusLabel) + '</span>' + (o.mode === 'test' ? ' <span class="pill">Test</span>' : '') + '<span class="num" style="margin-left:auto">' + money(o.totals.total) + '</span></header>' +
        '<p class="small">' + esc(o.customer.name) + ' · ' + esc(o.customer.phone) + ' · ' + esc(o.customer.email) + '<br>' + esc([o.shipTo && o.shipTo.line1, o.shipTo && o.shipTo.city, o.shipTo && o.shipTo.state, o.shipTo && o.shipTo.pincode].filter(Boolean).join(', ')) + '</p>' +
        '<ul class="clean">' + o.items.map(function (i) { return '<li><b>' + i.qty + ' × ' + esc(i.name) + '</b>, ' + esc(i.finish) + '<span class="sub">' + esc(Object.keys(i.measurements).map(function (k) { return k + ' ' + i.measurements[k]; }).join(' · ')) + '</span></li>'; }).join('') + '</ul>' +
        (can ? '<div class="desk-move"><select aria-label="Stage for ' + esc(o.ref) + '">' + d.stages.map(function (s) { return '<option value="' + s + '"' + (s === o.stage ? ' selected' : '') + '>' + name(s) + '</option>'; }).join('') + '</select><input type="text" maxlength="120" placeholder="Note the customer sees, e.g. tracking" aria-label="Note for ' + esc(o.ref) + '"><button class="btn" data-desk-move="' + esc(o.ref) + '">Update</button></div>' : o.status === 'cancelled' ? '<p class="small' + (o.refund === 'due' ? ' warnc' : '') + '">' + (o.refund === 'due' ? 'Cancelled after payment. Refund ' + money(o.totals.total) + ' in the Razorpay dashboard, then mark it here.' : o.refund === 'sent' ? 'Cancelled and refunded.' : 'Cancelled. Nothing was paid.') + '</p>' : '<p class="small warnc">Not paid. Do not make this.</p>') +
        (o.refund === 'due' ? '<button class="btn" data-desk-refund="' + esc(o.ref) + '">Refund sent</button>' : '') +
        (o.status !== 'cancelled' && ['dispatched', 'delivered', 'returned'].indexOf(o.stage) < 0 ? '<button class="linklike" data-desk-cancel="' + esc(o.ref) + '">Cancel this order</button>' : '') + '</article>';
    }).join('') : '<p class="muted">No orders yet. They appear here the moment a checkout completes.</p>', d.orders.length + ' of ' + d.total + ', open orders first');
    html += gap(panel('Messages', d.messages.length ? d.messages.map(function (m) {
      return '<article class="desk-order"><header><b>' + esc(m.name) + '</b> <span class="pill">' + esc(name(m.topic)) + '</span><span class="small muted" style="margin-left:auto">' + esc(new Date(m.created_at).toLocaleString('en-IN')) + '</span></header><p>' + esc(m.body) + '</p><p class="small"><a href="mailto:' + encodeURIComponent(m.email) + '">' + esc(m.email) + '</a>' + (m.order_ref ? ' · Order ' + esc(m.order_ref) : '') + '</p><button class="btn" data-desk-msg="' + m.id + '" data-done="' + (m.status === 'open' ? '1' : '0') + '">' + (m.status === 'open' ? 'Mark answered' : 'Reopen') + '</button></article>';
    }).join('') : '<p class="muted">No messages. The store\'s contact page sends them here.</p>'));
    return html;
  });
