/* NOOKMORPH deck data.
 *
 * Everything here comes from the December 2026 concept work in
 * the retired concept deck (60 printed SKUs in 12 collections; 25 made by other
 * low-cost methods were added on 22 December 2026, unit economics, channel
 * economics, validation plan) or is explicitly marked as a hypothesis.
 *
 * NOTHING HERE IS AN ACTUAL. There are no orders, no supplier quotes, no
 * traffic and no customers yet. Each block carries `kind`:
 *   assumption  a number someone chose and can change
 *   estimate    a range inferred from a public benchmark
 *   target      a threshold to be met, not a result
 *   hypothesis  a belief to be tested
 *   missing     a fact the business needs and does not have
 */

export const meta = {
  brand: 'NOOKMORPH',
  tagline: 'Make room for better.',
  prepared: 'Concept model, December 2026',
  owner: 'Anchit Tandon',
  stage: 'Pre-launch. No orders, no customers, no supplier contracts.',
  status: 'concept'
};

/* `grams` is the mass target from the December model and is null for printed
 * SKUs that never had one, which is why those cannot be costed yet. `method`
 * names a row in operations.mjs; without one the SKU is 3D printed. */
export const catalogue = [
  { sku: 'NM-KITC-01', name: 'Drawer Starter', collection: 'Kitchen', price: 999, status: 'Pilot', grams: 120, problem: 'Drawers leave unusable gaps.', problemTag: 'Wasted space', solution: 'Custom footprint and modular trays; awkward gaps in drawers.', useCase: 'Small drawers, kitchen tools', measure: 'Inside width × depth × usable height', form: 'tray' },
  { sku: 'NM-KITC-02', name: 'Cabinet Clip Kit', collection: 'Kitchen', price: 499, status: 'Pilot', grams: 45, problem: 'Standard clips do not fit shelf thickness.', problemTag: 'Poor fit', solution: 'Removable light-duty organisers for measured shelf thickness.', useCase: 'Renters, cabinet storage', measure: 'Shelf thickness and usable lip', form: 'clip' },
  { sku: 'NM-KITC-03', name: 'Lid & Board Divider', collection: 'Kitchen', price: 699, status: 'Pilot', grams: 75, problem: 'Lids and boards fall over in drawers.', problemTag: 'Clutter', solution: 'Adjustable dividers stop loose lids and chopping boards falling over; dry storage only.', useCase: 'Cookware storage', measure: 'Drawer width, lid/board thickness', form: 'divider' },
  { sku: 'NM-KITC-04', name: 'Spice Jar Locator', collection: 'Kitchen', price: 599, status: 'Future', grams: 70, problem: 'Spice containers slide around.', problemTag: 'Clutter', solution: 'Custom slots prevent jars from sliding in drawers; holds closed containers only.', useCase: 'Closed spice jars', measure: 'Jar diameter and drawer size', form: 'ring' },
  { sku: 'NM-KITC-05', name: 'Tiffin Lid Sorter', collection: 'Kitchen', price: 449, status: 'Future', grams: null, problem: 'Tiffin lids are scattered and mismatched.', problemTag: 'Clutter', solution: 'Slot divider sized for stacked empty tiffin lids.', useCase: 'Indian lunchbox storage', measure: 'Lid thickness, diameter and drawer size', form: 'divider' },
  { sku: 'NM-BATH-01', name: 'Vanity Tray', collection: 'Bath', price: 699, status: 'Pilot', grams: 85, problem: 'Vanity space around fittings goes unused.', problemTag: 'Wasted space', solution: 'Fits narrow vanity space around existing fixtures; removable drainage insert.', useCase: 'Compact bathrooms', measure: 'Free counter dimensions; fixture clearance', form: 'tray' },
  { sku: 'NM-BATH-02', name: 'Toothbrush Stand', collection: 'Bath', price: 399, status: 'Future', grams: 45, problem: 'Handles sit in pooled water.', problemTag: 'Wet-area mess', solution: 'Custom hole spacing for handles; open, washable design.', useCase: 'Personal care', measure: 'Handle diameter, spacing', form: 'ring' },
  { sku: 'NM-BATH-03', name: 'Razor Dock', collection: 'Bath', price: 349, status: 'Future', grams: 30, problem: 'Razors lie loose on wet surfaces.', problemTag: 'Wet-area mess', solution: 'Keeps razor handles upright and separated, away from children.', useCase: 'Adult personal care', measure: 'Handle width and resting space', form: 'stand' },
  { sku: 'NM-BATH-04', name: 'Shower Shelf Divider', collection: 'Bath', price: 499, status: 'Future', grams: 50, problem: 'Toiletries topple on shelves.', problemTag: 'Clutter', solution: 'Separates toiletries on existing shelves; non-load-bearing.', useCase: 'Existing bathroom shelf', measure: 'Shelf inside dimensions', form: 'divider' },
  { sku: 'NM-BATH-05', name: 'Countertop Bottle Corral', collection: 'Bath', price: 549, status: 'Future', grams: null, problem: 'Bottles slide on narrow counters.', problemTag: 'Clutter', solution: 'A low open tray with bottle-sized pockets.', useCase: 'Shampoo and lotion bottles', measure: 'Bottle bases and free counter width', form: 'tray' },
  { sku: 'NM-WORK-01', name: 'Desk Cable Kit', collection: 'Work', price: 699, status: 'Pilot', grams: 60, problem: 'Low-voltage cables tangle at the desk.', problemTag: 'Cable mess', solution: 'Configurable channels keep low-voltage cables tidy; does not enclose adapters.', useCase: 'Home office', measure: 'Cable diameter and routing clearance', form: 'clip' },
  { sku: 'NM-WORK-02', name: 'Stationery Grid', collection: 'Work', price: 599, status: 'Pilot', grams: 75, problem: 'Stationery moves around shallow drawers.', problemTag: 'Clutter', solution: 'Modular trays fit shallow desk drawers.', useCase: 'Students, office workers', measure: 'Drawer dimensions', form: 'tray' },
  { sku: 'NM-WORK-03', name: 'Headphone Rest', collection: 'Work', price: 499, status: 'Future', grams: 65, problem: 'Headphones take up desk space.', problemTag: 'Clutter', solution: 'Desktop rest for measured headband size, not wall-mounted.', useCase: 'Desk audio', measure: 'Headband width and stand clearance', form: 'stand' },
  { sku: 'NM-WORK-04', name: 'Device Stand', collection: 'Work', price: 599, status: 'Future', grams: 70, problem: 'Phone cases do not fit generic stands.', problemTag: 'Poor fit', solution: 'Passive tabletop phone stand sized for case thickness.', useCase: 'Desk video calls', measure: 'Phone plus case thickness', form: 'stand' },
  { sku: 'NM-WORK-05', name: 'Cable End Parking Dock', collection: 'Work', price: 299, status: 'Pilot', grams: null, problem: 'Disconnected cables fall behind the desk.', problemTag: 'Cable mess', solution: 'Small weighted or removable dock with cable-specific slots.', useCase: 'Phone and laptop cables, low-voltage side only', measure: 'Cable diameter and resting footprint', form: 'clip' },
  { sku: 'NM-WARD-01', name: 'Accessory Drawer Grid', collection: 'Wardrobe', price: 899, status: 'Pilot', grams: 105, problem: 'Watches and belts become mixed together.', problemTag: 'Clutter', solution: 'Modular pockets for watches, belts and accessories.', useCase: 'Wardrobe drawers', measure: 'Drawer dimensions and accessory sizes', form: 'tray' },
  { sku: 'NM-WARD-02', name: 'Scarf Divider Set', collection: 'Wardrobe', price: 499, status: 'Future', grams: 55, problem: 'Scarves tangle in drawers.', problemTag: 'Clutter', solution: 'Removable dividers for fabric accessories in drawers.', useCase: 'Clothing storage', measure: 'Drawer dimensions', form: 'divider' },
  { sku: 'NM-WARD-03', name: 'Sunglasses Tray', collection: 'Wardrobe', price: 599, status: 'Future', grams: 70, problem: 'Glasses rub against each other.', problemTag: 'Clutter', solution: 'Custom compartments keep glasses separated.', useCase: 'Accessories', measure: 'Glasses width and drawer height', form: 'tray' },
  { sku: 'NM-WARD-04', name: 'Shelf Label Clips', collection: 'Wardrobe', price: 299, status: 'Future', grams: 25, problem: 'Bins are hard to identify.', problemTag: 'Hard to find', solution: 'Reusable clips identify bins without adhesive.', useCase: 'Shared storage', measure: 'Bin rim thickness', form: 'label' },
  { sku: 'NM-WARD-05', name: 'Belt Buckle Separator', collection: 'Wardrobe', price: 449, status: 'Future', grams: null, problem: 'Belts unroll and tangle.', problemTag: 'Clutter', solution: 'Removable tray dividers sized for rolled belts.', useCase: 'Wardrobe accessories', measure: 'Buckle width and drawer height', form: 'divider' },
  { sku: 'NM-CLEA-01', name: 'Window Track Kit', collection: 'Clean', price: 499, status: 'Pilot', grams: 50, problem: 'Sliding-window tracks trap dust.', problemTag: 'Hard to clean', solution: 'Track-width matched handle with replaceable conventional brush insert.', useCase: 'Apartment windows', measure: 'Track width and depth', form: 'brush' },
  { sku: 'NM-CLEA-02', name: 'Vacuum Adapter', collection: 'Clean', price: 499, status: 'Future', grams: 45, problem: 'Cleaning attachments have mismatched diameters.', problemTag: 'Poor fit', solution: 'Connects compatible external cleaning accessories, not motor or electrical parts.', useCase: 'Compatible external vacuum accessories', measure: 'Vacuum model and connector measurements', form: 'nozzle' },
  { sku: 'NM-CLEA-03', name: 'Crevice Nozzle', collection: 'Clean', price: 599, status: 'Future', grams: 65, problem: 'Standard nozzles miss narrow gaps.', problemTag: 'Hard to clean', solution: 'Narrow tool for validated vacuum models and sofa gaps.', useCase: 'Sofa crevices', measure: 'Vacuum model and gap width', form: 'nozzle' },
  { sku: 'NM-CLEA-04', name: 'Microfiber Pad Holder', collection: 'Clean', price: 499, status: 'Future', grams: 60, problem: 'Cloths slip off ordinary holders.', problemTag: 'Poor fit', solution: 'Custom-width manual holder for replaceable cloth.', useCase: 'Manual cleaning', measure: 'Cloth width and target surface', form: 'tray' },
  { sku: 'NM-CLEA-05', name: 'Corner Detail Brush Adapter', collection: 'Clean', price: 349, status: 'Future', grams: null, problem: 'Grime accumulates in narrow corners.', problemTag: 'Hard to clean', solution: 'Angled manual handle for a replaceable soft brush.', useCase: 'Window and furniture detailing', measure: 'Brush insert size and gap width', form: 'brush' },
  { sku: 'NM-REPA-01', name: 'Furniture End Caps', collection: 'Repair', price: 349, status: 'Future', grams: 35, problem: 'Exposed furniture profiles lose cosmetic caps.', problemTag: 'Broken parts', solution: 'Cosmetic caps for verified exposed furniture profiles; not structural feet.', useCase: 'Nonstructural furniture trim', measure: 'Profile cross-section', form: 'cap' },
  { sku: 'NM-REPA-02', name: 'Remote Battery Cover', collection: 'Repair', price: 399, status: 'Future', grams: 25, problem: 'Remote battery covers go missing.', problemTag: 'Broken parts', solution: 'Replacement external cover for selected adult-use remotes; exclude child-accessible batteries.', useCase: 'Selected adult-use remotes', measure: 'Exact remote model and latch geometry', form: 'cap' },
  { sku: 'NM-REPA-03', name: 'Drawer Label Holder', collection: 'Repair', price: 299, status: 'Future', grams: 20, problem: 'Storage label holders break.', problemTag: 'Broken parts', solution: 'Replacement cosmetic label holder for storage furniture.', useCase: 'Storage furniture', measure: 'Existing fitting dimensions', form: 'label' },
  { sku: 'NM-REPA-04', name: 'Custom Cosmetic Trim', collection: 'Repair', price: 799, status: 'Future', grams: 65, problem: 'Cosmetic trim is unavailable.', problemTag: 'Broken parts', solution: 'Reverse-engineered non-structural trim for approved models.', useCase: 'Nonstructural trim', measure: 'Model, part photographs and measurements', form: 'cap' },
  { sku: 'NM-REPA-05', name: 'Plastic Knob Cosmetic Cap', collection: 'Repair', price: 349, status: 'Future', grams: null, problem: 'A cracked decorative cap makes furniture look worn.', problemTag: 'Broken parts', solution: 'Snap-on outer cosmetic cap for approved non-electrical, non-control applications.', useCase: 'Decorative furniture fittings', measure: 'Exact nonstructural cap profile', form: 'cap' },
  { sku: 'NM-LAUN-01', name: 'Sock Pair Sorter', collection: 'Laundry', price: 349, status: 'Future', grams: null, problem: 'Clean socks lose their pairs.', problemTag: 'Clutter', solution: 'Removable sorting tray for clean socks before folding.', useCase: 'Laundry folding', measure: 'Available tray dimensions', form: 'tray' },
  { sku: 'NM-LAUN-02', name: 'Laundry Basket Label Clips', collection: 'Laundry', price: 299, status: 'Future', grams: null, problem: 'Households mix up laundry baskets.', problemTag: 'Hard to find', solution: 'Clip-on labels for sorting dry laundry by person or type.', useCase: 'Shared laundry routines', measure: 'Basket rim thickness', form: 'label' },
  { sku: 'NM-LAUN-03', name: 'Clothespin Sorting Dock', collection: 'Laundry', price: 399, status: 'Future', grams: null, problem: 'Pegs scatter and become difficult to locate.', problemTag: 'Clutter', solution: 'Freestanding compartment tray for pegs and clips.', useCase: 'Laundry utility area', measure: 'Peg dimensions and surface space', form: 'tray' },
  { sku: 'NM-LAUN-04', name: 'Laundry Bottle Base Tray', collection: 'Laundry', price: 599, status: 'Future', grams: null, problem: 'Drips leave residue under bottles.', problemTag: 'Wet-area mess', solution: 'Removable drip-catching tray sized to detergent bottles.', useCase: 'Laundry shelf; chemical compatibility needed', measure: 'Bottle footprint and available shelf width', form: 'tray' },
  { sku: 'NM-LAUN-05', name: 'Folded Cloth Divider', collection: 'Laundry', price: 499, status: 'Future', grams: null, problem: 'Small cloths collapse into mixed piles.', problemTag: 'Clutter', solution: 'Removable separators for shallow shelves of folded cloths.', useCase: 'Towels and cleaning cloths', measure: 'Shelf depth and folded cloth width', form: 'divider' },
  { sku: 'NM-ENTR-01', name: 'Key & Wallet Landing Tray', collection: 'Entryway', price: 599, status: 'Pilot', grams: null, problem: 'Keys and wallets are misplaced when leaving home.', problemTag: 'Hard to find', solution: 'Modular countertop tray sized to a narrow console.', useCase: 'Daily entryway routine', measure: 'Console width and depth', form: 'tray' },
  { sku: 'NM-ENTR-02', name: 'Shoe Care Station', collection: 'Entryway', price: 699, status: 'Future', grams: null, problem: 'Shoe brushes and accessories occupy awkward spaces.', problemTag: 'Clutter', solution: 'Separate pockets for brushes and shoe-care supplies.', useCase: 'Entryway shelf', measure: 'Shelf dimensions and tool sizes', form: 'tray' },
  { sku: 'NM-ENTR-03', name: 'Umbrella Drip Insert', collection: 'Entryway', price: 449, status: 'Future', grams: null, problem: 'Water pools under wet umbrellas.', problemTag: 'Wet-area mess', solution: 'Removable drip tray insert for an existing umbrella stand.', useCase: 'Existing umbrella container', measure: 'Stand interior diameter and depth', form: 'ring' },
  { sku: 'NM-ENTR-04', name: 'Mail & Document Sorter', collection: 'Entryway', price: 699, status: 'Future', grams: null, problem: 'Bills and receipts pile up unsorted.', problemTag: 'Clutter', solution: 'Slim dividers for envelopes and household documents.', useCase: 'Household paperwork', measure: 'Available surface and paper width', form: 'divider' },
  { sku: 'NM-ENTR-05', name: 'Door-Side Reminder Stand', collection: 'Entryway', price: 399, status: 'Future', grams: null, problem: 'Important reminders are missed on the way out.', problemTag: 'Hard to find', solution: 'Freestanding holder for reminder cards, without door attachment.', useCase: 'Daily routines', measure: 'Surface depth and card dimensions', form: 'stand' },
  { sku: 'NM-RENT-01', name: 'Shelf Edge Label Kit', collection: 'Renters', price: 299, status: 'Future', grams: null, problem: 'Shared shelves are hard to organise.', problemTag: 'Hard to find', solution: 'Removable clips for identifying storage areas.', useCase: 'Shared flats, PG rooms', measure: 'Shelf edge thickness', form: 'label' },
  { sku: 'NM-RENT-02', name: 'Removable Shelf Divider', collection: 'Renters', price: 599, status: 'Future', grams: null, problem: 'Standard shelf dividers are too large or permanent.', problemTag: 'Poor fit', solution: 'Low-load freestanding divider sized to an existing shelf.', useCase: 'Rental wardrobes', measure: 'Shelf depth and usable height', form: 'divider' },
  { sku: 'NM-RENT-03', name: 'Bedside Pocket Tray', collection: 'Renters', price: 699, status: 'Future', grams: null, problem: 'A small bedside table becomes crowded.', problemTag: 'Clutter', solution: 'Freestanding narrow tray sized to an existing bedside table.', useCase: 'Compact rental rooms', measure: 'Tabletop footprint', form: 'tray' },
  { sku: 'NM-RENT-04', name: 'Table Edge Cable Guide', collection: 'Renters', price: 399, status: 'Future', grams: null, problem: 'Cables slip from rented furniture.', problemTag: 'Cable mess', solution: 'Removable light-duty guide for low-voltage cables.', useCase: 'Temporary desks', measure: 'Edge thickness and cable diameter', form: 'clip' },
  { sku: 'NM-RENT-05', name: 'Non-adhesive Drawer Spacer', collection: 'Renters', price: 349, status: 'Future', grams: null, problem: 'Generic inserts slide inside oversized drawers.', problemTag: 'Poor fit', solution: 'Removable filler strips to stop loose organisers shifting.', useCase: 'Rental furniture', measure: 'Gap width and insert height', form: 'divider' },
  { sku: 'NM-EVER-01', name: 'Wide-Grip Pen Sleeve', collection: 'Everyday Ease', price: 349, status: 'Future', grams: null, problem: 'Slim pens can be uncomfortable to hold.', problemTag: 'Awkward grip', solution: 'Removable larger pen grip, sized to an existing pen.', useCase: 'Adult stationery comfort; not a medical device', measure: 'Pen barrel diameter and preferred grip size', form: 'ring' },
  { sku: 'NM-EVER-02', name: 'Large Zipper Pull Tab', collection: 'Everyday Ease', price: 299, status: 'Future', grams: null, problem: 'Small zipper pulls are difficult to pinch.', problemTag: 'Awkward grip', solution: 'Larger removable tab for compatible adult-use bags.', useCase: 'Adult bags, not children\'s clothing', measure: 'Existing zipper hole dimensions', form: 'label' },
  { sku: 'NM-EVER-03', name: 'Large-Print Label Stand', collection: 'Everyday Ease', price: 399, status: 'Future', grams: null, problem: 'Small labels are hard to read at a glance.', problemTag: 'Hard to find', solution: 'Freestanding card holders sized for readable printed labels.', useCase: 'Household labelling', measure: 'Card dimensions and available surface', form: 'stand' },
  { sku: 'NM-EVER-04', name: 'Remote Landing Dock', collection: 'Everyday Ease', price: 499, status: 'Future', grams: null, problem: 'Remotes repeatedly disappear into cushions.', problemTag: 'Hard to find', solution: 'Open tabletop rest sized to a remote\'s body.', useCase: 'Living room', measure: 'Remote length, width and thickness', form: 'tray' },
  { sku: 'NM-EVER-05', name: 'Page Holder Rest', collection: 'Everyday Ease', price: 399, status: 'Future', grams: null, problem: 'Books close while reading hands-free.', problemTag: 'Awkward grip', solution: 'Lightweight freestanding guide for holding an open book at a desk.', useCase: 'Adult reading at a desk', measure: 'Book width and page thickness', form: 'stand' },
  { sku: 'NM-TRAV-01', name: 'Luggage Cable Insert', collection: 'Travel', price: 499, status: 'Future', grams: null, problem: 'Cables and accessories tangle in travel pouches.', problemTag: 'Cable mess', solution: 'Compartment insert sized to an existing travel tech pouch.', useCase: 'Travel electronics, no charging enclosure', measure: 'Pouch interior and cable coil size', form: 'tray' },
  { sku: 'NM-TRAV-02', name: 'Toiletry Case Divider', collection: 'Travel', price: 449, status: 'Future', grams: null, problem: 'Small toiletries mix together in bags.', problemTag: 'Clutter', solution: 'Removable dividers for a dry, existing toiletries pouch.', useCase: 'Travel organisation', measure: 'Case internal dimensions', form: 'divider' },
  { sku: 'NM-TRAV-03', name: 'Luggage Tag Sleeve', collection: 'Travel', price: 299, status: 'Future', grams: null, problem: 'Tag sleeves wear out.', problemTag: 'Broken parts', solution: 'Custom-size reusable sleeve for a separate luggage tag.', useCase: 'Luggage identification', measure: 'Tag dimensions and attachment hole', form: 'label' },
  { sku: 'NM-TRAV-04', name: 'Eyewear Case Insert', collection: 'Travel', price: 449, status: 'Future', grams: null, problem: 'Glasses shift inside oversized cases.', problemTag: 'Poor fit', solution: 'Removable separator for an existing glasses case; soft liner required.', useCase: 'Travel eyewear', measure: 'Case and glasses dimensions', form: 'divider' },
  { sku: 'NM-TRAV-05', name: 'Packing Label Clips', collection: 'Travel', price: 299, status: 'Future', grams: null, problem: 'Identical packing cubes are hard to distinguish.', problemTag: 'Hard to find', solution: 'Reusable labels for compatible packing-cube zipper rings.', useCase: 'Adult travel packing', measure: 'Zipper ring opening', form: 'label' },
  { sku: 'NM-BALC-01', name: 'Plant Marker Set', collection: 'Balcony', price: 299, status: 'Future', grams: null, problem: 'Similar plants become difficult to identify.', problemTag: 'Hard to find', solution: 'Reusable markers sized to existing pots; weather testing required.', useCase: 'Apartment gardening', measure: 'Pot rim thickness and marker area', form: 'label' },
  { sku: 'NM-BALC-02', name: 'Seed Packet Sorter', collection: 'Balcony', price: 399, status: 'Future', grams: null, problem: 'Seed packets are lost in mixed drawers.', problemTag: 'Clutter', solution: 'Dry indoor storage organiser for seed envelopes.', useCase: 'Gardening supplies', measure: 'Envelope width and drawer dimensions', form: 'tray' },
  { sku: 'NM-BALC-03', name: 'Pot Saucer Spacer', collection: 'Balcony', price: 449, status: 'Future', grams: null, problem: 'Small pots shift within oversized saucers.', problemTag: 'Poor fit', solution: 'Removable locator insert for a stable, existing saucer, not load-bearing.', useCase: 'Existing tabletop pots', measure: 'Pot base and saucer inside diameter', form: 'ring' },
  { sku: 'NM-BALC-04', name: 'Plant Tool Tray', collection: 'Balcony', price: 599, status: 'Future', grams: null, problem: 'Small tools scatter across shelves.', problemTag: 'Clutter', solution: 'Custom footprint tray for lightweight gardening hand tools.', useCase: 'Balcony utility storage', measure: 'Tool and shelf measurements', form: 'tray' },
  { sku: 'NM-BALC-05', name: 'Garden Label Clip Kit', collection: 'Balcony', price: 349, status: 'Future', grams: null, problem: 'Labels get mixed up or fall away.', problemTag: 'Hard to find', solution: 'Weather-tested clips for non-load-bearing plant identification labels.', useCase: 'Container gardening', measure: 'Label dimensions and pot rim size', form: 'clip' },
  { sku: 'NM-LASE-01', method: 'laser', name: 'Ply Drawer Grid', collection: 'Cut & Slot', price: 899, problem: 'A big drawer costs too much to fill with small trays.', problemTag: 'Wasted space', solution: 'One interlocking ply grid cut to the whole drawer, at one price up to 600 mm.', useCase: 'Large kitchen and wardrobe drawers', measure: 'Inside width × depth × usable height', status: 'Future', grams: null, form: 'divider' },
  { sku: 'NM-LASE-02', method: 'laser', name: 'Cabinet Step Riser', collection: 'Cut & Slot', price: 799, problem: 'Jars at the back of a cabinet cannot be seen.', problemTag: 'Hard to find', solution: 'A stepped ply riser cut to the shelf, so the back row stands higher.', useCase: 'Closed jars and tins on an existing shelf', measure: 'Shelf width × depth × height to clear', status: 'Future', grams: null, form: 'steps' },
  { sku: 'NM-LASE-03', method: 'laser', name: 'Clear Shelf Divider', collection: 'Cut & Slot', price: 699, problem: 'Folded piles lean into each other.', problemTag: 'Clutter', solution: 'Slot-together clear acrylic uprights that stand on the shelf without screws.', useCase: 'Wardrobe and linen shelves', measure: 'Shelf depth and pile height', status: 'Future', grams: null, form: 'divider' },
  { sku: 'NM-LASE-04', method: 'laser', name: 'Door Nameplate', collection: 'Cut & Slot', price: 599, problem: 'Couriers and guests ring the wrong flat.', problemTag: 'Hard to find', solution: 'Engraved ply nameplate sized to your door, with removable mounting tape.', useCase: 'Flat and room doors', measure: 'Plate width × height; name and number', status: 'Future', grams: null, form: 'label' },
  { sku: 'NM-LASE-05', method: 'laser', name: 'Leaning Key & Mail Board', collection: 'Cut & Slot', price: 799, problem: 'Keys and post have no place, and the wall cannot be drilled.', problemTag: 'Clutter', solution: 'A ply board that leans on the wall, with slots for post and pegs for keys.', useCase: 'Rented hallways and consoles', measure: 'Free width × height on the console', status: 'Future', grams: null, form: 'board' },

  { sku: 'NM-STIT-01', method: 'stitch', name: 'Window Mosquito Mesh', collection: 'Stitched to Size', price: 999, problem: 'Ready-made nets leave a gap mosquitoes find.', problemTag: 'Poor fit', solution: 'Fine mesh hemmed to your frame, held by removable hook tape.', useCase: 'Openable windows up to 1.5 m', measure: 'Frame width × height', status: 'Future', grams: null, form: 'screen' },
  { sku: 'NM-STIT-02', method: 'stitch', name: 'Washing Machine Cover', collection: 'Stitched to Size', price: 899, problem: 'Balcony machines collect rain, dust and pigeon mess.', problemTag: 'Wet-area mess', solution: 'A water-resistant cover sewn to the machine, open at the back for pipes.', useCase: 'Machines on balconies, switched off', measure: 'Machine width × depth × height', status: 'Future', grams: null, form: 'cover' },
  { sku: 'NM-STIT-03', method: 'stitch', name: 'Mixer Grinder Cover', collection: 'Stitched to Size', price: 499, problem: 'Kitchen grease settles on appliances used once a day.', problemTag: 'Hard to clean', solution: 'A washable cover cut to the appliance and its tallest jar.', useCase: 'Unplugged, cooled countertop appliances', measure: 'Appliance width × depth × height', status: 'Future', grams: null, form: 'cover' },
  { sku: 'NM-STIT-04', method: 'stitch', name: 'Soft Shelf Bin', collection: 'Stitched to Size', price: 599, problem: 'Boxes are too tall, too wide or leave a gap.', problemTag: 'Wasted space', solution: 'A canvas bin with a board base, sewn to the shelf it slides into.', useCase: 'Open shelves and wardrobes', measure: 'Shelf width × depth × height', status: 'Future', grams: null, form: 'bin' },
  { sku: 'NM-STIT-05', method: 'stitch', name: 'Under-bed Storage Bag', collection: 'Stitched to Size', price: 899, problem: 'Bed clearance is always a little less than the box.', problemTag: 'Wasted space', solution: 'A low zipped bag made to the exact gap under your bed.', useCase: 'Quilts and off-season clothes', measure: 'Width × depth × clearance under the bed', status: 'Future', grams: null, form: 'bin' },

  { sku: 'NM-LABL-01', method: 'vinyl', name: 'Pantry Label Set', collection: 'Labels & Liners', price: 299, problem: 'White powders in identical jars look the same.', problemTag: 'Hard to find', solution: 'Twelve wipeable labels in your words and language, sized to your jars.', useCase: 'Dry storage jars', measure: 'Label width × height; words to print', status: 'Future', grams: null, form: 'label' },
  { sku: 'NM-LABL-02', method: 'vinyl', name: 'Cut-to-fit Drawer Liner', collection: 'Labels & Liners', price: 499, problem: 'Liner rolls never match the drawer and curl at the edge.', problemTag: 'Hard to clean', solution: 'A non-slip liner cut to the drawer, ready to drop in.', useCase: 'Kitchen, tool and wardrobe drawers', measure: 'Inside width × depth', status: 'Future', grams: null, form: 'sheet' },
  { sku: 'NM-LABL-03', method: 'vinyl', name: 'Fridge Shelf Mat', collection: 'Labels & Liners', price: 549, problem: 'Spills run under the shelf and set hard.', problemTag: 'Hard to clean', solution: 'A lift-out mat cut to the shelf. Rinse it, put it back.', useCase: 'Fridge shelves, packed food only', measure: 'Shelf width × depth', status: 'Future', grams: null, form: 'sheet' },
  { sku: 'NM-LABL-04', method: 'vinyl', name: 'Switchboard Label Set', collection: 'Labels & Liners', price: 299, problem: 'Nobody remembers which switch is the geyser.', problemTag: 'Hard to find', solution: 'Small clear-backed labels in the words your home uses.', useCase: 'Outside face of switch plates', measure: 'Switch width × height; words to print', status: 'Future', grams: null, form: 'label' },
  { sku: 'NM-LABL-05', method: 'vinyl', name: 'Frosted Window Film', collection: 'Labels & Liners', price: 799, problem: 'A bathroom or street-facing window has no privacy.', problemTag: 'Poor fit', solution: 'Frosted film cut to the glass, removable at the end of a lease.', useCase: 'Smooth, flat glass', measure: 'Glass width × height', status: 'Future', grams: null, form: 'screen' },

  { sku: 'NM-PRNT-01', method: 'press', name: 'Desk Mat to Size', collection: 'Printed & Pressed', price: 799, problem: 'Standard desk mats hang over a small desk.', problemTag: 'Poor fit', solution: 'A printed soft-top mat cut to your desk, not a gamer\'s.', useCase: 'Study and work-from-home desks', measure: 'Free desk width × depth', status: 'Future', grams: null, form: 'sheet' },
  { sku: 'NM-PRNT-02', method: 'press', name: 'Threshold Mat', collection: 'Printed & Pressed', price: 899, problem: 'Doormats block the door or leave bare floor.', problemTag: 'Poor fit', solution: 'A thin printed mat made to the doorway and the gap under the door.', useCase: 'Indoor side of a door', measure: 'Doorway width × depth', status: 'Future', grams: null, form: 'sheet' },
  { sku: 'NM-PRNT-03', method: 'press', name: 'Table Runner to Length', collection: 'Printed & Pressed', price: 699, problem: 'Runners come for tables you do not own.', problemTag: 'Poor fit', solution: 'A washable printed runner hemmed to your table length.', useCase: 'Dining and console tables', measure: 'Runner length × width', status: 'Future', grams: null, form: 'sheet' },
  { sku: 'NM-PRNT-04', method: 'press', name: 'Bench Cushion Cover', collection: 'Printed & Pressed', price: 899, problem: 'A window seat or bench is never a standard cushion size.', problemTag: 'Poor fit', solution: 'A zipped, washable printed cover for the cushion you already have.', useCase: 'Benches, window seats, diwans', measure: 'Cushion width × depth × thickness', status: 'Future', grams: null, form: 'cover' },
  { sku: 'NM-PRNT-05', method: 'press', name: 'Household Routine Chart', collection: 'Printed & Pressed', price: 499, problem: 'Chores and cook days are agreed and then forgotten.', problemTag: 'Hard to find', solution: 'A wipeable printed cloth chart with your names and tasks.', useCase: 'Fridge door or shared-flat wall', measure: 'Chart width × height; names and tasks', status: 'Future', grams: null, form: 'label' },

  { sku: 'NM-CAST-01', method: 'cast', name: 'Sill Planter', collection: 'Cast & Poured', price: 799, problem: 'Pots are too deep for a narrow window sill.', problemTag: 'Poor fit', solution: 'A slim sealed planter cast to the sill, with a drip tray.', useCase: 'Herbs and succulents, indoors', measure: 'Sill width × depth × height', status: 'Future', grams: null, form: 'planter' },
  { sku: 'NM-CAST-02', method: 'cast', name: 'Draining Soap Dish', collection: 'Cast & Poured', price: 399, problem: 'Soap turns to paste in a flat dish.', problemTag: 'Wet-area mess', solution: 'A sealed ridged dish cast to the ledge it stands on.', useCase: 'Basin and shower ledges', measure: 'Ledge width × depth', status: 'Future', grams: null, form: 'tray' },
  { sku: 'NM-CAST-03', method: 'cast', name: 'Pen & Pin Tray', collection: 'Cast & Poured', price: 499, problem: 'Small desk things spread across the surface.', problemTag: 'Clutter', solution: 'A heavy tray that stays put, sized to the strip behind your keyboard.', useCase: 'Work desks and dressing tables', measure: 'Free width × depth', status: 'Future', grams: null, form: 'tray' },
  { sku: 'NM-CAST-04', method: 'cast', name: 'Coaster Set for Your Cups', collection: 'Cast & Poured', price: 449, problem: 'Wide mugs and steel tumblers drip off small coasters.', problemTag: 'Wet-area mess', solution: 'Four sealed coasters with a lip, sized to your widest cup.', useCase: 'Tea, coffee and cold glasses', measure: 'Widest cup base', status: 'Future', grams: null, form: 'ring' },
  { sku: 'NM-CAST-05', method: 'cast', name: 'Weighted Bookend Pair', collection: 'Cast & Poured', price: 699, problem: 'Light bookends slide as soon as a book is taken out.', problemTag: 'Clutter', solution: 'Two heavy cast bookends with felt feet, sized to the shelf.', useCase: 'Book and file shelves', measure: 'Shelf depth and book height', status: 'Future', grams: null, form: 'bookend' }
];

