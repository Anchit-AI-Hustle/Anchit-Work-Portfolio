/* How a low-cost workshop makes, checks, ships and supports made-to-size goods.
 *
 * Machine prices are asking prices read in December 2026 and linked in
 * `sources`; `priceKind` says whether a price was read or is only a planning
 * assumption. Cycle times, yields, material costs and tolerances are planning
 * assumptions until a pilot batch is timed. Nothing here is a quotation.
 */

export const methods = [
  { key: 'fdm', name: '3D printing (FDM)', makes: 'Bins, dividers, clips, caps, adapters', capex: 30000, capexLow: 21499, capexHigh: 32000, priceKind: 'estimate', lifeHours: 6000, maintPerHour: 3, powerW: 100, machineMin: 240, unattended: true, materialCost: 120, wastePct: 12, labourMin: 12, yieldPct: 90, price: 999, packaging: 35, shipping: 70, footprint: '0.5 m² a printer', maxSize: '250 × 250 × 250 mm a piece; larger jobs are tiled', tolerance: '±0.3 mm', best: 'Any shape, one at a time, no tooling', avoid: 'Hot, load-bearing or food-contact parts', leadDays: 2,
    kit: ['Printer with enclosure or draught shield', 'Dry box and filament dryer', 'Calipers, flush cutters, deburring tool', 'Spare nozzles and build plate'],
    steps: ['Turn the confirmed measurements into a model with 1 mm clearance a side', 'Tile anything larger than the bed and add joining clips', 'Slice, check first-layer area and estimated hours, batch by colour', 'Print unattended; check the first layer before leaving', 'Remove, deburr, fit the clips together', 'Gauge against the order record, bag with the order label'],
    checks: ['Width, depth and height within 0.3 mm of the model', 'Every clip seats without force', 'No warp: under 0.5 mm rock on a flat plate', 'No loose strings or sharp corners'],
    safety: ['Ventilate the room', 'Keep a smoke detector and extinguisher by unattended printers'] },
  { key: 'resin', name: 'Resin printing', makes: 'Small fine parts, knobs, jewellery, masters for moulds', capex: 30000, capexLow: 18000, capexHigh: 60000, priceKind: 'assumption', lifeHours: 3000, maintPerHour: 8, powerW: 60, machineMin: 60, unattended: true, materialCost: 55, wastePct: 20, labourMin: 14, yieldPct: 85, price: 599, packaging: 30, shipping: 60, footprint: '1 m² plus a wash and cure bench', maxSize: 'About 140 × 80 × 160 mm', tolerance: '±0.1 mm', best: 'Fine detail at small size', avoid: 'Large, flexible or sunlit parts', leadDays: 2,
    kit: ['Printer', 'Wash and cure station', 'Nitrile gloves, respirator, splash goggles', 'Sealed waste container'],
    steps: ['Orient and support the model, hollow if thick', 'Check the vat and film, then print', 'Drain, wash in alcohol twice', 'Remove supports before the final cure', 'Cure, sand contact points, inspect', 'Pack with a sunlight warning'],
    checks: ['No tacky surface after curing', 'Holes clear and drained', 'Support marks off visible faces'],
    safety: ['Uncured resin is a skin sensitiser: gloves every time', 'Cure waste before disposal; never pour it into a drain'] },
  { key: 'laser', name: 'Laser cutting', makes: 'Ply grids, risers, nameplates, acrylic dividers', capex: 130000, capexLow: 55000, capexHigh: 600000, priceKind: 'estimate', lifeHours: 6000, maintPerHour: 25, powerW: 1200, machineMin: 9, unattended: false, materialCost: 85, wastePct: 25, labourMin: 12, yieldPct: 95, price: 899, packaging: 45, shipping: 85, footprint: '4 m² with an exhaust to outside', maxSize: '600 × 450 mm sheet on an entry machine', tolerance: '±0.2 mm plus the width of the cut', best: 'Flat parts that slot together, fast at any size', avoid: 'PVC of any kind: it gives off chlorine gas', leadDays: 1,
    kit: ['60 to 100 W CO2 machine with chiller', 'Ducted exhaust and air assist', 'CO2 extinguisher within reach', 'Kerf test card for every sheet batch'],
    steps: ['Generate the slotted panels from the measurements', 'Cut a kerf test on this sheet batch and set the offset', 'Nest several orders on one sheet', 'Cut with the exhaust on and someone watching', 'Sand edges, wipe soot, seal ply if damp use', 'Dry-fit the grid, gauge it, flat-pack with a fold guide'],
    checks: ['Slots hold without glue and without force', 'No char on visible faces', 'Assembled size within 0.5 mm', 'No splinters on any edge a hand touches'],
    safety: ['Never leave a running laser unattended', 'Closed lid and working interlock', 'Refuse PVC and unknown plastics'] },
  { key: 'vinyl', name: 'Vinyl, labels and liners', makes: 'Pantry labels, drawer liners, window film', capex: 21999, capexLow: 14999, capexHigh: 35000, priceKind: 'estimate', lifeHours: 4000, maintPerHour: 4, powerW: 60, machineMin: 8, unattended: false, materialCost: 45, wastePct: 15, labourMin: 9, yieldPct: 96, price: 399, packaging: 20, shipping: 50, footprint: 'One table', maxSize: '600 mm wide, any length', tolerance: '±0.5 mm', best: 'The cheapest way in, posts flat in an envelope', avoid: 'Hot or constantly wet surfaces', leadDays: 1,
    kit: ['24-inch cutter', 'Weeding tools and transfer tape', 'Cutting mat and steel rule', 'Printer for proofs'],
    steps: ['Set the text and size from the order; send a proof for any wording', 'Nest by material and colour', 'Test cut, then run the job', 'Weed and apply transfer tape', 'Check spelling against the approved proof', 'Pack flat with an application guide'],
    checks: ['Spelling matches the approved proof exactly', 'Edges cut through without scoring the backing', 'Size within 1 mm'],
    safety: ['Blade guard on; cut away from hands'] },
  { key: 'press', name: 'Sublimation printing', makes: 'Desk mats, runners, cushion covers, mugs', capex: 45000, capexLow: 30000, capexHigh: 75000, priceKind: 'assumption', lifeHours: 5000, maintPerHour: 6, powerW: 1800, machineMin: 10, unattended: false, materialCost: 150, wastePct: 8, labourMin: 12, yieldPct: 94, price: 799, packaging: 25, shipping: 65, footprint: '3 m², one 15 A socket', maxSize: '380 × 380 mm a press; larger pieces need several or a bigger press', tolerance: '±2 mm after shrinkage', best: 'Full-colour, washable, no minimum run', avoid: 'Cotton and dark fabric', leadDays: 2,
    kit: ['Sublimation printer and inks', '15 × 15 inch heat press', 'Heat tape, blowout paper, gloves', 'Colour chart pressed on every blank type'],
    steps: ['Set the artwork to size with bleed; send a proof', 'Print mirrored on sublimation paper', 'Pre-press the blank to drive out moisture', 'Tape, press at the tested time and temperature', 'Cool flat, trim and hem', 'Compare with the proof under daylight, fold and pack'],
    checks: ['Colour matches the pressed chart', 'No ghosting or paper lines', 'Finished size within 5 mm after cooling'],
    safety: ['Press runs near 200°C: gloves and a clear bench', 'Check artwork rights before printing'] },
  { key: 'dtf', name: 'DTF garment transfers', makes: 'T-shirts, totes, uniforms', capex: 97750, capexLow: 45000, capexHigh: 200000, priceKind: 'estimate', lifeHours: 5000, maintPerHour: 12, powerW: 1500, machineMin: 7, unattended: false, materialCost: 165, wastePct: 8, labourMin: 10, yieldPct: 93, price: 599, packaging: 15, shipping: 55, footprint: '4 m² with an extractor', maxSize: 'A3 print', tolerance: 'Position ±5 mm', best: 'Any fabric colour, small runs', avoid: 'Idle weeks: white ink clogs', leadDays: 2,
    kit: ['A3 printer with white ink circulation', 'Powder tray, curing oven or press', '15 × 15 inch heat press', 'Fume extractor'],
    steps: ['Check resolution and artwork rights; send a proof', 'Print film with the white layer, apply powder', 'Cure the powder evenly', 'Press on the garment, peel as the film requires', 'Second press for wash life', 'Inspect, fold, pack by size label'],
    checks: ['No lifted edge after a stretch', 'Print centred within 5 mm', 'Wash test on every new blank'],
    safety: ['Extract powder and curing fumes', 'Mask when handling powder'] },
  { key: 'embroidery', name: 'Embroidery', makes: 'Caps, polo logos, towels, name patches', capex: 250000, capexLow: 80000, capexHigh: 630000, priceKind: 'estimate', lifeHours: 12000, maintPerHour: 15, powerW: 400, machineMin: 18, unattended: false, materialCost: 140, wastePct: 5, labourMin: 9, yieldPct: 96, price: 799, packaging: 15, shipping: 55, footprint: '3 m²', maxSize: 'Hoop, often 360 × 200 mm', tolerance: 'Position ±3 mm', best: 'High perceived value, repeat business orders', avoid: 'Photographs and tiny text', leadDays: 3,
    kit: ['Single-head machine', 'Digitising software', 'Hoops, stabiliser, thread chart', 'Spare needles and bobbins'],
    steps: ['Digitise the design once and store it', 'Sew out a sample and get it approved', 'Hoop with the right stabiliser', 'Run, watching thread breaks', 'Trim jump stitches, remove stabiliser', 'Press, inspect both sides, pack'],
    checks: ['No puckering', 'Matches the approved sew-out', 'Clean back, no loose tails'],
    safety: ['Hands clear of a moving needle', 'Eye protection when a needle breaks'] },
  { key: 'stitch', name: 'Cut and sew', makes: 'Appliance covers, bins, mosquito mesh, bags', capex: 20500, capexLow: 16000, capexHigh: 42000, priceKind: 'estimate', lifeHours: 15000, maintPerHour: 3, powerW: 400, machineMin: 28, unattended: false, materialCost: 150, wastePct: 15, labourMin: 42, yieldPct: 96, price: 899, packaging: 15, shipping: 65, footprint: '6 m² with a cutting table', maxSize: 'Fabric roll width, usually 1.4 m', tolerance: '±5 mm', best: 'Large soft goods that fold small to post', avoid: 'Under-pricing the hands-on time', leadDays: 3,
    kit: ['Industrial lockstitch machine', 'Cutting table, rotary cutter, pattern paper', 'Overlocker once volume justifies it', 'Labels with wash care'],
    steps: ['Draft the pattern from the measurements plus seam and ease', 'Mark and cut, batching by fabric', 'Sew panels, then binding, zips or tape', 'Turn, press and trim threads', 'Measure finished size on the table', 'Fold, add the care label, pack'],
    checks: ['Finished size within 5 mm', 'No skipped stitches; stress points back-tacked', 'Zip or tape runs its full length'],
    safety: ['Needle guard fitted', 'Good light and a proper chair: this is long seated work'] },
  { key: 'cast', name: 'Casting and pouring', makes: 'Planters, trays, coasters, candles', capex: 15000, capexLow: 5000, capexHigh: 30000, priceKind: 'assumption', lifeHours: 4000, maintPerHour: 2, powerW: 100, machineMin: 45, unattended: false, materialCost: 85, wastePct: 12, labourMin: 20, yieldPct: 88, price: 599, packaging: 60, shipping: 95, footprint: '3 m² with racks for curing', maxSize: 'Limited by weight: keep under 1.5 kg', tolerance: '±1.5 mm', best: 'Very low entry cost, premium feel', avoid: 'Long-distance shipping without a drop test', leadDays: 5,
    kit: ['Silicone moulds, printed masters', 'Scale, mixer, vibration table', 'Curing racks', 'Dust mask and sieve'],
    steps: ['Pick the nearest mould, or print a master and pour a new one', 'Weigh and mix to the recipe card', 'Pour, vibrate out bubbles', 'Demould at the timed point, cure on a rack', 'Sand the base, seal two coats', 'Drop-test one pack a batch, then ship'],
    checks: ['No cracks or voids over 2 mm', 'Sits flat, felt feet fitted', 'Sealer cured: water beads for 10 minutes'],
    safety: ['Mask when mixing powder: silica dust', 'Fragrance and wax: weigh, log and burn-test every candle recipe'] },
  { key: 'wood', name: 'Light woodwork', makes: 'Trays, risers, frames, organisers', capex: 60000, capexLow: 25000, capexHigh: 120000, priceKind: 'assumption', lifeHours: 8000, maintPerHour: 10, powerW: 1500, machineMin: 25, unattended: false, materialCost: 180, wastePct: 20, labourMin: 40, yieldPct: 93, price: 999, packaging: 60, shipping: 110, footprint: '12 m² with dust extraction', maxSize: 'About 900 mm, by courier limits', tolerance: '±0.5 mm', best: 'Solid, repairable, giftable', avoid: 'Flats: noise and dust', leadDays: 4,
    kit: ['Mitre saw, router, drill, sander', 'Clamps and jigs', 'Dust extractor', 'Hearing and eye protection'],
    steps: ['Make a cut list from the measurements', 'Check timber moisture, then cut', 'Rout, drill and dry-fit', 'Glue and clamp overnight', 'Sand through the grits, oil or lacquer', 'Cure, inspect, corner-protect and pack'],
    checks: ['Square: diagonals within 1 mm', 'No glue marks under the finish', 'No splinters'],
    safety: ['Extraction, ear and eye protection', 'No loose sleeves near a blade'] }
];

