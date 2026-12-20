/* NOOKMORPH storefront data.
 *
 * The product catalogue is the same 60 concepts the business workspace uses:
 * one source of truth, imported rather than copied, so a price changed in one
 * place cannot drift from the other.
 *
 * NOTHING HERE IS A PHOTOGRAPH. Every SKU has zero photographs on file, which
 * is why each product image is a dimensioned technical drawing generated from
 * that SKU's measurement spec. The `photos` array is the slot real photography
 * drops into later: the moment a SKU has an entry there, the page renders the
 * photo instead of the drawing, with no other change.
 */
import { catalogue as deckCatalogue, collections as deckCollections, problemTags as deckProblemTags } from '../d2c-business-deck/data.mjs';

export const brand = {
  name: 'NOOKMORPH',
  wordmark: ['nook', 'morph.'],
  tagline: 'Make room for better.',
  description: 'Made-to-fit home organisers, printed to the measurements you send. A concept storefront: designs are proposed, not yet manufactured.',
  palette: { ink: '#203b32', paper: '#fbf8f0', lime: '#d6e9ad', green: '#23483b', clay: '#d5a18d', line: '#d9ded1', muted: '#5c6b60' },
  contact: { email: 'hello@nookmorph.in', hours: 'Monday to Saturday, 10:00 to 18:00 IST' },
  legal: {
    entity: 'NOOKMORPH (concept business, not yet incorporated)',
    grievanceOfficer: 'To be appointed before launch. Grievance contact will be published here.',
    address: 'Not yet operating from a premises. No returns address exists until manufacturing is set up.'
  }
};

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Dimension labels are read out of the measurement sentence the concept work
 * already carries, e.g. "Inside width × depth × usable height" becomes
 * W / D / H callouts. No number is invented: the drawing shows which
 * measurements the customer supplies, not a size we have decided for them. */