export const collections = ['Kitchen', 'Bath', 'Work', 'Wardrobe', 'Clean', 'Repair', 'Laundry', 'Entryway', 'Renters', 'Everyday Ease', 'Travel', 'Balcony', 'Cut & Slot', 'Stitched to Size', 'Labels & Liners', 'Printed & Pressed', 'Cast & Poured'];

export const problemTags = ['Wasted space', 'Poor fit', 'Clutter', 'Wet-area mess', 'Cable mess', 'Hard to find', 'Hard to clean', 'Broken parts', 'Awkward grip'];

/* Customer segments, carried from the concept deck. All three are hypotheses
 * until interviews happen; the deck says so on every row. */
export const segments = [
  { name: 'Apartment households with fitted kitchens', role: 'Primary', job: 'Reclaim usable space without replacing cabinetry', trigger: 'A drawer or cabinet that wastes space', kind: 'hypothesis' },
  { name: 'Renters who cannot modify furniture', role: 'Secondary', job: 'Fit removable accessories to the current home', trigger: 'Moving in, or a landlord-owned kitchen that cannot be drilled', kind: 'hypothesis' },
  { name: 'Interior designers and modular-kitchen installers', role: 'Channel partner', job: 'Complete an installation with exact-fit accessories', trigger: 'Handover gaps and client complaints about fit', kind: 'hypothesis' }
];