/* Every station an order passes through, on any method. Minutes are hands-on. */
export const flow = [
  { id: 'order', stage: 'Order', name: 'Order lands', owner: 'System', minutes: 0, sla: 'Instant', does: 'Price recomputed on the server, payment verified, order number issued.', out: 'Paid order with measurements', stop: 'Payment not verified' },
  { id: 'confirm', stage: 'Order', name: 'Confirm cash orders', owner: 'Order desk', minutes: 2, sla: '4 working hours', does: 'Call or message every cash order, offer to switch to UPI, cancel the unreachable.', out: 'Confirmed or cancelled', stop: 'No answer after two tries' },
  { id: 'measure', stage: 'Order', name: 'Measurement check', owner: 'Order desk', minutes: 4, sla: '1 working day', does: 'Compare the numbers with the usual range, ask for a photo with a tape if odd, send back a drawing to approve.', out: 'Customer-approved drawing', stop: 'Any number outside range or unapproved' },
  { id: 'route', stage: 'Plan', name: 'Pick the method', owner: 'Production lead', minutes: 1, sla: 'Same day', does: 'Send the job to the cheapest method that meets the size, finish and use.', out: 'Route card', stop: 'Use falls in a refused category' },
  { id: 'file', stage: 'Plan', name: 'Make the file', owner: 'Maker', minutes: 6, sla: 'Same day', does: 'Generate the model, pattern or cut file; save it under the order number and revision.', out: 'File, revision A', stop: 'File size differs from the approved drawing' },
  { id: 'material', stage: 'Plan', name: 'Reserve material', owner: 'Maker', minutes: 2, sla: 'Same day', does: 'Reserve stock by batch number; raise a purchase if below reorder point.', out: 'Material batch on the card', stop: 'Material not in stock' },
  { id: 'queue', stage: 'Make', name: 'Batch and queue', owner: 'Production lead', minutes: 1, sla: 'Daily, 10:00', does: 'Group by material and colour; long unattended jobs overnight, short ones in the day.', out: 'Machine queue', stop: 'Promise date at risk: tell the customer first' },
  { id: 'make', stage: 'Make', name: 'Make', owner: 'Maker', minutes: 12, sla: '1 to 5 days by method', does: 'First-piece check, then run. Log start, stop, machine and any restart.', out: 'Finished part', stop: 'First piece out of tolerance' },
  { id: 'finish', stage: 'Make', name: 'Finish', owner: 'Maker', minutes: 5, sla: 'Same day', does: 'Deburr, sand, trim, seal or press to the method card.', out: 'Clean part', stop: 'Visible defect' },
  { id: 'check', stage: 'Check', name: 'Inspect and photograph', owner: 'Someone other than the maker', minutes: 3, sla: 'Same day', does: 'Gauge against the approved drawing, photograph beside a ruler, sign.', out: 'Pass, rework or scrap', stop: 'Any fail: remake, never ship and hope' },
  { id: 'pack', stage: 'Ship', name: 'Pack', owner: 'Packer', minutes: 5, sla: 'Same day', does: 'Order label, fitting guide, invoice, care card. Weigh and measure the parcel.', out: 'Sealed parcel, real weight', stop: 'Weight differs from plan by 20%' },
  { id: 'dispatch', stage: 'Ship', name: 'Book and hand over', owner: 'Packer', minutes: 1, sla: 'Pickup by 17:00', does: 'Choose courier by pincode record, print the label, scan at handover, send tracking.', out: 'Tracking number', stop: 'Pincode not serviceable' },
  { id: 'deliver', stage: 'Ship', name: 'Deliver', owner: 'Courier', minutes: 0, sla: '2 to 8 days', does: 'Track daily; act on a failed attempt the same day.', out: 'Delivered or failed', stop: 'Two failed attempts' },
  { id: 'fit', stage: 'After', name: 'Fit check', owner: 'Order desk', minutes: 2, sla: 'Day 3 after delivery', does: 'Ask one question: did it fit? A no opens a remake against the approved drawing.', out: 'Fit result on the SKU', stop: 'None' },
  { id: 'learn', stage: 'After', name: 'Close and learn', owner: 'Production lead', minutes: 1, sla: 'Weekly', does: 'Record true cost, fit result and cause of any fault; fix the template, not the part.', out: 'Updated template and cost', stop: 'None' }
];

