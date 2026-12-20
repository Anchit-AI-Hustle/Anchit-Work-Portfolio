/* NOOKMORPH storefront renderer.
 *
 * Static pages, generated at build time, so every URL is real HTML: fast on a
 * mid-range Android and readable by a crawler without running JavaScript. The
 * cart, coupons, pincode check and checkout states are client-side, and say so.
 */
import { brand, products, collections, problemTags, policies, coupons, shippingRules, zones } from './data.mjs';
import { drawing, tile, swatches } from './drawings.mjs';

const money = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const site = {
  base: '/d2c-storefront',
  origin: 'https://anchit-tandon.com'
};

function nav(active) {
  const items = [
    ['Shop all', site.base + '/shop/'],
    ['Collections', site.base + '/collections/'],
    ['Solve my problem', site.base + '/shop/#problems'],
    ['How it works', site.base + '/about/#how'],
    ['FAQs', site.base + '/faqs/']
  ];
  return items.map(([label, href]) =>
    `<a href="${href}"${active && label === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
}

export function layout({ title, description, path, body, active, bodyClass = '', jsonld }) {
  const canonical = site.origin + path;
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta name="theme-color" content="#203b32">
<link rel="icon" href="/icons/favicon.svg">
<link rel="stylesheet" href="${site.base}/assets/store.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<div class="concept-bar" role="note" data-concept-bar><b>Concept storefront</b> · Designs are proposed, not manufactured.</div>
<header class="site-head">
  <div class="wrap head-in">
    <a class="wordmark" href="${site.base}/">nook<span>morph.</span></a>
    <nav class="primary" aria-label="Primary">${nav(active)}</nav>
    <div class="head-actions">
      <button class="icon-btn" data-open-search aria-label="Search products" title="Search">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
      <a class="icon-btn" href="${site.base}/wishlist/" aria-label="Wishlist"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20s-7-4.5-7-9.5A3.5 3.5 0 0 1 12 7a3.5 3.5 0 0 1 7 3.5C19 15.5 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span class="count" data-wish-count>0</span></a>
      <button class="bag-btn" data-open-cart>Bag <span class="count" data-cart-count>0</span></button>
    </div>
  </div>
</header>
<main id="main">${body}</main>
${footer()}
${cartDrawer()}
${searchPanel()}
<script src="${site.base}/assets/catalogue.js" defer></script>
<script src="${site.base}/assets/store.js" defer></script>
</body>
</html>`;
}

function footer() {
  return `<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <div class="wordmark">nook<span>morph.</span></div>
      <p class="small">Made-to-fit home organisers, printed to your measurements. A concept business: designs are proposed, not manufactured.</p>
      <p class="small muted" data-payments-note>Every product image is a dimensioned concept drawing, not a photograph.</p>
    </div>
    <div>
      <h3>Shop</h3>
      <ul>
        <li><a href="${site.base}/shop/">Shop all</a></li>
        <li><a href="${site.base}/collections/">Collections</a></li>
        <li><a href="${site.base}/shop/?status=pilot">Pilot designs</a></li>
        <li><a href="${site.base}/wishlist/">Wishlist</a></li>
      </ul>
    </div>
    <div>
      <h3>Help</h3>
      <ul>
        <li><a href="${site.base}/faqs/">FAQs</a></li>
        <li><a href="${site.base}/policies/shipping/">Shipping</a></li>
        <li><a href="${site.base}/policies/returns/">Returns</a></li>
        <li><a href="${site.base}/policies/refund/">Refunds</a></li>
        <li><a href="${site.base}/contact/">Contact</a></li>
      </ul>
    </div>
    <div>
      <h3>Legal</h3>
      <ul>
        <li><a href="${site.base}/policies/privacy/">Privacy</a></li>
        <li><a href="${site.base}/policies/terms/">Terms</a></li>
        <li><a href="${site.base}/policies/grievance/">Grievance redressal</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap foot-base">
    <span>© ${new Date().getFullYear()} NOOKMORPH, a concept business.</span>
    <span>Prices shown inclusive of 18% GST. No GST registration exists yet.</span>
  </div>
</footer>`;
}

function cartDrawer() {
  return `<div class="drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-labelledby="cartTitle" hidden>
  <div class="drawer-panel">
    <div class="drawer-head">
      <h2 id="cartTitle">Your bag</h2>
      <button class="icon-btn" data-close-cart aria-label="Close bag">✕</button>
    </div>
    <div id="cartDrawerBody" class="drawer-body"></div>
    <div class="drawer-foot" id="cartDrawerFoot"></div>
  </div>
</div>`;
}

function searchPanel() {
  return `<div class="search-panel" id="searchPanel" hidden>
  <div class="wrap">
    <div class="search-row">
      <label for="siteSearch" class="sr">Search products</label>
      <input id="siteSearch" type="search" placeholder="Search 60 designs: drawer, cable, spice, shelf…" autocomplete="off">
      <button class="icon-btn" data-close-search aria-label="Close search">✕</button>
    </div>
    <div id="searchResults" class="search-results"></div>
  </div>
</div>`;
}

/* ---------- product card ---------- */
export function card(p, opts = {}) {
  const off = p.mrp ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  return `<article class="card" data-product="${p.sku}">
  <a class="card-media" href="${site.base}/p/${p.sku}/" aria-label="${esc(p.name)}">
    ${tile(p)}
    <span class="badge-status ${p.status === 'Pilot' ? 'is-pilot' : ''}">${p.status === 'Pilot' ? 'Pilot design' : 'In development'}</span>
  </a>
  <div class="card-body">
    <p class="card-collection">${esc(p.collection)}</p>
    <h3><a href="${site.base}/p/${p.sku}/">${esc(p.name)}</a></h3>
    <p class="card-problem">${esc(p.problem)}</p>
    <div class="price-row">
      <span class="price">${money(p.price)}</span>
      ${p.mrp ? `<s class="mrp">${money(p.mrp)}</s><span class="off">${off}% off</span>` : '<span class="tax-note">target retail</span>'}
    </div>
    <div class="card-actions">
      <button class="btn primary" data-add="${p.sku}">Add to bag</button>
      <button class="icon-btn wish" data-wish="${p.sku}" aria-label="Save ${esc(p.name)} to wishlist" aria-pressed="false">♡</button>
    </div>
  </div>
</article>`;
}

/* ---------- home ---------- */
export function homePage() {
  const pilots = products.filter((p) => p.status === 'Pilot').slice(0, 4);
  const body = `
<section class="hero">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <p class="eyebrow">Made to fit your space</p>
      <h1>Make room<br>for better.</h1>
      <p class="lede">Home organisers printed to the measurements you send. Not sized for an average drawer: sized for yours.</p>
      <div class="hero-actions">
        <a class="btn primary lg" href="${site.base}/shop/">Shop all 60 designs</a>
        <a class="btn lg" href="${site.base}/about/#how">How fitting works</a>
      </div>
      <ul class="hero-points">
        <li>Measure once, we make to it</li>
        <li>Modules you can rearrange</li>
        <li>Pilot designs priced ₹299–₹999</li>
      </ul>
    </div>
    <div class="hero-art">
      ${drawing(products[0])}
      <p class="caption">Concept drawing of the ${esc(products[0].name)}: plan, elevation and the drawer it has to fit.</p>
    </div>
  </div>
</section>

<section class="wrap section">
  <div class="section-head">
    <div><p class="eyebrow">Start where it hurts</p><h2>Shop by the problem you actually have</h2></div>
  </div>
  <div class="problem-grid">
    ${problemTags.map((t) => `<a class="problem-tile" href="${site.base}/shop/?problem=${t.slug}">${esc(t.name)}<span>${products.filter((p) => p.problemSlug === t.slug).length} designs</span></a>`).join('')}
  </div>
</section>

<section class="wrap section">
  <div class="section-head">
    <div><p class="eyebrow">The collection</p><h2>Twelve rooms, sixty designs</h2></div>
    <a class="link" href="${site.base}/collections/">All collections</a>
  </div>
  <div class="collection-grid">
    ${collections.map((c) => `<a class="collection-tile" href="${site.base}/collections/${c.slug}/">
      <h3>${esc(c.name)}</h3>
      <p>${esc(c.blurb)}</p>
      <span class="meta">${c.count} designs · from ${money(c.from)}</span>
    </a>`).join('')}
  </div>
</section>

<section class="wrap section">
  <div class="section-head">
    <div><p class="eyebrow">Pilot designs</p><h2>What we would make first</h2></div>
    <a class="link" href="${site.base}/shop/?status=pilot">All pilot designs</a>
  </div>
  <div class="product-grid">${pilots.map((p) => card(p)).join('')}</div>
</section>

<section class="wrap section band">
  <div class="band-in">
    <div>
      <p class="eyebrow">Why fit first</p>
      <h2>The problem is not storage. It is poor fit.</h2>
      <p>A drawer bought for an average home leaves gaps in yours. Fixed trays do not fit nonstandard cabinets. People buy again when the first thing does not work.</p>
      <p>So the product is the measurement: you send inside width, depth and usable height, and the parts are printed to that.</p>
      <a class="btn" href="${site.base}/about/">Read the approach</a>
    </div>
    <div class="band-art">${drawing(products[2])}</div>
  </div>
</section>

<section class="wrap section">
  <div class="section-head"><div><p class="eyebrow">Materials</p><h2>What it is made of</h2></div></div>
  <div class="swatches">${swatches()}</div>
  <p class="small muted">Material is confirmed per product before production. Nothing is food-contact, load-bearing or heat-safe, and the storefront says so on every product page.</p>
</section>

<section class="wrap section faq-teaser">
  <div class="section-head"><div><p class="eyebrow">Before you ask</p><h2>The honest answers</h2></div><a class="link" href="${site.base}/faqs/">All FAQs</a></div>
  <details><summary>Can I buy anything here?</summary><p><span data-when-payments-off>No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.</span><span data-when-payments-on hidden>You can place an order and pay for it, but this is still a concept business: nothing has been manufactured, production is not set up, and no delivery date is promised.</span></p></details>
  <details><summary>Why are there drawings instead of photos?</summary><p>Because there is nothing to photograph yet. Every image is a dimensioned drawing generated from the product's measurement spec, and it is labelled as one.</p></details>
  <details><summary>How does fitting work?</summary><p>You measure the inside of the space, choose a layout, confirm the dimensions, and the modules are printed to that footprint. A photograph alone cannot establish scale, so measurements are always confirmed.</p></details>
</section>`;

  return layout({
    title: 'NOOKMORPH · Make room for better. Made-to-fit home organisers',
    description: 'Made-to-fit home organisers printed to your measurements. 60 proposed designs across 12 rooms. A concept storefront: designs are proposed, not manufactured.',
    path: '/d2c-storefront/',
    body,
    bodyClass: 'page-home',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'WebSite', name: 'NOOKMORPH', url: site.origin + '/d2c-storefront/',
      description: brand.description
    }
  });
}