function dimensionsFrom(measure) {
  const parts = String(measure || '')
    .replace(/^Measure:\s*/i, '')
    .split(/[;×,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const labels = parts.map((p) => p.replace(/\band\b/gi, '').replace(/\s+/g, ' ').trim());
  return labels.slice(0, 4);
}

const FORM_META = {
  tray: { family: 'Tray', inSitu: 'drawer', views: ['plan', 'front', 'iso'] },
  divider: { family: 'Divider', inSitu: 'drawer', views: ['plan', 'front', 'iso'] },
  clip: { family: 'Clip', inSitu: 'shelf', views: ['front', 'side', 'iso'] },
  ring: { family: 'Ring', inSitu: 'shelf', views: ['plan', 'front', 'iso'] },
  stand: { family: 'Stand', inSitu: 'surface', views: ['front', 'side', 'iso'] },
  label: { family: 'Label', inSitu: 'shelf', views: ['plan', 'front', 'iso'] },
  cap: { family: 'Cap', inSitu: 'surface', views: ['front', 'side', 'iso'] },
  brush: { family: 'Brush tool', inSitu: 'track', views: ['front', 'side', 'iso'] },
  nozzle: { family: 'Nozzle', inSitu: 'surface', views: ['front', 'side', 'iso'] }
};

export const products = deckCatalogue.map((p) => {
  const meta = FORM_META[p.form] || FORM_META.tray;
  return {
    sku: p.sku,
    slug: slugify(p.name),
    name: p.name,
    collection: p.collection,
    collectionSlug: slugify(p.collection),
    status: p.status,
    price: p.price,
    /* No MRP: the concept work never set one for any SKU, and a struck-through
       price that was never charged would be a fabricated discount. */
    mrp: null,
    problem: p.problem,
    problemTag: p.problemTag,
    problemSlug: slugify(p.problemTag),
    solution: p.solution,
    useCase: p.useCase,
    measure: p.measure,
    measureLabels: dimensionsFrom(p.measure),
    grams: p.grams,
    form: p.form,
    formFamily: meta.family,
    inSitu: meta.inSitu,
    views: meta.views,
    /* Photography slot. Empty on purpose: there is no photograph of any SKU,
       because no SKU has been manufactured yet. A future entry is
       { src, alt, width, height, credit } and the page switches over on its own. */
    photos: [],
    benefits: [
      p.solution,
      'Made to the measurements you send, not to an average size',
      'Removable, rearrangeable modules so one order can be reconfigured'
    ],
    contents: ['Printed module set sized to your measurements', 'Fitting guide with your dimension record', 'Spare connector clips'],
    specs: {
      material: 'PLA for dry indoor use; PETG proposed for damp areas. Material is confirmed before production, never assumed.',
      finish: 'Matte as-printed finish. Layer lines are visible and are part of the finish.',
      weight: p.grams ? 'About ' + p.grams + ' g of printed material at the target mass' : 'Not yet estimated: this concept has no mass target',
      dimensions: p.measure,
      care: 'Wipe with a damp cloth. Not dishwasher safe. Keep out of direct sun and away from heat above 55°C.',
      limits: 'Not load-bearing. Not for food contact, hot surfaces, electrical parts or use by children.'
    }
  };
});

export const collections = deckCollections.map((name) => {
  const items = products.filter((p) => p.collection === name);
  return {
    name,
    slug: slugify(name),
    count: items.length,
    pilot: items.filter((p) => p.status === 'Pilot').length,
    from: Math.min.apply(null, items.map((p) => p.price)),
    problems: [...new Set(items.map((p) => p.problemTag))],
    blurb: collectionBlurb(name)
  };
});

function collectionBlurb(name) {
  const blurbs = {
    Kitchen: 'Drawers that waste space, lids that fall over, spices that slide. Measured once, made to fit.',
    Bath: 'Vanity counters and shelves where everything ends up wet, crowded or on the floor.',
    Work: 'Desk cables, shallow stationery drawers and a phone that never sits in a generic stand.',
    Wardrobe: 'Watches, belts, glasses and scarves that end up in one pile in one drawer.',
    Clean: 'Window tracks, sofa gaps and vacuum fittings that never match what you own.',
    Repair: 'Caps, covers and trims that go missing and are never sold as spares.',
    Laundry: 'Pegs that scatter, baskets that look identical, bottles that drip.',
    Entryway: 'Keys, post and umbrellas that pile up by the door and never have a place.',
    Renters: 'Fixes that cannot use a drill, a screw or a permanent adhesive.',
    'Everyday Ease': 'Small grips and rests that make an everyday object easier to hold or park.',
    Travel: 'Pouches and cases where small things tangle and shift in transit.',
    Balcony: 'Pots, saucers and seed packets that shift, tip or get lost.'
  };
  return blurbs[name] || 'Made to fit the measurements you send.';
}

export const problemTags = deckProblemTags.map((t) => ({ name: t, slug: slugify(t) }));

export const policies = {
  shipping: {
    title: 'Shipping and delivery',
    body: [
      'Every order is made to the measurements you send, so nothing is dispatched the same day. The current plan is 5 to 9 working days from measurement confirmation to dispatch, then 2 to 8 days in transit depending on your zone.',
      'Delivery estimates shown at checkout are estimates from your pincode zone, not a courier commitment. No courier contract is in place yet.',
      'Free shipping above ₹499. Below that, a flat ₹59 applies.',
      'COD is offered up to ₹2,000 in serviceable pincodes, with a ₹35 handling fee.'
    ]
  },
  returns: {
    title: 'Returns and fit guarantee',
    body: [
      'If a printed part does not fit the measurements you supplied, and the measurements match your order record, we reprint it at our cost. That is the fit guarantee and it is the point of the brand.',
      'Unused items can be returned within 7 days of delivery in original packaging for a refund, minus the forward shipping cost.',
      'A fit failure caused by a measurement you entered differently from the actual space is not covered by the fit guarantee, but we will reprint at cost if you send corrected measurements.',
      'Nothing can be returned yet, because nothing has been manufactured. These are the terms proposed for launch.'
    ]
  },
  refund: {
    title: 'Refunds',
    body: [
      'Refunds go back to the original payment method within 5 working days of inspection.',
      'COD orders are refunded by bank transfer only. We collect account details once, at the time of the refund.',
      'A refund can only follow a payment that exists. While payments are not open, no order can be paid for, so there is nothing to refund; once they are open, a refund follows the payment gateway\'s own record.'
    ]
  },
  privacy: {
    title: 'Privacy',
    body: [
      'This storefront stores your cart, wishlist and checkout draft in your own browser. When you place an order, the name, email, phone, delivery address, measurements and items you entered are sent to our own server and stored with that order so it can be reviewed and produced. Nothing else leaves your browser.',
      'No analytics, advertising or tracking script runs on this site.',
      'Measurements are stored with the order they belong to and used only to produce it. Measurement records are kept apart from any marketing data.',
      'This is a concept storefront. No account is created on this site: the only personal data held is what an order carries, and a checkout draft never leaves your browser until you place the order.'
    ]
  },
  terms: {
    title: 'Terms of use',
    body: [
      'This is a concept storefront for a proposed business. Products are designs, not manufactured goods. An order can be placed and paid for only while payments are open, and nothing is manufactured or shipped yet.',
      'Prices are proposed retail prices, shown inclusive of GST at 18%. No GST registration exists yet and no invoice can be issued.',
      'Drawings on this site are concept drawings generated from each product\'s measurement spec. They are not photographs of a manufactured product.',
      'Nothing here is a medical device, a safety product or a load-bearing component.'
    ]
  },
  grievance: {
    title: 'Grievance redressal',
    body: [
      'A grievance officer will be appointed before launch, as required for an Indian e-commerce entity, with a named contact and a response window of 48 hours.',
      'Until then, the concept contact is ' + brand.contact.email + '. A complaint can only concern an order that exists, and an order exists only once its payment has been confirmed.',
      'The published policy will include the officer\'s name, designation, contact address and the escalation route to the National Consumer Helpline.'
    ]
  }
};

export const coupons = [
  { code: 'FIRST10', kind: 'percent', value: 10, maxDiscount: 150, minOrder: 499, prepaidOnly: true, label: 'First order, 10% off up to ₹150, prepaid only' },
  { code: 'BUNDLE2', kind: 'bundle', value: 8, minItems: 2, label: 'Two or more items: 8% off the lower-priced item' },
  { code: 'SHIP499', kind: 'shipping', minOrder: 499, label: 'Free shipping above ₹499' }
];

export const shippingRules = {
  freeAbove: 499,
  flat: 59,
  codFee: 35,
  codLimit: 2000,
  gstRate: 18
};

/* Pincode zones by first digit. The zone map is real Indian postal geography;
 * the day ranges are estimates and are labelled as such wherever they show. */
export const zones = {
  1: { name: 'Delhi, Haryana, Punjab, Himachal, J&K', days: [3, 6] },
  2: { name: 'Uttar Pradesh, Uttarakhand', days: [3, 6] },
  3: { name: 'Rajasthan, Gujarat', days: [4, 7] },
  4: { name: 'Maharashtra, Madhya Pradesh, Chhattisgarh', days: [4, 7] },
  5: { name: 'Telangana, Andhra Pradesh, Karnataka', days: [4, 8] },
  6: { name: 'Tamil Nadu, Kerala', days: [5, 8] },
  7: { name: 'West Bengal, Odisha, North East', days: [5, 9] },
  8: { name: 'Bihar, Jharkhand', days: [5, 9] },
  9: { name: 'Army Postal Service', days: [7, 12] }
};