export const sops = [
  { name: 'Measurement approval', when: 'Before any material is cut', steps: ['Read every number back in millimetres', 'Flag anything outside the product\'s usual range', 'Send a drawing with the numbers on it', 'Wait for a written yes', 'Lock the drawing as revision A'] },
  { name: 'First-piece check', when: 'Start of every job and every material change', steps: ['Make one', 'Measure three dimensions', 'Compare with the drawing', 'Adjust and repeat until it passes', 'Sign the route card'] },
  { name: 'Unattended running', when: 'Overnight printing', steps: ['Watch the first layer finish', 'Clear anything flammable within a metre', 'Test the smoke alarm', 'Check camera and remote stop', 'Log who is on call'] },
  { name: 'Fault and remake', when: 'Any failed check or no-fit reply', steps: ['Do not throw the part away', 'Photograph it beside a ruler', 'Name the cause: measurement, file, machine, material, handling or courier', 'Remake first, argue later', 'Fix the template if the cause repeats'] },
  { name: 'Machine care', when: 'Weekly, and at 200 hours', steps: ['Clean bed, lens, blade or needle plate', 'Run the calibration piece', 'Replace wear parts at the logged hours', 'Record hours and result'] },
  { name: 'Material receiving', when: 'Every delivery', steps: ['Check type and colour against the order', 'Write batch and date on it', 'Store dry and off the floor', 'Test one piece from a new batch', 'Quarantine a failure'] },
  { name: 'End of day', when: 'Every working day', steps: ['Close every route card touched today', 'Update promise dates at risk', 'Reorder below-point stock', 'Queue overnight jobs', 'Power down and lock up'] }
];