/* ---------- shop ---------- */
export function shopPage({ collectionSlug, problemSlug, status } = {}) {
  const activeCollection = collectionSlug ? collections.find((c) => c.slug === collectionSlug) : null;
  const title = activeCollection ? activeCollection.name + ' collection' : 'Shop all designs';
  const body = `
<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span>${activeCollection ? `<a href="${site.base}/shop/">Shop</a><span>/</span><span>${esc(activeCollection.name)}</span>` : '<span>Shop all</span>'}</nav>
  <div class="section-head">
    <div>
      <p class="eyebrow">${activeCollection ? esc(activeCollection.name) : 'All designs'}</p>
      <h1>${esc(title)}</h1>
      <p class="lede">${activeCollection ? esc(activeCollection.blurb) : 'Sixty proposed designs across twelve rooms. Filter by the problem you have, or by room.'}</p>
    </div>
  </div>

  <div class="shop-layout">
    <aside class="filters" aria-label="Filters">
      <form id="filterForm">
        <label class="field"><span>Search</span><input type="search" id="fSearch" placeholder="drawer, cable, spice…" value=""></label>
        <fieldset>
          <legend>Room</legend>
          <div class="chip-row" id="fCollection">
            <button type="button" class="chip" data-collection="" aria-pressed="${!activeCollection}">All</button>
            ${collections.map((c) => `<button type="button" class="chip" data-collection="${c.slug}" aria-pressed="${activeCollection && activeCollection.slug === c.slug}">${esc(c.name)}</button>`).join('')}
          </div>
        </fieldset>
        <fieldset id="problems">
          <legend>Problem</legend>
          <div class="chip-row" id="fProblem">
            <button type="button" class="chip" data-problem="" aria-pressed="${!problemSlug}">All</button>
            ${problemTags.map((t) => `<button type="button" class="chip" data-problem="${t.slug}" aria-pressed="${problemSlug === t.slug}">${esc(t.name)}</button>`).join('')}
          </div>
        </fieldset>
        <fieldset>
          <legend>Status</legend>
          <div class="chip-row" id="fStatus">
            <button type="button" class="chip" data-status="" aria-pressed="${!status}">All</button>
            <button type="button" class="chip" data-status="pilot" aria-pressed="${status === 'pilot'}">Pilot only</button>
          </div>
        </fieldset>
        <fieldset>
          <legend>Price</legend>
          <label class="range"><input type="range" id="fPrice" min="299" max="999" step="50" value="999"> Up to <output id="fPriceOut">₹999</output></label>
        </fieldset>
        <button type="reset" class="btn ghost" id="fReset">Clear filters</button>
      </form>
    </aside>

    <div class="shop-main">
      <div class="shop-bar">
        <p class="result-count" aria-live="polite"><span id="resultCount">${products.length}</span> designs</p>
        <label class="sort"><span>Sort</span>
          <select id="fSort">
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>
      <div class="product-grid" id="productGrid">
        ${products.map((p) => card(p)).join('')}
      </div>
      <p class="empty" id="emptyState" hidden>No designs match those filters. <button class="link" id="clearFromEmpty">Clear filters</button></p>
    </div>
  </div>
</section>`;

  return layout({
    title: (activeCollection ? activeCollection.name + ' collection · ' : 'Shop all designs · ') + 'NOOKMORPH',
    description: activeCollection ? activeCollection.blurb : 'Browse all 60 made-to-fit home organiser designs, filter by room, problem or price.',
    path: activeCollection ? '/d2c-storefront/collections/' + activeCollection.slug + '/' : '/d2c-storefront/shop/',
    body, active: 'Shop all',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: title,
      hasPart: products.slice(0, 12).map((p) => ({ '@type': 'Product', name: p.name, sku: p.sku, offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/PreOrder' } }))
    }
  });
}

/* ---------- product detail ---------- */
export function productPage(p) {
  const related = products.filter((x) => x.collection === p.collection && x.sku !== p.sku).slice(0, 3);
  const alsoLike = products.filter((x) => x.problemSlug === p.problemSlug && x.sku !== p.sku).slice(0, 2);
  const off = p.mrp ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const bundleWith = products.filter((x) => x.collection === p.collection && x.sku !== p.sku).slice(0, 2);
  const bundlePrice = p.price + bundleWith.reduce((s, x) => s + x.price, 0);

  const body = `
<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><a href="${site.base}/shop/">Shop</a><span>/</span><a href="${site.base}/collections/${p.collectionSlug}/">${esc(p.collection)}</a><span>/</span><span>${esc(p.name)}</span></nav>

  <div class="pdp">
    <div class="pdp-media">
      <div class="media-main" id="mediaMain">
        ${drawing(p)}
      </div>
      <div class="media-thumbs" role="tablist" aria-label="Views">
        <button class="thumb" role="tab" aria-selected="true" data-view="drawing">Dimensioned drawing</button>
        <button class="thumb" role="tab" aria-selected="false" data-view="spec">Fit outline</button>
        <button class="thumb" role="tab" aria-selected="false" data-view="swatch">Materials</button>
      </div>
      <p class="caption">Concept drawing, not a photograph of a manufactured product. Photography slot ready: real shots replace this drawing when they exist.</p>
    </div>

    <div class="pdp-info">
      <p class="eyebrow">${esc(p.collection)} · ${p.status === 'Pilot' ? 'Pilot design' : 'In development'}</p>
      <h1>${esc(p.name)}</h1>
      <p class="lede">${esc(p.problem)}</p>

      <div class="price-block">
        <span class="price big">${money(p.price)}</span>
        ${p.mrp ? `<s class="mrp">${money(p.mrp)}</s><span class="off">${off}% off MRP</span>` : ''}
        <span class="tax">Target retail price, inclusive of 18% GST. No discount is claimed: no MRP has been set for this design.</span>
      </div>

      <div class="fit-callout">
        <h2>What we need from you</h2>
        <p>${esc(p.measure)}</p>
        <ul class="measure-list">${p.measureLabels.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        <p class="small muted">Send these at checkout. A photograph alone cannot establish scale, so dimensions are always confirmed before production.</p>
      </div>

      <div class="variant-block">
        <fieldset>
          <legend>Finish</legend>
          <div class="chip-row">
            <button type="button" class="chip" data-finish="PLA matte" aria-pressed="true">PLA matte</button>
            <button type="button" class="chip" data-finish="PETG satin" aria-pressed="false">PETG satin</button>
          </div>
        </fieldset>
        <div class="qty-row">
          <label for="qty">Quantity</label>
          <div class="stepper">
            <button type="button" data-qty="-1" aria-label="Decrease quantity">−</button>
            <input id="qty" type="number" value="1" min="1" max="9" inputmode="numeric">
            <button type="button" data-qty="1" aria-label="Increase quantity">+</button>
          </div>
        </div>
      </div>

      <div class="buy-row">
        <button class="btn primary lg" data-add="${p.sku}" data-detail="1">Add to bag</button>
        <button class="btn lg" data-buy-now="${p.sku}">Buy now</button>
      </div>

      <div class="pincode">
        <label for="pin">Delivery estimate</label>
        <div class="pin-row">
          <input id="pin" type="text" inputmode="numeric" maxlength="6" placeholder="6-digit pincode" aria-describedby="pinOut">
          <button class="btn" data-check-pin>Check</button>
        </div>
        <p id="pinOut" class="small" aria-live="polite">Enter a pincode to see an estimate. Estimates come from your postal zone, not a courier promise.</p>
      </div>

      <ul class="assurance">
        <li><b>Fit guarantee</b> Reprint at our cost if it does not fit the measurements on your order.</li>
        <li><b>Returns</b> Unused items within 7 days. <a href="${site.base}/policies/returns/">Read the policy</a>.</li>
        <li><b>Shipping</b> Free above ₹499. Made to order, so allow 5–9 working days before dispatch.</li>
        <li><b>Warranty</b> 30 days against print defects.</li>
      </ul>
    </div>
  </div>

  <div class="pdp-tabs" role="tablist" aria-label="Product details">
    <button role="tab" aria-selected="true" data-tab="specs">Specification</button>
    <button role="tab" aria-selected="false" data-tab="contents">What is in the box</button>
    <button role="tab" aria-selected="false" data-tab="reviews">Reviews</button>
    <button role="tab" aria-selected="false" data-tab="faq">FAQs</button>
  </div>

  <div class="pdp-panel" data-panel="specs">
    <dl class="spec-list">
      <div><dt>SKU</dt><dd>${esc(p.sku)}</dd></div>
      <div><dt>Form</dt><dd>${esc(p.formFamily)}</dd></div>
      <div><dt>Measurements needed</dt><dd>${esc(p.specs.dimensions)}</dd></div>
      <div><dt>Material</dt><dd>${esc(p.specs.material)}</dd></div>
      <div><dt>Finish</dt><dd>${esc(p.specs.finish)}</dd></div>
      <div><dt>Weight</dt><dd>${esc(p.specs.weight)}</dd></div>
      <div><dt>Best for</dt><dd>${esc(p.useCase)}</dd></div>
      <div><dt>Care</dt><dd>${esc(p.specs.care)}</dd></div>
      <div><dt>Limits</dt><dd>${esc(p.specs.limits)}</dd></div>
    </dl>
  </div>
  <div class="pdp-panel" data-panel="contents" hidden>
    <ul class="clean">${p.contents.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    <p class="small muted">Contents are what the design calls for. No unit has been produced, so nothing has been packed or shipped.</p>
  </div>
  <div class="pdp-panel" data-panel="reviews" hidden>
    <p class="empty-note"><b>No reviews yet.</b> Nothing has been made or delivered, so there is nothing to review and no rating is shown. Reviews will open after the first pilot deliveries, and only from verified orders.</p>
  </div>
  <div class="pdp-panel" data-panel="faq" hidden>
    <details><summary>How do I measure for this?</summary><p>${esc(p.measure)}. Measure inside the space, not the outside of your furniture, and note anything that obstructs it.</p></details>
    <details><summary>Will it fit if my measurements are slightly off?</summary><p>The design is generated from your numbers. If it does not fit the numbers on your order, we reprint at our cost. If the numbers themselves were wrong, we reprint at cost with your corrected measurements.</p></details>
    <details><summary>Is it strong enough to hold tools?</summary><p>It is not load-bearing. It holds everyday household items within the stated limits, nothing heavier.</p></details>
  </div>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Better together</p><h2>Frequently bought with this</h2></div></div>
    <div class="bundle-strip">
      <div class="bundle-items">
        <div class="bundle-item"><span class="bundle-name">${esc(p.name)}</span><span class="num">${money(p.price)}</span></div>
        ${bundleWith.map((x) => `<div class="bundle-item"><span class="bundle-name">${esc(x.name)}</span><span class="num">${money(x.price)}</span></div>`).join('')}
      </div>
      <div class="bundle-total">
        <p>Bought separately <s>${money(bundlePrice)}</s></p>
        <p class="price">${money(Math.round(bundlePrice * 0.92))}</p>
        <p class="small muted">Bundle price applies 8% off the lower-priced item, the same rule as the BUNDLE2 coupon.</p>
        <button class="btn primary" data-add-bundle="${[p.sku, ...bundleWith.map((x) => x.sku)].join(',')}">Add all three</button>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">More in ${esc(p.collection)}</p><h2>Same room, same fit idea</h2></div></div>
    <div class="product-grid">${related.map((x) => card(x)).join('')}</div>
    ${alsoLike.length ? `<div class="section-head" style="margin-top:28px"><div><p class="eyebrow">Same problem</p><h2>Other answers to ${esc(p.problemTag.toLowerCase())}</h2></div></div><div class="product-grid">${alsoLike.map((x) => card(x)).join('')}</div>` : ''}
  </section>

  <div class="mobile-buy">
    <div><span class="price">${money(p.price)}</span><span class="small muted">incl. GST</span></div>
    <button class="btn primary" data-add="${p.sku}" data-detail="1">Add to bag</button>
  </div>
</section>`;

  return layout({
    title: p.name + ' · ' + p.collection + ' · NOOKMORPH',
    description: p.problem + ' ' + p.solution + ' Concept design, ' + money(p.price) + ' target retail.',
    path: '/d2c-storefront/p/' + p.sku + '/',
    body, bodyClass: 'page-pdp',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'Product',
      name: p.name, sku: p.sku, description: p.solution, brand: { '@type': 'Brand', name: 'NOOKMORPH' },
      offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/PreOrder', url: site.origin + '/d2c-storefront/p/' + p.sku + '/' }
    }
  });
}

/* ---------- collections index ---------- */
export function collectionsPage() {
  const body = `<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>Collections</span></nav>
  <h1>Collections</h1>
  <p class="lede">Twelve rooms, five designs each. Every design exists because a specific everyday thing does not fit, fall or stay where it should.</p>
  <div class="collection-grid">
    ${collections.map((c) => `<a class="collection-tile" href="${site.base}/collections/${c.slug}/">
      <h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p>
      <span class="meta">${c.count} designs · ${c.pilot} pilot · from ${money(c.from)}</span>
    </a>`).join('')}
  </div>
</section>`;
  return layout({ title: 'Collections · NOOKMORPH', description: 'Twelve collections of made-to-fit home organisers.', path: '/d2c-storefront/collections/', body, active: 'Collections' });
}

/* ---------- cart / checkout / order ---------- */
export function cartPage() {
  const body = `<section class="wrap section">
  <h1>Your bag</h1>
  <div class="cart-layout">
    <div id="cartPageBody" class="cart-lines"></div>
    <aside class="summary" id="cartSummary"></aside>
  </div>
  <p class="small muted">Your bag is stored in this browser only. Nothing is sent to a server, because there is no server behind the cart.</p>
</section>`;
  return layout({ title: 'Your bag · NOOKMORPH', description: 'Your bag.', path: '/d2c-storefront/cart/', body });
}

export function checkoutPage() {
  const body = `<section class="wrap section">
  <h1>Checkout</h1>
  <div class="checkout-layout">
    <div class="checkout-form">
      <form id="checkoutForm" novalidate>
        <fieldset>
          <legend>1 · Contact</legend>
          <label class="field"><span>Full name</span><input name="name" autocomplete="name" required></label>
          <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
          <label class="field"><span>Phone</span><input name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></label>
        </fieldset>
        <fieldset>
          <legend>2 · Delivery address</legend>
          <label class="field"><span>Pincode</span><input name="pincode" inputmode="numeric" maxlength="6" required></label>
          <label class="field"><span>Address</span><input name="address" autocomplete="street-address" required></label>
          <label class="field"><span>City</span><input name="city" required></label>
          <label class="field"><span>State</span><input name="state" required></label>
        </fieldset>
        <fieldset>
          <legend>3 · Measurements for each item</legend>
          <div id="measureFields" class="measure-fields"></div>
          <p class="small muted">These are the numbers the part is printed to. Confirm them before paying; a wrong number is not a fit failure.</p>
        </fieldset>
        <fieldset>
          <legend>4 · Payment</legend>
          <div class="pay-options" role="radiogroup" aria-label="Payment method">
            <label class="pay-option"><input type="radio" name="pay" value="upi" checked> <span><b>UPI</b><small>GPay, PhonePe, Paytm and any UPI app</small></span></label>
            <label class="pay-option"><input type="radio" name="pay" value="card"> <span><b>Card</b><small>Visa, Mastercard, RuPay</small></span></label>
            <label class="pay-option"><input type="radio" name="pay" value="netbanking"> <span><b>Net banking</b><small>Major Indian banks</small></span></label>
            <label class="pay-option"><input type="radio" name="pay" value="cod"> <span><b>Cash on delivery</b><small>Up to ₹2,000, ₹35 handling fee</small></span></label>
          </div>
        </fieldset>
        <p class="small muted">Payments are taken by Razorpay. The order is recorded only after Razorpay confirms the payment to our server; a closed window or a failed card creates no order and takes no money.</p>
        <button type="submit" class="btn primary lg" id="payBtn">Place order</button>
        <p class="gateway-note" id="gatewayNote" role="status"></p>
      </form>
    </div>
    <aside class="summary" id="checkoutSummary"></aside>
  </div>
</section>`;
  return layout({ title: 'Checkout · NOOKMORPH', description: 'Checkout.', path: '/d2c-storefront/checkout/', body });
}

export function orderPage() {
  const body = `<section class="wrap section narrow">
  <h1 id="orderTitle">Order status</h1>
  <div id="orderBody"></div>
  <p class="small muted">This page reads the order from our order store. It shows what Razorpay actually reported for the payment, never a guess: an unpaid order says unpaid, and a test payment says so.</p>
</section>`;
  return layout({ title: 'Order · NOOKMORPH', description: 'Order status.', path: '/d2c-storefront/order/', body });
}

/* ---------- content pages ---------- */
export function aboutPage() {
  const body = `<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>About</span></nav>
  <h1>Make room for better.</h1>
  <p class="lede">A fit-led home-utility brand for Indian homes, using on-demand printing where standard sizes fail.</p>

  <div class="prose">
    <h2 id="how">How fitting works</h2>
    <ol class="steps">
      <li><b>Measure</b> Inside width, depth and usable height of the space, plus anything that obstructs it.</li>
      <li><b>Configure</b> Pick the design and the module layout that suits what you store.</li>
      <li><b>Confirm fit</b> We check the numbers against the design before anything is printed.</li>
      <li><b>Print and check</b> Printed, measured against a gauge, inspected and packed.</li>
      <li><b>Deliver</b> Dispatched with your dimension record so a reprint is exact.</li>
    </ol>

    <h2>Why drawings instead of photographs</h2>
    <p>No NOOKMORPH product has been manufactured, so no photograph of one exists. Rather than borrow a picture of something else, every product image on this site is a dimensioned drawing generated from that product's own measurement spec: a plan, an elevation and the space it has to fit. Each is labelled as a drawing. When real products exist and are photographed, the same slot shows the photograph.</p>

    <h2>What is proposed, and what is real</h2>
    <ul class="clean">
      <li>Real: the design concepts, the measurement logic, the pricing model and the material limits.</li>
      <li>Proposed: every product, every price, every delivery window and every policy on this site.</li>
      <li>Absent: stock, customers, reviews, certifications and a payment gateway.</li>
    </ul>

    <h2>Materials and limits</h2>
    <p>PLA for dry indoor use, PETG where damp conditions are expected, TPU for grip. Nothing is food-contact, load-bearing, heat-resistant above 55°C, or suitable for children. Each product page repeats the limits that apply to it.</p>
  </div>
</section>`;
  return layout({ title: 'About · NOOKMORPH', description: 'How made-to-fit works, and what is proposed versus real.', path: '/d2c-storefront/about/', body, active: 'How it works' });
}

export function faqsPage() {
  const items = [
    ['Can I buy anything here?',
      'No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.',
      '<span data-when-payments-off>No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.</span><span data-when-payments-on hidden>You can place an order and pay for it, but this is still a concept business: nothing has been manufactured, production is not set up, and no delivery date is promised.</span>'],
    ['Why are there drawings instead of photographs?', 'Because there is nothing to photograph. Each image is a dimensioned drawing generated from the product\'s measurement spec, labelled as a concept drawing.'],
    ['What do I need to measure?', 'Inside width, depth and usable height of the space, plus anything that obstructs it. Each product page lists exactly which measurements it needs.'],
    ['What if it does not fit?', 'If it does not fit the numbers on your order, we reprint at our cost. If the numbers were wrong, we reprint at cost with corrected measurements.'],
    ['How long does delivery take?', 'Made to order: 5 to 9 working days before dispatch, then 2 to 8 days in transit by zone. These are estimates, not a courier commitment.'],
    ['Is COD available?', 'Proposed up to ₹2,000 in serviceable pincodes with a ₹35 handling fee. COD orders carry a higher failed-delivery risk, which is why the cap exists.'],
    ['Can I return something?', 'Unused items within 7 days in original packaging, minus forward shipping. Fit failures are covered separately by the fit guarantee.'],
    ['Do you ship outside India?', 'No. India only, and the serviceable pincode list does not exist yet.'],
    ['Are the products safe for food or children?', 'No. Nothing here is food-contact, load-bearing, or intended for children. Material and use limits are stated on every product page.'],
    ['How is GST handled?', 'Prices are shown inclusive of 18% GST. No GST registration exists yet, so no invoice can be issued.']
  ];
  const body = `<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>FAQs</span></nav>
  <h1>Frequently asked questions</h1>
  <div class="faq-list">${items.map(([q, a, html]) => `<details><summary>${esc(q)}</summary><p>${html || esc(a)}</p></details>`).join('')}</div>
</section>`;
  return layout({
    title: 'FAQs · NOOKMORPH', description: 'Answers about fitting, delivery, returns and what this concept storefront can and cannot do.', path: '/d2c-storefront/faqs/', body, active: 'FAQs',
    jsonld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  });
}

export function contactPage() {
  const body = `<section class="wrap section narrow">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>Contact</span></nav>
  <h1>Contact</h1>
  <p class="lede">For a concept business, contact is a person, not a support queue.</p>
  <dl class="spec-list">
    <div><dt>Email</dt><dd><a href="mailto:${brand.contact.email}">${brand.contact.email}</a></dd></div>
    <div><dt>Hours</dt><dd>${esc(brand.contact.hours)}</dd></div>
    <div><dt>Response</dt><dd>Within one working day</dd></div>
    <div><dt>Grievance</dt><dd><a href="${site.base}/policies/grievance/">Grievance redressal policy</a></dd></div>
  </dl>
  <p class="small muted"><span data-when-payments-off>There is no phone line and no order desk yet, because there are no orders. This address reaches the person building the brand.</span><span data-when-payments-on hidden>There is no phone line. Questions about an order go to this address, quoting the order reference you were given.</span></p>
</section>`;
  return layout({ title: 'Contact · NOOKMORPH', description: 'Contact NOOKMORPH.', path: '/d2c-storefront/contact/', body });
}

export function policyPage(key) {
  const p = policies[key];
  const body = `<section class="wrap section narrow">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>${esc(p.title)}</span></nav>
  <h1>${esc(p.title)}</h1>
  <div class="prose">${p.body.map((para) => `<p>${esc(para)}</p>`).join('')}</div>
  <p class="small muted">Last updated ${new Date().toISOString().slice(0, 10)}. This policy is proposed for a business that has not launched.</p>
</section>`;
  return layout({ title: p.title + ' · NOOKMORPH', description: p.title + ' for the NOOKMORPH concept storefront.', path: '/d2c-storefront/policies/' + key + '/', body });
}

export function wishlistPage() {
  const body = `<section class="wrap section">
  <h1>Wishlist</h1>
  <p class="lede">Saved in this browser only. No account is needed and nothing is sent anywhere.</p>
  <div class="product-grid" id="wishGrid"></div>
  <p class="empty" id="wishEmpty">Nothing saved yet. <a class="link" href="${site.base}/shop/">Browse designs</a>.</p>
</section>`;
  return layout({ title: 'Wishlist · NOOKMORPH', description: 'Your saved designs.', path: '/d2c-storefront/wishlist/', body });
}

export function accountPage() {
  const body = `<section class="wrap section narrow">
  <h1>Account</h1>
  <p class="lede">There is no account system yet, and this page will not pretend to have one.</p>
  <div class="prose">
    <p>Orders need a backend: an order record, a payment reference and a way to look either up. None of that exists, so sign-in, order history and saved addresses are not built.</p>
    <p>What does work, in this browser only:</p>
  </div>
  <div class="panel">
    <h2>Checkout details</h2>
    <p class="small muted">Saved locally to prefill checkout next time. Never sent anywhere.</p>
    <form id="profileForm" class="profile-form">
      <label class="field"><span>Name</span><input name="name" autocomplete="name"></label>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email"></label>
      <label class="field"><span>Phone</span><input name="phone" autocomplete="tel"></label>
      <label class="field"><span>Pincode</span><input name="pincode" inputmode="numeric" maxlength="6"></label>
      <button class="btn primary" type="submit">Save in this browser</button>
      <button class="btn ghost" type="button" id="clearProfile">Clear</button>
      <p class="small" id="profileStatus" role="status"></p>
    </form>
  </div>
  <div class="prose"><h2>Order history</h2><p class="empty-note"><span data-when-payments-off>No orders, because ordering is not open yet. When it is, this is where they will be, behind a real sign-in.</span><span data-when-payments-on hidden>Orders are not listed here: each order has its own status link, given at checkout. This browser profile is not an account.</span></p></div>
</section>`;
  return layout({ title: 'Account · NOOKMORPH', description: 'Local checkout details for the concept storefront.', path: '/d2c-storefront/account/', body });
}

export function notFoundPage() {
  const body = `<section class="wrap section narrow"><h1>Page not found</h1><p class="lede">That URL does not exist on this storefront.</p><a class="btn primary" href="${site.base}/shop/">Shop all designs</a></section>`;
  return layout({ title: 'Not found · NOOKMORPH', description: 'Page not found.', path: '/d2c-storefront/404/', body });
}