export const competitors = [
  { name: 'LayerBit', offer: 'Online custom bento tray', edge: 'Unified modular system plus fit verification', kind: 'hypothesis' },
  { name: 'Micah Craft', offer: 'Custom drawer sizes ordered over WhatsApp', edge: 'Self-service configuration and a predictable price', kind: 'hypothesis' },
  { name: 'MakeLab', offer: 'Made-to-order modular organisers', edge: 'Fit assurance and a reusable module ecosystem', kind: 'hypothesis' },
  { name: 'Generic retail', offer: 'Low-price fixed sizes', edge: 'Only compete where exact fit measurably matters', kind: 'hypothesis' }
];

/* Market sizing, kept as arithmetic on stated assumptions. No TAM figure is
 * asserted because none has been measured. */
export const market = {
  households: 100000,
  purchaseRatePct: 5,
  aov: 999,
  note: 'Illustrative arithmetic, not a measured market or a forecast. Basket value is the top SKU price, ₹999, at one unit per order. Replace household reach with channel data before using it.',
  kind: 'assumption'
};

export const manufacturing = {
  process: ['Order review', 'Parametric CAD generation', 'Slice and batch', 'Print and inspect', 'Pack and track'],
  materials: [
    { name: 'PLA', use: 'Dry indoor organisers', limit: 'Softens in a hot car or above ~55°C; not for wet or hot use', kind: 'assumption' },
    { name: 'PETG', use: 'Bathroom and kitchen-adjacent parts', limit: 'Better moisture and temperature tolerance; food contact not claimed', kind: 'assumption' },
    { name: 'TPU', use: 'Grip and soft-touch inserts', limit: 'Slower to print, higher cost per gram', kind: 'assumption' }
  ],
  quality: ['Dimensional gauge check against the ordered dimensions', 'Assembly and interlock check', 'Edge finish and burr inspection', 'Warping and layer adhesion check', 'Packaging and label check'],
  missing: ['No supplier quotation on file', 'No measured slicer time per SKU', 'No failure-rate data from a production batch', 'No material safety documentation for the chosen filaments'],
  sourcing: [
    { item: 'Filament', status: 'Commodity, multiple local suppliers', kind: 'assumption' },
    { item: 'Printers', status: 'Owned FDM, ₹30,000 planning capex', kind: 'assumption' },
    { item: 'Packaging', status: 'Not sourced; ₹35/order allowance', kind: 'assumption' },
    { item: 'Outsourced printing', status: '₹5–10/g benchmark before shipping; not scalable at launch volumes', kind: 'estimate' }
  ]
};