export const scrapCauses = [
  { cause: 'Wrong measurement', find: 'No-fit reply, part matches the drawing', fix: 'Clearer guide, photo with tape, approval drawing' },
  { cause: 'Wrong file', find: 'Part differs from the drawing', fix: 'File named by order and revision; second person opens it' },
  { cause: 'Machine drift', find: 'Several parts off in the same direction', fix: 'Weekly calibration piece and wear-part log' },
  { cause: 'Bad material batch', find: 'Faults start with a new roll or sheet', fix: 'Batch number on every card, test piece on receipt' },
  { cause: 'Handling', find: 'Passed the check, damaged at packing', fix: 'Own bin per order, no stacking' },
  { cause: 'Courier damage', find: 'Passed photo, broken on arrival', fix: 'Drop test the pack from 80 cm, claim within the courier window' }
];

/* What happens after a courier says "undelivered". */
export const ndr = [
  { reason: 'Customer not available', first: 'Message within 2 hours, offer a slot', second: 'Call, confirm a landmark', then: 'Reattempt next day' },
  { reason: 'Wrong or incomplete address', first: 'Ask for a landmark and a map pin', second: 'Correct it with the courier the same day', then: 'Reattempt, or hold at hub' },
  { reason: 'Cash not ready', first: 'Send a UPI link', second: 'Offer to switch to prepaid', then: 'Reattempt once' },
  { reason: 'Refused at the door', first: 'Call and ask why', second: 'Offer to open and check, or a remake', then: 'Return; mark the number prepaid only' },
  { reason: 'Out of delivery area', first: 'Check a second courier', second: 'Offer pickup at the hub', then: 'Return and refund; block the pincode for that courier' }
];

