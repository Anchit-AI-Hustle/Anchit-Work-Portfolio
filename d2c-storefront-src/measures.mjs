/* What each design has to be told, in order.
 *
 * "role label default min-max" in millimetres, separated by semicolons. Roles
 * w, d and h drive the live model; x is a number the model does not draw; t is
 * free text. Defaults only seed the preview, and the page says so.
 */
const M = {
  'NM-KITC-01': 'w Inside width 240 80-900; d Inside depth 240 80-600; h Usable height 60 25-150',
  'NM-KITC-02': 'h Shelf thickness 18 6-40; w Usable lip 30 10-80',
  'NM-KITC-03': 'w Drawer width 240 100-900; d Drawer depth 240 100-600; x Lid or board thickness 15 2-40',
  'NM-KITC-04': 'x Jar diameter 50 25-110; w Drawer width 240 100-900; d Drawer depth 240 100-600',
  'NM-KITC-05': 'x Lid thickness 8 2-30; h Lid diameter 110 50-220; w Drawer width 240 100-900; d Drawer depth 160 80-600',
  'NM-BATH-01': 'w Free counter width 220 80-600; d Free counter depth 120 50-400; h Clearance under fittings 60 20-300',
  'NM-BATH-02': 'x Handle diameter 16 6-40; w Space for the stand 120 50-300',
  'NM-BATH-03': 'x Handle width 18 6-50; w Resting width 90 40-250; d Resting depth 80 40-200',
  'NM-BATH-04': 'w Shelf inside width 240 100-800; d Shelf inside depth 120 60-400; h Divider height 80 30-250',
  'NM-BATH-05': 'x Widest bottle base 65 30-120; w Free counter width 240 80-600',
  'NM-WORK-01': 'x Thickest cable 6 2-15; w Routing length 200 50-600',
  'NM-WORK-02': 'w Drawer width 240 100-900; d Drawer depth 240 100-600; h Usable height 45 20-120',
  'NM-WORK-03': 'x Headband width 40 15-80; h Height to clear 220 150-300',
  'NM-WORK-04': 'x Phone plus case thickness 12 6-25; w Phone width 78 55-180',
  'NM-WORK-05': 'x Thickest cable 6 2-15; w Resting width 90 40-200; d Resting depth 50 25-120',
  'NM-WARD-01': 'w Drawer width 250 100-900; d Drawer depth 240 100-600; h Usable height 70 25-150',
  'NM-WARD-02': 'w Drawer width 240 100-900; d Drawer depth 240 100-600; h Usable height 80 30-200',
  'NM-WARD-03': 'x Widest glasses 150 110-180; w Drawer width 240 120-900; h Drawer height 60 40-150',
  'NM-WARD-04': 'h Bin rim thickness 4 1-20; w Label width 70 40-150',
  'NM-WARD-05': 'x Buckle width 45 20-90; w Drawer width 240 100-900; h Drawer height 70 30-150',
  'NM-CLEA-01': 'w Track width 22 8-60; h Track depth 25 8-60',
  'NM-CLEA-02': 't Vacuum model; x Hose outer diameter 35 20-60; w Tool inner diameter 32 20-60',
  'NM-CLEA-03': 't Vacuum model; x Hose outer diameter 35 20-60; h Gap to reach into 15 8-40',
  'NM-CLEA-04': 'w Cloth width 220 100-400; t Surface to clean',
  'NM-CLEA-05': 'x Brush insert size 12 5-30; w Gap width 15 5-40',
  'NM-REPA-01': 'w Profile outside width 25 10-80; d Profile outside depth 25 10-80; x Wall thickness 1.5 0.5-5',
  'NM-REPA-02': 't Remote brand and model; w Cover width 42 25-80; d Cover length 70 30-150',
  'NM-REPA-03': 'w Fitting width 60 30-150; h Fitting height 25 12-60',
  'NM-REPA-04': 't Item brand and model; w Part width 60 10-240; d Part length 90 10-240',
  'NM-REPA-05': 'w Knob outside diameter 32 12-90; h Knob height 18 6-60',
  'NM-LAUN-01': 'w Tray width 240 100-600; d Tray depth 200 80-450',
  'NM-LAUN-02': 'h Basket rim thickness 5 1-25; w Label width 80 40-150',
  'NM-LAUN-03': 'x Peg length 75 40-110; w Free surface width 200 80-500; d Free surface depth 120 60-300',
  'NM-LAUN-04': 'x Bottle base width 120 50-220; w Shelf width available 240 80-600; d Shelf depth available 160 80-400',
  'NM-LAUN-05': 'd Shelf depth 240 120-450; w Folded cloth width 180 80-450',
  'NM-ENTR-01': 'w Console width free 240 80-600; d Console depth free 140 60-400',
  'NM-ENTR-02': 'w Shelf width 240 100-600; d Shelf depth 160 80-400; x Longest brush 180 80-260',
  'NM-ENTR-03': 'w Stand inside diameter 180 80-300; h Tray depth 25 10-60',
  'NM-ENTR-04': 'w Free surface width 240 100-500; x Widest paper 220 100-330',
  'NM-ENTR-05': 'd Surface depth 60 30-200; w Card width 100 50-210',
  'NM-RENT-01': 'h Shelf edge thickness 18 4-50; w Label width 80 40-150',
  'NM-RENT-02': 'd Shelf depth 240 120-450; h Usable height 200 80-240',
  'NM-RENT-03': 'w Tabletop width free 200 80-450; d Tabletop depth free 140 60-400',
  'NM-RENT-04': 'h Table edge thickness 20 5-60; x Cable diameter 6 2-15',
  'NM-RENT-05': 'w Gap width 30 5-150; h Insert height 50 15-120',
  'NM-EVER-01': 'x Pen barrel diameter 8 5-14; w Grip size you like 18 12-35',
  'NM-EVER-02': 'x Zip hole width 4 1.5-10; w Tab width 20 12-45',
  'NM-EVER-03': 'w Card width 120 60-210; d Surface depth free 60 30-200',
  'NM-EVER-04': 'w Remote length 180 90-260; d Remote width 45 25-80; h Remote thickness 20 8-45',
  'NM-EVER-05': 'w Open book width 300 150-450; x Page block thickness 25 3-70',
  'NM-TRAV-01': 'w Pouch inside width 200 80-300; d Pouch inside depth 120 50-220; x Widest cable coil 70 30-120',
  'NM-TRAV-02': 'w Case inside width 220 80-300; d Case inside depth 120 50-220; h Case inside height 80 30-150',
  'NM-TRAV-03': 'w Tag width 60 30-120; h Tag height 100 40-160; x Attachment hole 5 3-15',
  'NM-TRAV-04': 'w Case inside width 160 120-200; d Case inside depth 60 40-100; x Widest glasses 145 110-180',
  'NM-TRAV-05': 'x Zip ring opening 6 2-20; w Label width 45 25-90',
  'NM-BALC-01': 'h Pot rim thickness 6 2-30; w Marker width 60 30-120',
  'NM-BALC-02': 'x Envelope width 90 50-150; w Drawer width 240 100-600; d Drawer depth 200 100-450',
  'NM-BALC-03': 'x Pot base diameter 100 40-220; w Saucer inside diameter 160 60-300',
  'NM-BALC-04': 'x Longest tool 220 80-260; w Shelf width 240 100-600; d Shelf depth 160 80-400',
  'NM-BALC-05': 'w Label width 60 30-120; h Pot rim thickness 6 2-30',
  'NM-LASE-01': 'w Inside width 450 150-600; d Inside depth 450 150-600; h Usable height 70 25-150',
  'NM-LASE-02': 'w Shelf width 400 150-600; d Shelf depth 280 120-450; h Height to clear 150 60-250',
  'NM-LASE-03': 'd Shelf depth 350 150-450; h Pile height 220 80-300; w Shelf width 500 150-600',
  'NM-LASE-04': 'w Plate width 220 80-400; h Plate height 110 50-300; t Name and number',
  'NM-LASE-05': 'w Free width 300 150-450; h Free height 380 200-600',
  'NM-STIT-01': 'w Frame width 900 200-1500; h Frame height 1200 200-1500',
  'NM-STIT-02': 'w Machine width 600 400-750; d Machine depth 600 400-750; h Machine height 900 700-1200',
  'NM-STIT-03': 'w Appliance width 200 100-400; d Appliance depth 250 100-400; h Appliance height 420 150-550',
  'NM-STIT-04': 'w Shelf width 300 120-450; d Shelf depth 300 120-450; h Shelf height 250 80-400',
  'NM-STIT-05': 'w Bag width 800 300-1000; d Bag depth 500 300-700; h Clearance under the bed 160 80-300',
  'NM-LABL-01': 'w Label width 60 20-120; h Label height 25 10-80; t Words to print',
  'NM-LABL-02': 'w Inside width 450 100-600; d Inside depth 500 100-900',
  'NM-LABL-03': 'w Shelf width 480 150-600; d Shelf depth 320 100-600',
  'NM-LABL-04': 'w Switch width 22 10-60; h Label height 10 5-40; t Words to print',
  'NM-LABL-05': 'w Glass width 550 100-600; h Glass height 900 100-1200',
  'NM-PRNT-01': 'w Free desk width 700 200-900; d Free desk depth 350 150-450',
  'NM-PRNT-02': 'w Doorway width 750 300-1000; d Mat depth 450 200-600',
  'NM-PRNT-03': 'w Runner length 1200 400-1800; d Runner width 330 150-450',
  'NM-PRNT-04': 'w Cushion width 900 300-1200; d Cushion depth 450 200-600; h Cushion thickness 60 20-120',
  'NM-PRNT-05': 'w Chart width 300 150-450; h Chart height 420 200-600; t Names and tasks',
  'NM-CAST-01': 'w Sill width 300 120-400; d Sill depth 100 60-180; h Planter height 110 60-160',
  'NM-CAST-02': 'w Ledge width 120 80-200; d Ledge depth 85 55-150',
  'NM-CAST-03': 'w Free width 240 100-300; d Free depth 90 50-180',
  'NM-CAST-04': 'w Widest cup base 80 50-120',
  'NM-CAST-05': 'd Shelf depth 200 100-300; h Book height 220 120-320'
};

export function fieldsFor(sku) {
  const spec = M[sku];
  if (!spec) throw new Error('No measurements defined for ' + sku);
  return spec.split(';').map((part) => {
    const s = part.trim();
    if (s[0] === 't') return { type: 'text', role: 't', label: s.slice(2).trim() };
    const m = s.match(/^([wdhx]) (.+) ([\d.]+) ([\d.]+)-([\d.]+)$/);
    if (!m) throw new Error('Bad measurement spec for ' + sku + ': ' + s);
    return { type: 'mm', role: m[1], label: m[2], def: Number(m[3]), min: Number(m[4]), max: Number(m[5]) };
  });
}