export const logistics = {
  forward: [
    { zone: 'Metro', days: '2–4', cost: 55, kind: 'estimate' },
    { zone: 'Tier 2', days: '3–6', cost: 70, kind: 'estimate' },
    { zone: 'Rest of India', days: '5–8', cost: 90, kind: 'estimate' }
  ],
  cod: 'Available in serviceable pincodes only; cash orders come back undelivered several times more often than prepaid ones.',
  couriers: { status: 'missing', note: 'No courier contract or zone rate card on file. Rates above are planning allowances.' }
};

export const pricing = {
  anchor: { price: 999, kind: 'assumption', note: 'No MRP exists for any SKU, so no struck-through anchor price is shown anywhere. The selling price stands alone.' },
  coupons: [
    { code: 'FIRST10', rule: '10% off the first order, max ₹150, prepaid only', kind: 'proposed' },
    { code: 'BUNDLE2', rule: 'Two or more items: 8% off the lower-priced item', kind: 'proposed' },
    { code: 'SHIP499', rule: 'Free shipping above ₹499', kind: 'proposed' }
  ],
  stacking: 'One code per order. No code stacks with another code, and there is no automatic discount.',
  cod: 'COD allowed up to ₹2,000 order value in serviceable pincodes, with a ₹35 handling fee; refused above that.',
  gifts: { status: 'not planned', note: 'Gift cards are deferred until there is a repeat customer base to spend them.' }
};