export const rtoLevers = [
  { lever: 'Take ₹99 or 10% up front on cash orders', why: 'A made-to-size part cannot be resold, so the buyer should share the commitment', kind: 'proposed' },
  { lever: 'Reward prepaid instead of charging for cash', why: 'Extra cash-on-delivery charges have been under a consumer-affairs probe since October 2025', kind: 'proposed' },
  { lever: 'Confirm every cash order before making it', why: 'The loss is mostly the part, not the freight', kind: 'proposed' },
  { lever: 'Prepaid only in pincodes that fail often', why: 'Rank pincodes by your own 90-day record', kind: 'proposed' },
  { lever: 'Accept UPI at the door', why: 'Removes "cash not ready"', kind: 'proposed' }
];

export const compliance = [
  { item: 'GST registration', need: 'Needed before selling goods across state lines, with narrow exemptions. Notification 34/2023 covers small sellers on marketplaces and does not allow inter-state supply.', by: 'Before the first out-of-state order', kind: 'missing' },
  { item: 'Product tax codes', need: 'Codes and rates differ by material: plastic, wood, textile, candle. Rates have been 5%, 18% and 40% since 22 September 2025.', by: 'Before the first invoice; ask a CA', kind: 'missing' },
  { item: 'Grievance officer', need: 'Name, contact and designation on the site. Acknowledge within 48 hours, resolve within one month.', by: 'Before taking an order', kind: 'missing' },
  { item: 'Seller details on the site', need: 'Legal name, address, contact, total price with all charges, return and refund terms.', by: 'Before taking an order', kind: 'missing' },
  { item: 'Package declarations', need: 'Name and address of the maker, product name, quantity, month and year, price including tax, consumer-care contact.', by: 'Before the first parcel; confirm how it applies to made-to-order', kind: 'missing' },
  { item: 'Country of origin', need: 'E-commerce listings of imported goods need a searchable origin filter from 1 July 2026. Goods made here should still state India.', by: 'With each listing', kind: 'planned' },
  { item: 'Cash charges and dark patterns', need: 'No pre-ticked extras, fake timers or hidden charges. Review the ₹35 cash handling fee.', by: 'Before launch', kind: 'planned' },
  { item: 'Customer data', need: 'Say what is collected and why, keep it only as long as needed, delete on request.', by: 'Before launch', kind: 'planned' },
  { item: 'Trademark', need: 'Search and file the name in the classes you sell in. The domain nookmorph.in was unregistered in December 2026.', by: 'Before spending on the brand', kind: 'missing' },
  { item: 'Refused work', need: 'No weapons parts, child-safety items, medical devices, electrical enclosures, food-contact claims, copied logos or patented parts.', by: 'Always', kind: 'planned' },
  { item: 'Fire and premises', need: 'Check your lease, electrical load, and local trade licence. Tell your insurer about unattended machines.', by: 'Before running overnight', kind: 'missing' }
];

