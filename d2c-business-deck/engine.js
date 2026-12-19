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
      returns: { returnPct: 2, rtoPct: 5, reverseShipping: 60 },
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
      capacity: { printers: 3, scheduledHoursPerDay: 18, uptimePct: 85, yieldPct: 90, daysPerMonth: 30 },
      workingCapital: { inventoryDays: 30, marketplacePayoutDays: 7, creditTermsDays: 0, openingCash: 200000, gstRemitLagMonths: 1 }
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
        returnPct: 4, rtoPct: 8, codSharePct: 60, marketingFloor: 25000,
        channel: { d2c: 85, marketplace: 15, partner: 0 }
      },
      base: {
        label: 'Base',
        ordersStart: 120, growthPct: 12, aovFactor: 1, cac: 200,
        returnPct: 2, rtoPct: 5, codSharePct: 40, marketingFloor: 0,
        channel: { d2c: 80, marketplace: 15, partner: 5 }
      },
      aggressive: {
        label: 'Aggressive',
        ordersStart: 200, growthPct: 18, aovFactor: 1, cac: 180,
        returnPct: 2, rtoPct: 4, codSharePct: 30, marketingFloor: 0,
        channel: { d2c: 70, marketplace: 20, partner: 10 }
      }
    };
  }

  /* Channel treatment. Marketplace fees and partner wholesale realisation are
   * planning allowances, not fee cards: the deck says so wherever they show. */
  function channels() {
    return {
      d2c: { label: 'Own D2C site', feePct: 0, feeFlat: 0, realisationPct: 100, acquisition: 'paid' },
      marketplace: { label: 'Marketplace', feePct: 15, feeFlat: 25, realisationPct: 100, acquisition: 'fee' },
      partner: { label: 'Designer / installer', feePct: 0, feeFlat: 0, realisationPct: 80, acquisition: 'sales' }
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
    var rtoPct = n(opts.rtoPct != null ? opts.rtoPct : inputs.returns.rtoPct);
    var codSharePct = n(opts.codSharePct != null ? opts.codSharePct : inputs.payments.codSharePct);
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
    var manufacturing = add('manufacturing', 'Manufacturing subtotal', material + electricity + depreciation + maintenance + labour + cad + qa,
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
    var rto = rtoPct / 100 * (n(inputs.fulfilment.forwardShipping) + n(inputs.returns.reverseShipping) + n(inputs.fulfilment.packaging));
    add('rto', 'RTO loss (blended)', rto, rtoPct + '% × (forward + reverse + packaging)', 'derived', 'channel');
    var ret = returnPct / 100 * (n(inputs.returns.reverseShipping) + n(inputs.fulfilment.packaging));
    add('returns', 'Return / refund (blended)', ret, returnPct + '% × (reverse + packaging)', 'derived', 'channel');

    var variableCost = manufacturing + fulfilment + channelFee + pg + cod + rto + ret;
    add('variableCost', 'Variable cost per delivered order', variableCost, 'manufacturing + fulfilment + channel + returns', 'derived', 'total');

    var revenueAfterRealisation = realisedRevenue;
    var contribution = revenueAfterRealisation - variableCost;
    add('contribution', 'Contribution per order', contribution, 'net revenue realised − variable cost', 'derived', 'total');

    // Acquisition is charged only on the share of orders that need paying for.
    var acquisition = cac * (1 - organic / 100);
    add('acquisition', 'Acquisition (blended)', acquisition, 'CAC ₹' + cac + ' × (1 − ' + organic + '% organic)', 'derived', 'total');
    var contributionAfterMarketing = contribution - acquisition;
    add('contributionAfterMarketing', 'Contribution after marketing', contributionAfterMarketing, 'contribution − acquisition', 'derived', 'total');

    return {
      price: price, gstRate: gstRate, netRevenue: netRevenue, realisedRevenue: revenueAfterRealisation,
      manufacturing: manufacturing, fulfilment: fulfilment, variableCost: variableCost,
      contribution: contribution, contributionMarginPct: pct(contribution, revenueAfterRealisation),
      acquisition: acquisition, contributionAfterMarketing: contributionAfterMarketing,
      contributionAfterMarketingPct: pct(contributionAfterMarketing, revenueAfterRealisation),
      lines: lines, channel: ch
    };
  }

  /* Blended per-order economics across the scenario's channel mix. */
  function blendedUnit(inputs, scenario) {
    var mix = scenario.channel || { d2c: 100 };
    var total = 0, acc = 0, accVar = 0, accRev = 0, accContrib = 0;
    Object.keys(mix).forEach(function (key) {
      var share = n(mix[key]);
      if (share <= 0) return;
      total += share;
      var u = unit(inputs, {
        price: effectiveAov(inputs, scenario).aov, channel: key, returnPct: scenario.returnPct,
        rtoPct: scenario.rtoPct, codSharePct: scenario.codSharePct, cac: scenario.cac
      });
      acc += share * u.contributionAfterMarketing;
      accVar += share * u.variableCost;
      accRev += share * u.realisedRevenue;
      accContrib += share * u.contribution;
    });
    total = total || 1;
    return {
      revenuePerOrder: accRev / total,
      variablePerOrder: accVar / total,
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
    var capacityOrders = perPrinter > 0 ? (printers * perPrinter) / unitsPerOrder : demandOrders;
    var orders = Math.min(demandOrders, Math.floor(capacityOrders));
    var unshippedOrders = demandOrders - orders;
    var units = orders * unitsPerOrder;

    var aovInfo = effectiveAov(inputs, scenario);
    var aov = aovInfo.aov;
    var blend = blendedUnit(inputs, scenario);
    var grossSales = orders * aov;
    var netRevenue = grossSales / (1 + n(inputs.tax.gstRate) / 100);
    var variableCost = orders * blend.variablePerOrder;
    var marketing = Math.max(orders * n(scenario.cac) * (1 - n(inputs.marketing.organicSharePct) / 100), n(scenario.marketingFloor));
    var fixed = n(inputs.fixed.salaries) + n(inputs.fixed.tech) + n(inputs.fixed.office) + n(inputs.fixed.other);
    var contribution = netRevenue - variableCost;
    var contributionAfterMarketing = contribution - marketing;
    var ebitda = contributionAfterMarketing - fixed;

    var printersNeededForDemand = perPrinter > 0 ? (demandOrders * unitsPerOrder) / perPrinter : 0;
    var printersBought = Math.max(0, Math.ceil(printersNeededForDemand) - printers);
    var capex = printersBought * n(inputs.machine.capex);

    var kgPerUnit = (n(inputs.material.weightG) / 1000) * (1 + n(inputs.material.wastePct) / 100);
    var inventoryKg = kgPerUnit * units * (n(inputs.workingCapital.inventoryDays) / n(inputs.capacity.daysPerMonth || 30));
    var inventoryValue = inventoryKg * n(inputs.material.filamentPerKg);
    var capacityUtilPct = capacityOrders > 0 ? (orders / capacityOrders) * 100 : 0;

    return {
      month: m,
      demandOrders: demandOrders, orders: orders, unshippedOrders: unshippedOrders,
      units: units, unitsPerOrder: unitsPerOrder, aov: aov, aovCapped: aovInfo.capped,
      grossSales: grossSales, netRevenue: netRevenue,
      variableCost: variableCost, contribution: contribution,
      marketing: marketing, contributionAfterMarketing: contributionAfterMarketing,
      fixed: fixed, ebitda: ebitda,
      printersAtStart: printers, printersBought: printersBought, printersEnd: printers + printersBought,
      capex: capex,
      printersNeeded: printersNeededForDemand, capacityUtilPct: Math.min(100, capacityUtilPct),
      capacityOrders: capacityOrders,
      inventoryKg: inventoryKg, inventoryValue: inventoryValue
    };
  }

  /* Twelve months plus the cash story, which is where most D2C plans die. */
  function projection(inputs, scenario, months) {
    months = months || 12;
    var rows = [];
    var cash = n(inputs.workingCapital.openingCash);
    var prevInventory = 0;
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
      var gstDue = m > n(inputs.workingCapital.gstRemitLagMonths) ? rows[m - 2].gst : 0;
      // Capex is cash out in the month the printer is bought, and is not in
      // EBITDA, which is why a plan can look profitable and still need money.
      var cashFlow = row.netRevenue - row.variableCost - row.marketing - row.fixed - inventoryDelta - gstDue - row.capex;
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
      acc.orders += r.orders; acc.units += r.units; acc.grossSales += r.grossSales;
      acc.netRevenue += r.netRevenue; acc.variableCost += r.variableCost;
      acc.contribution += r.contribution; acc.marketing += r.marketing;
      acc.contributionAfterMarketing += r.contributionAfterMarketing;
      acc.fixed += r.fixed; acc.ebitda += r.ebitda;
      acc.unshipped += r.unshippedOrders; acc.capex += r.capex; acc.printersBought += r.printersBought;
      return acc;
    }, { orders: 0, units: 0, grossSales: 0, netRevenue: 0, variableCost: 0, contribution: 0, marketing: 0, contributionAfterMarketing: 0, fixed: 0, ebitda: 0, unshipped: 0, capex: 0, printersBought: 0 });

    var blend = blendedUnit(inputs, scenario);
    var aovInfo = effectiveAov(inputs, scenario);
    var fixedMonthly = n(inputs.fixed.salaries) + n(inputs.fixed.tech) + n(inputs.fixed.office) + n(inputs.fixed.other);
    var breakEvenOrders = blend.contributionAfterMarketingPerOrder > 0
      ? fixedMonthly / blend.contributionAfterMarketingPerOrder : null;
    var lowestCash = rows.reduce(function (min, r) { return Math.min(min, r.cashClosing); }, cash);
    var runwayMonth = rows.findIndex(function (r) { return r.cashClosing < 0; });
    var lowestRow = rows.reduce(function (a, b) { return b.cashClosing < a.cashClosing ? b : a; }, rows[0] || { cashClosing: cash, month: 0 });
    var capacityBound = rows.some(function (r) { return r.unshippedOrders > 0; });

    return {
      rows: rows, totals: totals, blend: blend, aov: aovInfo,
      fundingNeed: Math.max(0, -lowestRow.cashClosing),
      fundingNeedMonth: lowestRow.month,
      breakEvenOrdersPerMonth: breakEvenOrders,
      breakEvenRevenuePerMonth: breakEvenOrders !== null ? breakEvenOrders * aovInfo.aov : null,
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
   * A SKU needs a mass before it can be costed. The December model carries a
   * gram target for 24 of the 60 concepts and none for the rest, so this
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
    sensitivity: sensitivity,
    driver: driver,
    util: { n: n, r2: r2, pct: pct }
  };

  root.NMEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