export const marketing = {
  channels: [
    { channel: 'Meta and Instagram', job: 'Show the before/after fit problem', cac: 220, kind: 'assumption' },
    { channel: 'Google high-intent search', job: 'Catch unusual drawer and cabinet measurements', cac: 180, kind: 'assumption' },
    { channel: 'Creator and home-organising content', job: 'Demonstrate the measuring flow', cac: 200, kind: 'assumption' },
    { channel: 'Designer and installer referrals', job: 'Batch orders with a fit guarantee', cac: 90, kind: 'assumption' },
    { channel: 'Repeat and referral', job: 'Second-order attach rate', cac: 40, kind: 'assumption' }
  ],
  missing: ['No campaign has run', 'No landing-page conversion data', 'No creative testing results']
};

export const channelsData = [
  { name: 'Own D2C site', role: 'Primary: full price, full data', kind: 'assumption' },
  { name: 'Marketplace', role: 'Demand discovery at a 15% + ₹25 fee allowance', kind: 'assumption' },
  { name: 'Designer / installer', role: 'Batch orders at an assumed 80% realisation', kind: 'assumption' }
];

export const risks = [
  { risk: 'Product people like but will not pay for', severity: 'Existential', mitigation: 'Paid pilot before any equipment spend; refundable preorders only if fulfilment is feasible', kind: 'hypothesis' },
  { risk: 'Price competition from fixed-size retail', severity: 'High', mitigation: 'Sell only where fit adds measurable value; test willingness to pay per SKU', kind: 'hypothesis' },
  { risk: 'Mis-measurement by the customer', severity: 'High', mitigation: 'Guided dimensions, tolerance bands, pre-print review, explicit fit guarantee', kind: 'hypothesis' },
  { risk: 'Cash orders refused at the door', severity: 'High', mitigation: 'Part payment on cash orders, confirm before making, prepaid only where refusals repeat', kind: 'hypothesis' },
  { risk: 'Throughput slower than promised', severity: 'Medium', mitigation: 'Measured slicer times, standardised modules, capacity-gated delivery promises', kind: 'hypothesis' },
  { risk: 'Quality and compliance', severity: 'High', mitigation: 'Material temperature limits, physical QA, consumer-law and tax review before launch', kind: 'missing' },
  { risk: 'Copyability', severity: 'Medium', mitigation: 'Verified fit templates, service experience, partner relationships', kind: 'hypothesis' },
  { risk: 'Environmental claims', severity: 'Medium', mitigation: 'Track scrap and packaging; make no sustainability claim that is not measured', kind: 'hypothesis' }
];