export const roles = [
  { role: 'Founder', from: 0, owns: 'Demand, pricing, supplier terms, the final say on a refund', first: 'Also runs the order desk and makes the parts' },
  { role: 'Maker', from: 5, owns: 'Files, machines, finishing, material stock', first: 'Hire when making takes over 25 hours a week' },
  { role: 'Order desk and packing', from: 12, owns: 'Measurement approval, cash confirmation, packing, courier follow-up', first: 'Can start part-time' },
  { role: 'Production lead', from: 25, owns: 'Queue, promise dates, quality, machine care', first: 'Promote the best maker' },
  { role: 'Second shift maker', from: 40, owns: 'Evening queue and overnight set-up', first: 'Cheaper than doubling machines' }
];

export const setups = [
  { name: 'Spare-room start', spend: '₹50,000 to ₹80,000', kit: 'One printer, one vinyl cutter, hand tools, packing table', makes: 'Printed organisers, labels, liners', handles: 'Up to about 4 orders a day', move: '30 paid orders from strangers and 95% fit first time' },
  { name: 'Small workshop', spend: '₹2.5 to ₹4 lakh', kit: 'Three printers, entry laser, industrial sewing machine, extraction', makes: 'Adds ply grids, acrylic, covers, mesh', handles: 'About 8 to 15 orders a day', move: 'Any one method above 80% load for four weeks' },
  { name: 'Micro-factory', spend: '₹8 to ₹15 lakh', kit: 'Ten printers, larger laser, two sewing stations, press, casting racks', makes: 'The full range, plus business orders', handles: 'About 30 to 60 orders a day', move: 'Two shifts full before more floor space' }
];

