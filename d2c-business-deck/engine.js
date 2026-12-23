/* NOOKMORPH business engine.
 *
 * One implementation, three callers: the browser (live editing), the Worker
 * (tests and any server-side rendering), and node (unit tests). It is written
 * as a plain script that attaches itself to the global, so the browser can run
 * it from an inline <script> without a build step and node can import it.
 *
 * RULE: every derived value is computed here from inputs. Nothing downstream
 * may hardcode a total, a margin or a break-even figure. Each computed line
 * carries the formula it came from, so the deck can show its working.
 *
 * Money is in rupees, rounded only for display. Costs are per delivered order
 * unless the name says otherwise.
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Defaults
   *
   * Every value below is an assumption carried over from the December 2026
   * NOOKMORPH concept model, not a supplier quote or a measured figure. The
   * deck labels each one and lets the owner replace it.
   * ------------------------------------------------------------------ */
  function defaults() {
    return {
      tax: { gstRate: 18 },
      price: { price: 999, unitsPerOrder: 1 },
      material: { weightG: 120, wastePct: 12, filamentPerKg: 1000 },
      machine: { printHours: 4, powerW: 100, tariff: 8, capex: 30000, lifeHours: 6000, maintPerHour: 3 },
      labour: { minutes: 12, ratePerHour: 180 },
      overheads: { cad: 20, qa: 10 },
      fulfilment: { packaging: 35, pickPack: 15, forwardShipping: 70 },
      payments: { pgPct: 2, codFee: 35, codSharePct: 40 },
      returns: { returnPct: 2, rtoCodPct: 24.2, rtoPrepaidPct: 3.6, reverseShipping: 60, reprintPct: 5, salvagePct: 20 },
      marketing: {
        cac: 200, organicSharePct: 0,
        /* The channel plan the blended CAC must come from. Shares are of orders,
         * CAC is per order in that channel. */
        channelPlan: [
          { channel: 'Meta and Instagram', sharePct: 30, cac: 220 },
          { channel: 'Google high-intent search', sharePct: 25, cac: 180 },
          { channel: 'Creator content', sharePct: 15, cac: 200 },
          { channel: 'Designer and installer referrals', sharePct: 20, cac: 90 },
          { channel: 'Repeat and referral', sharePct: 10, cac: 40 }
        ]
      },
      fixed: { salaries: 45000, tech: 6000, office: 8000, other: 16000 },
      capacity: { printers: 3, scheduledHoursPerDay: 18, uptimePct: 85, yieldPct: 90, daysPerMonth: 30, makerHoursPerDay: 8, makerDaysPerMonth: 26 },
      workingCapital: { inventoryDays: 30, safetyDays: 7, leadDays: 7, codRemitDays: 8, marketplacePayoutDays: 7, openingCash: 200000, gstRemitLagMonths: 1 }
    };
  }

  /* Scenario inputs. These are the numbers that move between the three cases;
   * everything else is shared cost structure, which is the point of the deck:
   * the same product, three different demand and acquisition realities. */
  function defaultScenarios() {
    return {
      conservative: {
        label: 'Conservative',
        ordersStart: 60, growthPct: 8, aovFactor: 0.9, cac: 240,
        returnPct: 4, rtoCodPct: 37.5, rtoPrepaidPct: 5.3, codSharePct: 60, marketingFloor: 25000,
        channel: { d2c: 85, marketplace: 15, partner: 0 }
      },
      base: {
        label: 'Base',
        ordersStart: 120, growthPct: 12, aovFactor: 1, cac: 200,
        returnPct: 2, rtoCodPct: 24.2, rtoPrepaidPct: 3.6, codSharePct: 40, marketingFloor: 0,
        channel: { d2c: 80, marketplace: 15, partner: 5 }
      },
      aggressive: {
        label: 'Aggressive',
        ordersStart: 200, growthPct: 18, aovFactor: 1, cac: 180,
        returnPct: 2, rtoCodPct: 15, rtoPrepaidPct: 2.5, codSharePct: 20, marketingFloor: 0,
        channel: { d2c: 70, marketplace: 20, partner: 10 }
      }
    };
  }

  /* Channel treatment. Marketplace fees and partner wholesale realisation are
   * planning allowances, not fee cards: the deck says so wherever they show.
   * Every channel also carries the customer cost: ranking on a marketplace
   * usually needs ads there, so leaving it out would flatter the plan. */
  function channels() {
    return {
      d2c: { label: 'Own D2C site', feePct: 0, feeFlat: 0, realisationPct: 100 },
      marketplace: { label: 'Marketplace', feePct: 15, feeFlat: 25, realisationPct: 100 },
      partner: { label: 'Designer / installer', feePct: 0, feeFlat: 0, realisationPct: 80 }
    };
  }

  /* The catalogue's most expensive design. One order cannot average more than
   * the priciest single unit it can contain, so this caps the AOV instead of
   * letting a scenario quietly assume a basket nobody can build. */
  var MAX_SKU_PRICE = 999;

  var n = function (v) { var x = Number(v); return isFinite(x) ? x : 0; };
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var pct = function (part, whole) { return whole ? (part / whole) * 100 : 0; };

  /* The AOV every projection runs on. It follows the selling price, so
   * changing the price moves all three scenarios, and it cannot exceed what one
   * order can actually contain. */
  function effectiveAov(inputs, scenario) {
    var perOrder = Math.max(1, n(inputs.price.unitsPerOrder));
    var cap = MAX_SKU_PRICE * perOrder;
    var raw = n(inputs.price.price) * perOrder * (scenario && scenario.aovFactor != null ? n(scenario.aovFactor) : 1);
    return { aov: Math.min(raw, cap), capped: raw > cap + 0.5, raw: raw, cap: cap };
  }

  /* Share of dispatched orders that come back undelivered. It follows the COD
   * share, because in published Indian data cash orders fail many times more
   * often than prepaid ones (sources on the Assumptions tab). */
  function rtoPct(inputs, scenario, codShare) {
    var s = scenario || {}, r = inputs.returns;
    if (s.rtoPct != null) return Math.min(95, n(s.rtoPct)); // a what-if table pinning the rate
    var cod = n(codShare != null ? codShare : s.codSharePct != null ? s.codSharePct : inputs.payments.codSharePct) / 100;
    var c = n(s.rtoCodPct != null ? s.rtoCodPct : r.rtoCodPct), p = n(s.rtoPrepaidPct != null ? s.rtoPrepaidPct : r.rtoPrepaidPct);
    return Math.min(95, cod * c + (1 - cod) * p);
  }

  /* Blended acquisition cost implied by the channel plan, weighted by the share
   * of orders each channel brings. A blended number below every channel it is
   * blended from is arithmetic, not optimism. */
  function planCac(inputs) {
    var list = (inputs.marketing && inputs.marketing.channelPlan) || [];
    var total = 0, weighted = 0;
    list.forEach(function (c) { var share = n(c.sharePct); total += share; weighted += share * n(c.cac); });
    return total > 0 ? weighted / total : 0;
  }

  /* ------------------------------------------------------------------ *
   * Per-order economics
   *
   * unit(inputs, opts) returns every cost line with the formula that produced
   * it. opts.price overrides the customer price (AOV), opts.channel switches
   * the fee treatment, opts.returns overrides return/RTO rates per scenario.
   * ------------------------------------------------------------------ */
  function unit(inputs, opts) {
    opts = opts || {};
    var price = n(opts.price != null ? opts.price : inputs.price.price);
    var gstRate = n(inputs.tax.gstRate);
    var ch = channels()[opts.channel || 'd2c'];
    var returnPct = n(opts.returnPct != null ? opts.returnPct : inputs.returns.returnPct);
        var codSharePct = n(opts.codSharePct != null ? opts.codSharePct : inputs.payments.codSharePct);
    var rto_ = opts.rtoPct != null ? n(opts.rtoPct) : rtoPct(inputs, null, codSharePct);
    var perDelivered = rto_ / Math.max(1, 100 - rto_); // failed attempts carried by each delivered order
    var cac = n(opts.cac != null ? opts.cac : inputs.marketing.cac);
    var organic = n(opts.organicSharePct != null ? opts.organicSharePct : inputs.marketing.organicSharePct);

    var lines = [];
    var add = function (key, label, value, formula, kind, group) {
      lines.push({ key: key, label: label, value: r2(value), formula: formula, kind: kind, group: group });
      return value;
    };

    // Revenue. GST is collected, not earned: the deck never counts it as sales.
    var netRevenue = add('netRevenue', 'Net revenue before GST', price / (1 + gstRate / 100),
      price + ' ÷ (1 + ' + gstRate + '%)', 'derived', 'revenue');

    // Manufacturing.
    var material = add('material', 'Filament incl. waste', (n(inputs.material.weightG) / 1000) * (1 + n(inputs.material.wastePct) / 100) * n(inputs.material.filamentPerKg),
      inputs.material.weightG + ' g ÷ 1000 × (1 + ' + inputs.material.wastePct + '%) × ₹' + inputs.material.filamentPerKg + '/kg', 'derived', 'manufacturing');
    var electricity = add('electricity', 'Electricity', n(inputs.machine.printHours) * n(inputs.machine.powerW) / 1000 * n(inputs.machine.tariff),
      inputs.machine.printHours + ' h × ' + inputs.machine.powerW + ' W ÷ 1000 × ₹' + inputs.machine.tariff + '/kWh', 'derived', 'manufacturing');
    var depreciation = add('depreciation', 'Printer depreciation', n(inputs.machine.capex) / Math.max(1, n(inputs.machine.lifeHours)) * n(inputs.machine.printHours),
      '₹' + inputs.machine.capex + ' ÷ ' + inputs.machine.lifeHours + ' h × ' + inputs.machine.printHours + ' h', 'derived', 'manufacturing');
    var maintenance = add('maintenance', 'Maintenance & wear', n(inputs.machine.printHours) * n(inputs.machine.maintPerHour),
      inputs.machine.printHours + ' h × ₹' + inputs.machine.maintPerHour + '/h', 'derived', 'manufacturing');
    var labour = add('labour', 'Production labour', n(inputs.labour.minutes) / 60 * n(inputs.labour.ratePerHour),
      inputs.labour.minutes + ' min ÷ 60 × ₹' + inputs.labour.ratePerHour + '/h', 'derived', 'manufacturing');
    var cad = add('cad', 'CAD / customisation', n(inputs.overheads.cad), 'template review allowance', 'assumption', 'manufacturing');
    var qa = add('qa', 'QA / finishing', n(inputs.overheads.qa), 'inspection allowance', 'assumption', 'manufacturing');
    // A rejected part costs as much as a good one, and an order may hold several.
    var good = Math.max(0.05, n(inputs.capacity.yieldPct) / 100), units = Math.max(1, n(opts.units));
    var parts = material + electricity + depreciation + maintenance + labour + cad + qa;
    var rejects = add('rejects', 'Rejected parts', parts / good - parts, 'lines above ÷ ' + inputs.capacity.yieldPct + '% good − lines above', 'derived', 'manufacturing');
    var more = units > 1 ? add('moreUnits', 'Other units in the order', (parts + rejects) * (units - 1), (units - 1) + ' more × cost of one', 'derived', 'manufacturing') : 0;
    var manufacturing = add('manufacturing', 'Manufacturing subtotal', parts + rejects + more,
      'sum of manufacturing lines', 'derived', 'manufacturing');

    // Fulfilment.
    var packaging = add('packaging', 'Packaging', n(inputs.fulfilment.packaging), 'carton, insert, label', 'assumption', 'fulfilment');
    var pickPack = add('pickPack', 'Pick, pack & handling', n(inputs.fulfilment.pickPack), 'per shipment', 'assumption', 'fulfilment');
    var forward = add('forwardShipping', 'Forward shipping', n(inputs.fulfilment.forwardShipping), 'blended zone allowance', 'assumption', 'fulfilment');
    var fulfilment = add('fulfilment', 'Fulfilment subtotal', packaging + pickPack + forward, 'sum of fulfilment lines', 'derived', 'fulfilment');

    // Channel, payment, returns.
    var realisation = n(ch.realisationPct) / 100;
    var realisedRevenue = netRevenue * realisation;
    if (realisation !== 1) {
      add('wholesaleRealisation', 'Wholesale realisation', realisedRevenue, 'net revenue × ' + ch.realisationPct + '%', 'assumption', 'channel');
    }
    var channelFee = price * n(ch.feePct) / 100 + n(ch.feeFlat);
    add('channelFee', ch.label + ' fee', channelFee, ch.feePct + '% of customer price + ₹' + ch.feeFlat, 'assumption', 'channel');
    var pg = price * n(inputs.payments.pgPct) / 100;
    add('paymentFee', 'Payment gateway', pg, price + ' × ' + inputs.payments.pgPct + '%', 'assumption', 'channel');
    var cod = codSharePct / 100 * n(inputs.payments.codFee);
    add('codFee', 'COD handling (blended)', cod, codSharePct + '% of orders × ₹' + inputs.payments.codFee, 'derived', 'channel');
    var scrap = manufacturing * (1 - n(inputs.returns.salvagePct) / 100);
    var rto = perDelivered * (scrap + packaging + pickPack + forward + n(inputs.returns.reverseShipping));
    add('rto', 'Failed delivery (blended)', rto, r2(rto_) + '% ÷ (100% − ' + r2(rto_) + '%) × (scrapped part + packing + freight both ways)', 'derived', 'channel');
    var reprint = n(inputs.returns.reprintPct) / 100 * (manufacturing + packaging + pickPack + forward);
    add('reprint', 'Fit reprints (blended)', reprint, inputs.returns.reprintPct + '% × (make + pack + ship again)', 'derived', 'channel');
    var ret = returnPct / 100 * Math.max(0, realisedRevenue - forward + n(inputs.returns.reverseShipping));
    add('returns', 'Returns and refunds (blended)', ret, returnPct + '% × (refund less forward freight + reverse freight)', 'derived', 'channel');

    var variableCost = manufacturing + fulfilment + channelFee + pg + cod + rto + reprint + ret;
    add('variableCost', 'Variable cost per delivered order', variableCost, 'manufacturing + fulfilment + channel + returns', 'derived', 'total');

    // The share of that cost that is wear on machines already paid for, so the
    // cash plan does not charge for a printer twice.
    var wear = depreciation / good * units * (1 + perDelivered * (1 - n(inputs.returns.salvagePct) / 100) + n(inputs.returns.reprintPct) / 100);

    var revenueAfterRealisation = realisedRevenue;
    var contribution = revenueAfterRealisation - variableCost;
    add('contribution', 'Contribution per order', contribution, 'net revenue realised − variable cost', 'derived', 'total');

    // Acquisition is charged only on the share of orders that need paying for.
    var acquisition = cac * (1 - organic / 100) * (1 + perDelivered);
    add('acquisition', 'Acquisition (blended)', acquisition, 'CAC ₹' + cac + ' × (1 − ' + organic + '% organic) ÷ delivered share', 'derived', 'total');
    var contributionAfterMarketing = contribution - acquisition;
    add('contributionAfterMarketing', 'Contribution after marketing', contributionAfterMarketing, 'contribution − acquisition', 'derived', 'total');

    return {
      price: price, gstRate: gstRate, rtoPct: rto_, netRevenue: netRevenue, realisedRevenue: revenueAfterRealisation,
      manufacturing: manufacturing, fulfilment: fulfilment, variableCost: variableCost, depreciation: wear,
      contribution: contribution, contributionMarginPct: pct(contribution, revenueAfterRealisation),
      acquisition: acquisition, contributionAfterMarketing: contributionAfterMarketing,
      contributionAfterMarketingPct: pct(contributionAfterMarketing, revenueAfterRealisation),
      lines: lines, channel: ch
    };
  }

  /* Blended per-order economics across the scenario's channel mix. */
  function blendedUnit(inputs, scenario) {
    var mix = scenario.channel || { d2c: 100 };
    var total = 0, acc = 0, accVar = 0, accRev = 0, accContrib = 0, accWear = 0;
    Object.keys(mix).forEach(function (key) {
      var share = n(mix[key]);
      if (share <= 0) return;
      total += share;
      var u = unit(inputs, {
        price: effectiveAov(inputs, scenario).aov, units: inputs.price.unitsPerOrder, channel: key, returnPct: scenario.returnPct,
        rtoPct: rtoPct(inputs, scenario), codSharePct: scenario.codSharePct, cac: scenario.cac
      });
      acc += share * u.contributionAfterMarketing;
      accVar += share * u.variableCost;
      accWear += share * u.depreciation;
      accRev += share * u.realisedRevenue;
      accContrib += share * u.contribution;
    });
    total = total || 1;
    return {
      revenuePerOrder: accRev / total,
      variablePerOrder: accVar / total,
      depreciationPerOrder: accWear / total,
      contributionPerOrder: accContrib / total,
      contributionAfterMarketingPerOrder: acc / total,
      marginPct: pct(accContrib / total, accRev / total),
      afterMarketingMarginPct: pct(acc / total, accRev / total)
    };
  }

  /* ------------------------------------------------------------------ *
   * Monthly projection
   *
   * month(inputs, scenario, m) returns one month. Everything is derived:
   * orders from the start rate and growth, revenue from orders × AOV, costs
   * from the blended unit economics, cash from collections, inventory build
   * and fixed costs.
   * ------------------------------------------------------------------ */
  /* How many good units one printer can make in a month, from the capacity
   * inputs. Used both to plan purchases and to enforce the ceiling. */
  function capacityPerPrinter(inputs) {
    var usable = n(inputs.capacity.scheduledHoursPerDay) * (n(inputs.capacity.uptimePct) / 100);
    var perDay = (usable / Math.max(0.01, n(inputs.machine.printHours))) * (n(inputs.capacity.yieldPct) / 100);
    return perDay * n(inputs.capacity.daysPerMonth);
  }

  /* One month of trading.
   *
   * Demand comes from the order plan; what ships is capped by the printers that
   * exist at the start of the month. Anything above that is unshipped demand,
   * reported rather than sold, and printers are bought in the month they are
   * needed so the capex lands in the cash flow instead of being free.
   */
  function month(inputs, scenario, m, printersAtStart) {
    var printers = printersAtStart == null ? n(inputs.capacity.printers) : printersAtStart;
    var unitsPerOrder = Math.max(1, n(inputs.price.unitsPerOrder));
    var demandOrders = Math.round(n(scenario.ordersStart) * Math.pow(1 + n(scenario.growthPct) / 100, m - 1));
    var perPrinter = capacityPerPrinter(inputs);
    var madePerOrder = unitsPerOrder * (1 + n(inputs.returns.reprintPct) / 100);
    var capacityOrders = perPrinter > 0 ? (printers * perPrinter) / madePerOrder : demandOrders;
    var orders = Math.min(demandOrders, Math.floor(capacityOrders));
    var unshippedOrders = demandOrders - orders;
    var units = orders * madePerOrder;

    var aovInfo = effectiveAov(inputs, scenario);
    var aov = aovInfo.aov;
    var blend = blendedUnit(inputs, scenario);
    // A parcel that comes back earns nothing, so revenue counts delivered orders
    // and every cost of the failed ones sits in the per-delivered-order cost.
    var delivered = orders * (1 - rtoPct(inputs, scenario) / 100);
    var netRevenue = delivered * blend.revenuePerOrder;
    var grossSales = netRevenue * (1 + n(inputs.tax.gstRate) / 100);
    var variableCost = delivered * blend.variablePerOrder;
    var marketing = Math.max(orders * n(scenario.cac) * (1 - n(inputs.marketing.organicSharePct) / 100), n(scenario.marketingFloor));
    var fixed = n(inputs.fixed.salaries) + n(inputs.fixed.tech) + n(inputs.fixed.office) + n(inputs.fixed.other);
    var contribution = netRevenue - variableCost;
    var contributionAfterMarketing = contribution - marketing;
    // Machine wear is inside the variable cost. EBITDA is before it, and it is not cash.
    var depreciation = delivered * blend.depreciationPerOrder;
    var ebitda = contributionAfterMarketing - fixed + depreciation;

    var printersNeededForDemand = perPrinter > 0 ? (demandOrders * madePerOrder) / perPrinter : 0;
    var printersBought = Math.max(0, Math.ceil(printersNeededForDemand) - printers);
    var capex = printersBought * n(inputs.machine.capex);

    var kgNeeded = (n(inputs.material.weightG) / 1000) * (1 + n(inputs.material.wastePct) / 100) * units / Math.max(0.05, n(inputs.capacity.yieldPct) / 100);
    var inventoryKg = kgNeeded * (n(inputs.workingCapital.inventoryDays) / n(inputs.capacity.daysPerMonth || 30));
    var inventoryValue = inventoryKg * n(inputs.material.filamentPerKg);
    var capacityUtilPct = capacityOrders > 0 ? (orders / capacityOrders) * 100 : 0;

    return {
      month: m,
      demandOrders: demandOrders, orders: orders, delivered: delivered, unshippedOrders: unshippedOrders,
      units: units, unitsPerOrder: unitsPerOrder, aov: aov, aovCapped: aovInfo.capped,
      grossSales: grossSales, netRevenue: netRevenue,
      variableCost: variableCost, contribution: contribution,
      marketing: marketing, contributionAfterMarketing: contributionAfterMarketing,
      fixed: fixed, depreciation: depreciation, ebitda: ebitda,
      printersAtStart: printers, printersBought: printersBought, printersEnd: printers + printersBought,
      capex: capex,
      printersNeeded: printersNeededForDemand, capacityUtilPct: Math.min(100, capacityUtilPct),
      capacityOrders: capacityOrders,
      materialKg: kgNeeded, inventoryKg: inventoryKg, inventoryValue: inventoryValue
    };
  }

  /* Twelve months plus the cash story, which is where most D2C plans die. */
  function projection(inputs, scenario, months) {
    months = months || 12;
    var rows = [];
    var cash = n(inputs.workingCapital.openingCash);
    var prevInventory = 0, prevReceivables = 0;
    var cumulativeEbitda = 0;
    var firstProfitableMonth = null;
    var gstCollected = 0;
    var printers = n(inputs.capacity.printers);

    for (var m = 1; m <= months; m++) {
      var row = month(inputs, scenario, m, printers);
      printers = row.printersEnd;
      var inventoryDelta = row.inventoryValue - prevInventory;
      prevInventory = row.inventoryValue;
      var gst = row.grossSales - row.netRevenue;
      gstCollected += gst;
      var lagged = m - 1 - Math.round(n(inputs.workingCapital.gstRemitLagMonths));
      var gstDue = lagged === m - 1 ? gst : lagged >= 0 ? rows[lagged].gst : 0;
      // Capex is cash out in the month the printer is bought, and is not in
      // EBITDA, which is why a plan can look profitable and still need money.
      var mix = scenario.channel || {}, w = inputs.workingCapital;
      var mktShare = n(mix.marketplace) / 100;
      var lagDays = mktShare * n(w.marketplacePayoutDays) + (1 - mktShare) * n(scenario.codSharePct) / 100 * n(w.codRemitDays);
      var receivables = row.grossSales * Math.min(1, lagDays / n(inputs.capacity.daysPerMonth || 30));
      // Customers pay the price including GST; the tax leaves a month later.
      var cashCollected = row.grossSales - (receivables - prevReceivables);
      prevReceivables = receivables;
      row.receivables = receivables; row.cashCollected = cashCollected;
      var cashFlow = cashCollected - row.variableCost + row.depreciation - row.marketing - row.fixed - inventoryDelta - gstDue - row.capex;
      cash += cashFlow;
      cumulativeEbitda += row.ebitda;
      if (firstProfitableMonth === null && row.ebitda > 0) firstProfitableMonth = m;
      row.gst = gst;
      row.gstDue = gstDue;
      row.inventoryDelta = inventoryDelta;
      row.cashFlow = cashFlow;
      row.cashClosing = cash;
      row.cumulativeEbitda = cumulativeEbitda;
      rows.push(row);
    }

    var totals = rows.reduce(function (acc, r) {
      acc.orders += r.orders; acc.delivered += r.delivered; acc.units += r.units; acc.grossSales += r.grossSales;
      acc.netRevenue += r.netRevenue; acc.variableCost += r.variableCost;
      acc.contribution += r.contribution; acc.marketing += r.marketing;
      acc.contributionAfterMarketing += r.contributionAfterMarketing;
      acc.fixed += r.fixed; acc.depreciation += r.depreciation; acc.ebitda += r.ebitda;
      acc.unshipped += r.unshippedOrders; acc.capex += r.capex; acc.printersBought += r.printersBought;
      return acc;
    }, { orders: 0, delivered: 0, units: 0, grossSales: 0, netRevenue: 0, variableCost: 0, contribution: 0, marketing: 0, contributionAfterMarketing: 0, fixed: 0, depreciation: 0, ebitda: 0, unshipped: 0, capex: 0, printersBought: 0 });

    var blend = blendedUnit(inputs, scenario);
    var aovInfo = effectiveAov(inputs, scenario);
    var fixedMonthly = n(inputs.fixed.salaries) + n(inputs.fixed.tech) + n(inputs.fixed.office) + n(inputs.fixed.other);
    // Dispatched orders, so it compares directly with the order plan.
    var deliveredShare = 1 - rtoPct(inputs, scenario) / 100;
    var breakEvenOrders = blend.contributionAfterMarketingPerOrder > 0
      ? fixedMonthly / blend.contributionAfterMarketingPerOrder / deliveredShare : null;
    var lowestCash = rows.reduce(function (min, r) { return Math.min(min, r.cashClosing); }, cash);
    var runwayMonth = rows.findIndex(function (r) { return r.cashClosing < 0; });
    var lowestRow = rows.reduce(function (a, b) { return b.cashClosing < a.cashClosing ? b : a; }, rows[0] || { cashClosing: cash, month: 0 });
    var capacityBound = rows.some(function (r) { return r.unshippedOrders > 0; });

    return {
      rows: rows, totals: totals, blend: blend, aov: aovInfo,
      fundingNeed: Math.max(0, -lowestRow.cashClosing),
      fundingNeedMonth: lowestRow.month,
      breakEvenOrdersPerMonth: breakEvenOrders,
      breakEvenRevenuePerMonth: breakEvenOrders !== null ? breakEvenOrders * deliveredShare * aovInfo.aov : null,
      lowestCash: lowestCash,
      cashTurnsNegativeMonth: runwayMonth === -1 ? null : runwayMonth + 1,
      firstProfitableMonth: firstProfitableMonth,
      gstCollected: gstCollected,
      capacityBound: capacityBound,
      printersEnd: printers,
      printersBought: totals.printersBought,
      capexTotal: totals.capex,
      unshippedTotal: totals.unshipped
    };
  }

  /* ------------------------------------------------------------------ *
   * SKU economics
   *
   * A printed SKU needs a mass before it can be costed. The December model
   * carries a gram target for some printed concepts and none for the rest, so this
   * returns null for a SKU without one rather than inventing a number.
   * ------------------------------------------------------------------ */
  function sku(inputs, item, opts) {
    if (!item || !item.grams) return null;
    opts = opts || {};
    var copy = JSON.parse(JSON.stringify(inputs));
    copy.material.weightG = item.grams;
    copy.price.price = item.price;
    // Print hours scale with mass at the hero product's rate, and the deck
    // says that is an estimate, not a slicer time.
    copy.machine.printHours = r2(item.grams / (n(inputs.material.weightG) / Math.max(0.01, n(inputs.machine.printHours))));
    return unit(copy, opts);
  }

  /* Any other low-cost method, on the same shared cost structure. `m` carries
   * material cost, machine minutes and hands-on minutes per unit. */
  function methodUnit(inputs, m, scenario, opts) {
    opts = opts || {};
    var hours = n(m.machineMin) / 60;
    var material = n(m.materialCost) * (1 + n(m.wastePct) / 100);
    var power = hours * n(m.powerW) / 1000 * n(inputs.machine.tariff);
    var machine = hours * (n(m.capex) / Math.max(1, n(m.lifeHours)) + n(m.maintPerHour));
    var labour = n(m.labourMin) / 60 * n(inputs.labour.ratePerHour);
    var overhead = n(inputs.overheads.cad) + n(inputs.overheads.qa);
    var made = (material + power + machine + labour + overhead) / Math.max(0.05, n(m.yieldPct) / 100);
    // Swap this method's making cost into the shared unit economics.
    var copy = JSON.parse(JSON.stringify(inputs));
    copy.material.filamentPerKg = 0; copy.machine.powerW = 0; copy.machine.capex = 0; copy.machine.maintPerHour = 0;
    copy.labour.minutes = 0; copy.capacity.yieldPct = 100; copy.overheads.cad = made; copy.overheads.qa = 0;
    copy.fulfilment.packaging = m.packaging != null ? n(m.packaging) : copy.fulfilment.packaging;
    copy.fulfilment.forwardShipping = m.shipping != null ? n(m.shipping) : copy.fulfilment.forwardShipping;
    var s = scenario || {};
    var u = unit(copy, { price: n(opts.price != null ? opts.price : m.price), channel: opts.channel || 'd2c', cac: s.cac, returnPct: s.returnPct, codSharePct: s.codSharePct, rtoPct: rtoPct(inputs, s) });
    return {
      material: material, power: power, machine: machine, labour: labour, overhead: overhead, manufacturing: made,
      netRevenue: u.netRevenue, variableCost: u.variableCost, contribution: u.contribution,
      contributionAfterMarketing: u.contributionAfterMarketing, marginPct: u.contributionMarginPct, unit: u
    };
  }

  /* What one machine and one maker can turn out in a month, and which of the
   * two runs out first. */
  function methodCapacity(inputs, m) {
    var c = inputs.capacity, y = n(m.yieldPct) / 100;
    var hoursPerDay = m.unattended ? n(c.scheduledHoursPerDay) : n(c.makerHoursPerDay);
    var days = m.unattended ? n(c.daysPerMonth) : n(c.makerDaysPerMonth);
    var machineUnits = hoursPerDay * (n(c.uptimePct) / 100) * days * 60 / Math.max(0.1, n(m.machineMin)) * y;
    var labourUnits = n(c.makerHoursPerDay) * 0.8 * n(c.makerDaysPerMonth) * 60 / Math.max(0.1, n(m.labourMin)) * y;
    return { machineUnits: machineUnits, labourUnits: labourUnits, unitsPerMonth: Math.min(machineUnits, labourUnits), limit: machineUnits < labourUnits ? 'machine' : 'people' };
  }

  /* A day's order mix turned into machines, people and the slowest station. */
  function schedule(inputs, methods, day) {
    var c = inputs.capacity;
    var rows = methods.map(function (m) {
      var units = n(day[m.key]) * (1 + n(inputs.returns.reprintPct) / 100) / Math.max(0.05, n(m.yieldPct) / 100);
      var machineHours = units * n(m.machineMin) / 60;
      var hoursOpen = (m.unattended ? n(c.scheduledHoursPerDay) : n(c.makerHoursPerDay)) * n(c.uptimePct) / 100;
      return {
        key: m.key, name: m.name, orders: n(day[m.key]), units: units, machineHours: machineHours,
        machines: units ? Math.ceil(machineHours / Math.max(0.1, hoursOpen) - 1e-9) : 0,
        load: units ? machineHours / Math.max(0.1, hoursOpen) : 0,
        labourHours: units * n(m.labourMin) / 60, capex: 0
      };
    });
    rows.forEach(function (r, i) { r.capex = r.machines * n(methods[i].capex); });
    var orders = rows.reduce(function (a, r) { return a + r.orders; }, 0);
    var labour = rows.reduce(function (a, r) { return a + r.labourHours; }, 0);
    var packHours = orders * 6 / 60, reviewHours = orders * 5 / 60;
    var handsOn = n(c.makerHoursPerDay) * 0.8;
    return {
      rows: rows, orders: orders, makingHours: labour, packHours: packHours, reviewHours: reviewHours,
      people: orders ? Math.ceil((labour + packHours + reviewHours) / handsOn - 1e-9) : 0,
      capex: rows.reduce(function (a, r) { return a + r.capex; }, 0),
      bottleneck: rows.filter(function (r) { return r.machines; }).sort(function (a, b) { return b.load / b.machines - a.load / a.machines; })[0] || null
    };
  }

  /* One drawer, four ways to organise it. Geometry gives the material, so a
   * bigger drawer changes the best method and not just the bill. */
  function sizeRouter(inputs, dims) {
    var w = Math.max(40, n(dims.w)), d = Math.max(40, n(dims.d)), h = Math.max(15, n(dims.h));
    var cols = Math.max(1, Math.round(w / 100)), rows = Math.max(1, Math.round(d / 100));
    var rate = n(inputs.labour.ratePerHour) / 60, over = n(inputs.overheads.cad) + n(inputs.overheads.qa);
    // Printed bins: 0.8 mm floor, 0.9 mm walls, one wall set per bin, 1.24 g per cubic cm.
    var cm3 = (w * d * 0.8 + 2 * (w * rows + d * cols) * h * 0.9) / 1000;
    var grams = cm3 * 1.24;
    var hrs = grams / (n(inputs.material.weightG) / Math.max(0.01, n(inputs.machine.printHours)));
    var fdm = grams / 1000 * (1 + n(inputs.material.wastePct) / 100) * n(inputs.material.filamentPerKg)
      + hrs * (n(inputs.machine.powerW) / 1000 * n(inputs.machine.tariff) + n(inputs.machine.capex) / Math.max(1, n(inputs.machine.lifeHours)) + n(inputs.machine.maintPerHour))
      + n(inputs.labour.minutes) * rate * Math.ceil(w / 250) * Math.ceil(d / 250) * 0.6 + n(inputs.labour.minutes) * rate * 0.4 + over;
    // Interlocking 3 mm ply strips plus an edge frame.
    var stripM = ((rows + 1) * w + (cols + 1) * d) / 1000;
    var ply = stripM * h / 1000 * 450 * 1.25;
    var cutMin = 1.5 + stripM * 2 / 0.6 / 1.5;
    var laser = ply + cutMin * (1.6 + rate * 0.5) + (6 + rows * cols * 0.6) * rate + over;
    // Sewn canvas bins with a board base.
    var cloth = (w * d + 2 * (w * rows + d * cols) * h) / 1e6 * 180 * 1.15;
    var stitch = cloth + rows * cols * 6 * (rate + 0.15) + over;
    // Non-slip liner cut to size with vinyl zone lines: no walls at all.
    var liner = w * d / 1e6 * 260 * 1.1 + 5 * rate + 2 + over;
    var out = [
      { key: 'fdm', name: 'Printed bins', cost: fdm, grams: grams, hours: hrs, note: 'Best finish and any shape. Time and material both grow with the drawer.' },
      { key: 'laser', name: 'Laser-cut ply grid', cost: laser, hours: cutMin / 60, note: 'Fast at any size. Dry storage only.' },
      { key: 'stitch', name: 'Stitched canvas bins', cost: stitch, hours: rows * cols * 6 / 60, note: 'Soft and washable. The most hands-on minutes.' },
      { key: 'vinyl', name: 'Cut liner, no walls', cost: liner, hours: 5 / 60, note: 'Stops sliding, does not separate items.' }
    ];
    // A liner does not organise, so it never wins on price alone.
    return out.sort(function (a, b) { return (a.key === 'vinyl') - (b.key === 'vinyl') || a.cost - b.cost; });
  }

  /* A driver key names either a scenario input (aov, cac, returnPct, ...) or a
   * cost input (marketing.cac, material.filamentPerKg, ...). Resolve it the
   * same way everywhere so a slider and a grid cannot disagree. */
  function setDeep(obj, path, value) {
    var parts = path.split('.'); var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) cur = cur[parts[i]] = cur[parts[i]] || {};
    cur[parts[parts.length - 1]] = value;
  }
  function withDriver(inputs, scenario, key, value) {
    var copy = JSON.parse(JSON.stringify(inputs));
    var scen = JSON.parse(JSON.stringify(scenario));
    if (Object.prototype.hasOwnProperty.call(scen, key)) scen[key] = value;
    else setDeep(copy, key, value);
    return { inputs: copy, scenario: scen };
  }

  /* Two-way sensitivity: recompute contribution over a grid of two inputs. */
  function sensitivity(inputs, scenario, xKey, xValues, yKey, yValues) {
    return yValues.map(function (y) {
      return xValues.map(function (x) {
        var s1 = withDriver(inputs, scenario, yKey, y);
        var s2 = withDriver(s1.inputs, s1.scenario, xKey, x);
        var u = blendedUnit(s2.inputs, s2.scenario);
        return { x: x, y: y, value: u.contributionAfterMarketingPerOrder };
      });
    });
  }

  /* One-way sensitivity for a single driver, used by the risk tab. */
  function driver(inputs, scenario, key, values) {
    return values.map(function (v) {
      var s = withDriver(inputs, scenario, key, v);
      var u = blendedUnit(s.inputs, s.scenario);
      return { value: v, contribution: u.contributionAfterMarketingPerOrder, marginPct: u.afterMarketingMarginPct };
    });
  }

  var api = {
    defaults: defaults,
    defaultScenarios: defaultScenarios,
    channels: channels,
    unit: unit,
    blendedUnit: blendedUnit,
    effectiveAov: effectiveAov,
    planCac: planCac,
    capacityPerPrinter: capacityPerPrinter,
    month: month,
    projection: projection,
    sku: sku,
    rtoPct: rtoPct,
    methodUnit: methodUnit,
    methodCapacity: methodCapacity,
    sizeRouter: sizeRouter,
    schedule: schedule,
    sensitivity: sensitivity,
    driver: driver,
    util: { n: n, r2: r2, pct: pct }
  };

  root.NMEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