export const roadmap = [
  { phase: 'Week 1', items: ['30 household interviews', 'Observe real drawers and cabinets', 'Collect measurements and current alternative spend'], kind: 'planned' },
  { phase: 'Week 2', items: ['CAD the ten pilot SKUs', 'Print small batches', 'Test fit in 10 homes', 'Get three manufacturing quotes'], kind: 'planned' },
  { phase: 'Weeks 3–4', items: ['Transparent paid pilot, 30–50 orders', 'Collect SKU-level true cost and fit feedback', 'Cap spend at ₹15,000–25,000'], kind: 'planned' },
  { phase: 'Decision', items: ['Invest, iterate or stop against the gates below'], kind: 'planned' }
];

export const decisionGates = [
  { metric: 'Paid demand', threshold: '≥ 30 non-friend orders', kind: 'target' },
  { metric: 'First-time fit', threshold: '≥ 95%, with reprints tracked', kind: 'target' },
  { metric: 'Contribution at repeatable cost', threshold: '≥ 30% of ex-GST net sales', kind: 'target' },
  { metric: 'Blended acquisition cost', threshold: '≤ ₹200', kind: 'target' },
  { metric: 'Reprint and return rate', threshold: '≤ 5%', kind: 'target' },
  { metric: 'Product breadth', threshold: '≥ 3 SKUs with paid demand', kind: 'target' }
];

export const sources = [
  { label: '3D printing cost and pricing guide (cost structure benchmark)', url: 'https://3dbuyersguide.com/business/pricing-your-3d-prints/' },
  { label: '3D printing materials reference (material behaviour)', url: 'https://epicenter3d.com/materials/' }
];

export const actuals = {
  orders: 0,
  revenue: 0,
  customers: 0,
  returns: 0,
  adSpend: 0,
  note: 'No trading has happened. Every figure in this workspace is an assumption, an estimate or a target, and is labelled as such.'
};