export const opsKpis = [
  { name: 'Fits first time', target: '95% or more', how: 'Yes replies ÷ all replies on day 3' },
  { name: 'Shipped by the promised date', target: '95% or more', how: 'Orders handed over on or before promise ÷ all' },
  { name: 'Scrap', target: 'Under 8% of units', how: 'Scrapped and remade ÷ started, by method and cause' },
  { name: 'Failed delivery', target: 'Under 5% prepaid, 15% cash', how: 'Returned undelivered ÷ dispatched, by pincode' },
  { name: 'Hands-on minutes an order', target: 'Under 45', how: 'Timed on the route card, all stations' },
  { name: 'Machine load', target: '60 to 80%', how: 'Running hours ÷ scheduled hours' }
];

export const operationSources = [
  { label: 'Printer price: Bambu Lab A1, India', url: 'https://www.kspelectronics.in/bambu-lab-3d-printer-india/' },
  { label: 'CO2 laser price guide, India', url: 'https://copierbazar.com/co2-laser-cutting-machine/' },
  { label: 'Vinyl cutter listings', url: 'https://m.indiamart.com/impcat/vinyl-cutters.html' },
  { label: 'Cricut cutter price', url: 'https://magicdrop.in/drops/cutter-plotter' },
  { label: 'Heat press listings', url: 'https://m.indiamart.com/impcat/flat-heat-press.html' },
  { label: 'DTF printer price guide', url: 'https://www.bajajfinserv.in/dtf-printer' },
  { label: 'Embroidery machine price guide', url: 'https://www.bajajfinserv.in/computerized-embroidery-machine' },
  { label: 'Industrial sewing machine listings', url: 'https://m.indiamart.com/gnsewingmachine/sewing-machine.html' },
  { label: 'Cash and prepaid delivery success, India', url: 'https://www.clickpost.ai/blog/cash-on-delivery-statistics-india' },
  { label: 'Return-to-origin rates, India', url: 'https://www.clickpost.ai/blog/ecommerce-rto-statistics-india' },
  { label: 'Courier charges, India', url: 'https://www.shiprocket.in/blog/delhivery-courier-charges' },
  { label: 'Grievance officer rules explained', url: 'https://nyaaya.org/legal-explainer/consumer-complaints-against-e-commerce-platforms/' },
  { label: 'GST: compulsory registration, section 24', url: 'https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter6/section24_v1.00.html' },
  { label: 'GST Notification 34/2023', url: 'https://gstcouncil.gov.in/sites/default/files/2024-05/gst-ct-34-2023.pdf' }
];
