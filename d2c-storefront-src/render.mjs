/* NOOKMORPH storefront renderer.
 *
 * Static pages, generated at build time, so every URL is real HTML: fast on a
 * mid-range Android and readable by a crawler without running JavaScript. The
 * cart, coupons, pincode check and checkout states are client-side, and say so.
 */
import { brand, products, collections, problemTags, policies, coupons, shippingRules, zones } from './data.mjs';
import { making, methodKeys } from './data.mjs';
import { plan } from './plan.mjs';
import { site } from '../nookmorph.config.mjs';

const money = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Set by the build once the files are hashed, so a deploy never mixes versions. */
export const version = { css: '0', js: '0' };
const N = products.length;
const attr = (o) => esc(JSON.stringify(o));

/* The stage: a still everyone gets at once, the live model on top when the
 * device can draw it, and the true-size plan where it cannot. */
function stage(p, { still = p.sku, label = '', eager = false, id = '', extra = {} } = {}) {
  const roles = Object.fromEntries(p.fields.filter((f) => /[wdh]/.test(f.role)).map((f) => [f.role, 1]));
  return `<div class="stage"${id ? ` id="${id}"` : ''} data-viewer="${attr({ form: p.form, method: p.method, dims: p.dims, finish: p.finishes[0].hex, clear: p.clear, name: p.name, given: roles, ...extra })}">
    <img class="stage-still" src="${site.base}/models/${still}.webp" width="640" height="544" alt="${esc(label || `3D model of the ${p.name}`)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
    <div class="stage-plan" hidden></div>
    <div class="stage-live"></div>
    <button type="button" class="stage-load" hidden>Turn it in 3D</button>
  </div>`;
}

function nav(active) {
  const items = [
    ['Shop all', site.base + '/shop/'],
    ['Collections', site.base + '/collections/'],
    ['By problem', site.base + '/#problems'],
    ['How it works', site.base + '/about/#how'],
    ['FAQs', site.base + '/faqs/']
  ];
  return items.map(([label, href]) =>
    `<a href="${href}"${active && label === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
}

export function layout({ title, description, path, body, active, bodyClass = '', jsonld }) {
  const canonical = site.origin + site.base + path;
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
<meta property="og:image" content="${site.origin}${site.base}/models/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f3d33">
<meta name="nookmorph-privacy" content="no analytics on this store" data-consent-runtime="none">
<style>@view-transition{navigation:auto}@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}</style>
<link rel="icon" type="image/svg+xml" href="${site.base}/assets/icon.svg">
<link rel="preload" href="${site.base}/assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${site.base}/assets/store.css?v=${version.css}">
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
<script src="${site.base}/assets/catalogue.js?v=${version.js}" defer></script>
<script src="${site.base}/assets/store.js?v=${version.js}" defer></script>
</body>
</html>`;
}

function footer() {
  return `<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <div class="wordmark">nook<span>morph.</span></div>
      <p class="small">Home pieces made to your measurements. A concept business: designs are proposed, not manufactured.</p>
      <p class="small muted" data-payments-note>Every product image is a 3D model render, not a photograph.</p>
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
      <input id="siteSearch" type="search" placeholder="Search ${N} designs: drawer, cable, spice, shelf…" autocomplete="off">
      <button class="icon-btn" data-close-search aria-label="Close search">✕</button>
    </div>
    <div id="searchResults" class="search-results"></div>
  </div>
</div>`;
}

/* ---------- product card ---------- */
export function card(p) {
  return `<article class="card" data-product="${p.sku}">
  <a class="card-media" href="${site.base}/p/${p.sku}/" aria-label="${esc(p.name)}" style="--apart:url('${site.base}/models/${p.sku}-x.webp')">
    <img src="${site.base}/models/${p.sku}.webp" width="640" height="544" loading="lazy" alt="">
    <span class="badge-status">${esc(p.making)}${p.status === 'Pilot' ? ' · pilot' : ''}</span>
  </a>
  <div class="card-body">
    <h3><a href="${site.base}/p/${p.sku}/">${esc(p.name)}</a></h3>
    <p class="card-problem">${esc(p.problem)}</p>
    <div class="card-actions">
      <span class="price">${p.tiled ? '<small>from</small> ' : ''}${money(p.price)}</span>
      <button class="icon-btn wish" data-wish="${p.sku}" aria-label="Save ${esc(p.name)} to wishlist" aria-pressed="false">♡</button>
      <a class="btn primary" href="${site.base}/p/${p.sku}/" aria-label="Set your size for ${esc(p.name)}">Set your size</a>
    </div>
  </div>
</article>`;
}

/* ---------- home ---------- */
const METHOD_SHOW = { fdm: ['NM-KITC-01', 'Bins, clips, caps and adapters', '/shop/?made=fdm'], laser: ['NM-LASE-01', 'Large drawer grids, risers, nameplates', '/collections/cut-and-slot/'], stitch: ['NM-STIT-02', 'Covers, bins and mosquito mesh', '/collections/stitched-to-size/'], vinyl: ['NM-LABL-01', 'Labels, liners and frosted film', '/collections/labels-and-liners/'], press: ['NM-PRNT-04', 'Mats, runners and cushion covers', '/collections/printed-and-pressed/'], cast: ['NM-CAST-01', 'Planters, trays and bookends', '/collections/cast-and-poured/'] };
const STORY = [
  ['Measure', 'You send the inside width, depth and height. A tape measure and two minutes is enough.'],
  ['Design', 'The layout is worked out for those numbers. You approve the drawing before anything is made.'],
  ['Make', 'One order at a time: printed, cut, stitched, pressed or cast.'],
  ['Check', 'Every side is measured against your numbers. If it misses, it is remade.'],
  ['Fit', 'It drops into the space it was made for. If it does not fit the numbers on your order, we remake it at our cost.']
];
export function homePage() {
  const hero = products[0], ply = products.find((p) => p.sku === 'NM-LASE-01');
  const at = (r) => hero.fields.find((f) => f.role === r);
  const start = { w: 250, d: 250, h: 60 };
  const slider = (r, name) => `<label class="dial"><span>${name}</span><output data-out="${r}">${start[r]} mm</output><input type="range" data-dial="${r}" data-label="${esc(at(r).label)}" min="${at(r).min}" max="${at(r).max}" step="5" value="${start[r]}"></label>`;
  const pilots = products.filter((p) => p.status === 'Pilot').slice(0, 8);
  const body = `
<section class="hero mat">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <h1><span class="stretch" data-stretch>Your size.</span> Not the average one.</h1>
      <p class="lede">Home pieces made to the numbers on your tape measure. Slide to your drawer and watch it change.</p>
      <form class="hero-form" id="heroForm" data-sku="${hero.sku}" data-alt="${ply.sku}">
        <div class="dials">${slider('w', 'Width')}${slider('d', 'Depth')}${slider('h', 'Height')}</div>
        <p class="hero-read" aria-live="polite"><b data-hero-price>${money(hero.price)}</b> <span data-hero-sets>One set covers this drawer.</span></p>
        <p class="hero-alt" data-hero-alt hidden>For a drawer this big, <a href="${site.base}/p/${ply.sku}/">the ply grid</a> does it for <b>${money(ply.price)}</b>.</p>
        <div class="hero-actions"><button class="btn primary lg" type="submit">Add this drawer to bag</button><a class="quiet" href="${site.base}/shop/">See all ${N} designs</a></div>
      </form>
    </div>
    <div class="hero-art">
      ${stage(hero, { id: 'heroStage', eager: true, label: `3D model of the ${hero.name} in a drawer`, extra: { dims: start, holder: 1, marks: 1, zoom: 0.96 } })}
      <p class="caption">3D model of the ${esc(hero.name)}.<span class="when-live"> Drag to turn it.</span></p>
    </div>
  </div>
</section>

<section class="wrap section" id="problems">
  <h2>What is getting in the way?</h2>
  <div class="problem-grid">
    ${problemTags.map((t) => { const list = products.filter((p) => p.problemSlug === t.slug); return `<a class="problem-tile" href="${site.base}/shop/?problem=${t.slug}"><img src="${site.base}/models/${list[0].sku}.webp" width="640" height="544" loading="lazy" alt=""><b>${esc(t.name)}</b><span>${esc(list[0].problem)}</span></a>`; }).join('')}
  </div>
</section>

<section class="story mat" id="how" aria-labelledby="storyTitle">
  <div class="wrap story-in">
    <div class="story-steps">
      <h2 id="storyTitle">From your tape measure to your drawer</h2>
      <ol>${STORY.map(([t, d], i) => `<li data-scene="${i + 1}"><img src="${site.base}/models/scene-${i + 1}.webp" width="900" height="760" loading="lazy" alt=""><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
    </div>
    <div class="story-stage">${stage(hero, { still: 'scene-1', id: 'storyStage', extra: { dims: { w: 450, d: 500, h: 60 }, story: 1 } })}</div>
  </div>
</section>

<section class="wrap section">
  <h2>Made six ways, whichever suits the job</h2>
  <div class="method-grid">${methodKeys.map((k) => { const [sku, what, href] = METHOD_SHOW[k]; return `<a class="method-tile" href="${site.base}${href}"><img src="${site.base}/models/${sku}.webp" width="640" height="544" loading="lazy" alt=""><b>${esc(making[k].name)}</b><span>${esc(what)}</span></a>`; }).join('')}</div>
</section>

<section class="wrap section">
  <div class="section-head"><h2>What we would make first</h2><a class="link" href="${site.base}/shop/?status=pilot">All pilot designs</a></div>
  <div class="rail" tabindex="0" role="region" aria-label="Pilot designs">${pilots.map((p) => card(p)).join('')}</div>
</section>

<section class="wrap section">
  <div class="section-head"><h2>By room</h2><a class="link" href="${site.base}/collections/">All collections</a></div>
  <ul class="room-list">${collections.map((c) => `<li><a href="${site.base}/collections/${c.slug}/"><b>${esc(c.name)}</b><span>from ${money(c.from)}</span></a></li>`).join('')}</ul>
</section>

<section class="wrap section faq-teaser">
  <h2>Before you ask</h2>
  <details><summary>Can I buy anything here?</summary><p><span data-when-payments-off>No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.</span><span data-when-payments-on hidden>You can place an order and pay for it, but this is still a concept business: nothing has been manufactured, production is not set up, and no delivery date is promised.</span></p></details>
  <details><summary>Why are there models instead of photos?</summary><p>Because there is nothing to photograph yet. Every image is a 3D model built from the design's own measurements, and it is labelled as one.</p></details>
  <details><summary>Why does a big drawer cost more?</summary><p>Printed bins are priced in sets that each cover up to 250 × 250 mm, because that is what one set of material makes. For a large drawer the laser-cut ply grid is one price up to 600 mm, and we say so when you type the size.</p></details>
  <p><a class="link" href="${site.base}/faqs/">All questions</a></p>
</section>`;

  return layout({
    title: 'NOOKMORPH · Made to your measurements, not the average home',
    description: `Home organisers, covers, labels and mats made to your measurements. ${N} proposed designs. A concept storefront: designs are proposed, not manufactured.`,
    path: '/',
    body,
    bodyClass: 'page-home',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'WebSite', name: 'NOOKMORPH', url: site.origin + site.base + '/',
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
      <h1>${esc(title)}</h1>
      <p class="lede">${activeCollection ? esc(activeCollection.blurb) : `${N} proposed designs. Filter by the problem you have, how it is made, or room.`}</p>
    </div>
  </div>

  <div class="shop-layout">
    <details class="filters" id="filterBox"><summary>Filters <span data-filter-count></span></summary>
      <form id="filterForm">
        <label class="field"><span>Search</span><input type="search" id="fSearch" placeholder="drawer, cable, spice…" value=""></label>
        <fieldset>
          <legend>Room</legend>
          <div class="chip-row" id="fCollection">
            ${activeCollection ? `<a class="chip" href="${site.base}/shop/">All</a>` : '<button type="button" class="chip" data-collection="" aria-pressed="true">All</button>'}
            ${collections.map((c) => activeCollection ? `<a class="chip" href="${site.base}/collections/${c.slug}/"${activeCollection.slug === c.slug ? ' aria-current="page"' : ''}>${esc(c.name)}</a>` : `<button type="button" class="chip" data-collection="${c.slug}" aria-pressed="false">${esc(c.name)}</button>`).join('')}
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
          <legend>How it is made</legend>
          <div class="chip-row" id="fMade">
            <button type="button" class="chip" data-made="" aria-pressed="true">All</button>
            ${methodKeys.map((k) => `<button type="button" class="chip" data-made="${k}" aria-pressed="false">${esc(making[k].name)}</button>`).join('')}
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
    </details>

    <div class="shop-main">
      <div class="shop-bar">
        <p class="result-count" aria-live="polite"><span id="resultCount">${activeCollection ? activeCollection.count : N}</span> designs</p>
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
        ${(activeCollection ? products.filter((p) => p.collectionSlug === activeCollection.slug) : products).map((p) => card(p)).join('')}
      </div>
      <p class="empty" id="emptyState" hidden>No designs match those filters. <button class="link" id="clearFromEmpty">Clear filters</button></p>
    </div>
  </div>
</section>`;

  return layout({
    title: (activeCollection ? activeCollection.name + ' collection · ' : 'Shop all designs · ') + 'NOOKMORPH',
    description: activeCollection ? activeCollection.blurb : `Browse all ${N} made-to-measure home designs. Filter by room, problem, method or price.`,
    path: activeCollection ? '/collections/' + activeCollection.slug + '/' : '/shop/',
    body, active: 'Shop all',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: title,
      hasPart: (activeCollection ? products.filter((p) => p.collectionSlug === activeCollection.slug) : products.slice(0, 12)).map((p) => ({ '@type': 'Product', name: p.name, sku: p.sku, offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/PreOrder' } }))
    }
  });
}

/* ---------- product detail ---------- */
export function productPage(p) {
  const related = products.filter((x) => x.collection === p.collection && x.sku !== p.sku).slice(0, 4);
  const alsoLike = products.filter((x) => x.problemSlug === p.problemSlug && x.collection !== p.collection).slice(0, 4);
  const pairs = related.slice(0, 2);
  const trio = [p, ...pairs], sum = trio.reduce((t, x) => t + x.price, 0), save = Math.round(Math.min(...trio.map((x) => x.price)) * 0.08);
  const numbers = p.fields.filter((f) => f.type === 'mm');

  const body = `
<section class="pdp-top">
  <div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><a href="${site.base}/collections/${p.collectionSlug}/">${esc(p.collection)}</a><span>/</span><span>${esc(p.name)}</span></nav>
  <div class="pdp" id="pdp" data-sku="${p.sku}">
    <div class="pdp-media mat">
      ${stage(p, { id: 'pdpStage', eager: true })}
      <div class="stage-tools" role="group" aria-label="Model controls" hidden>
        <button type="button" data-tool="apart" aria-pressed="false">Take apart</button>
        <button type="button" data-tool="marks" aria-pressed="false">Sizes</button>
        <button type="button" data-tool="build">Watch it made</button>
        <button type="button" data-tool="reset">Reset view</button>
      </div>
      <p class="caption">3D model built from your sizes, not a photograph. No unit has been manufactured.</p>
    </div>

    <form class="pdp-info" id="pdpForm" novalidate>
      <h1>${esc(p.name)}</h1>
      <p class="lede">${esc(p.problem)} ${esc(p.solution)}</p>

      <fieldset class="sizes">
        <legend>Your measurements</legend>
        <div class="size-grid">
        ${p.fields.map((f, i) => f.type === 'text'
          ? `<label class="field wide"><span>${esc(f.label)}</span><input name="f${i}" data-field="${esc(f.label)}" maxlength="300" autocomplete="off"></label>`
          : `<label class="field"><span>${esc(f.label)}</span><span class="mm"><input name="f${i}" data-field="${esc(f.label)}" data-role="${f.role}" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="any" placeholder="${f.def}" aria-describedby="fitMsg"><i>mm</i></span><small>${f.min} to ${f.max}</small></label>`).join('')}
        </div>
        <p id="fitMsg" class="fit-msg" aria-live="polite">Enter your sizes and the model changes to match. It shows ${numbers.map((f) => f.def).join(' × ')} mm for now.</p>
      </fieldset>

      <fieldset class="finishes">
        <legend>Finish: <span data-finish-name>${esc(p.finishes[0].name)}</span></legend>
        <div class="swatch-row">${p.finishes.map((f, i) => `<button type="button" class="swatch" data-finish="${esc(f.name)}" data-hex="${f.hex}" aria-pressed="${i === 0}" aria-label="${esc(f.name)}" style="--c:${f.hex}"></button>`).join('')}</div>
      </fieldset>

      <div class="price-block">
        <span class="price big" data-price>${money(p.price)}</span>
        <span class="small muted" data-price-note>Target price, GST included. ${p.price >= shippingRules.freeAbove ? 'Free delivery.' : `Delivery ${money(shippingRules.flat)}, free from ${money(shippingRules.freeAbove)}.`}</span>
      </div>
      <p class="hero-alt" id="altMsg" hidden></p>

      <div class="buy-row">
        <div class="stepper">
          <button type="button" data-qty="-1" aria-label="Decrease quantity">−</button>
          <input id="qty" type="number" value="1" min="1" max="9" inputmode="numeric" aria-label="Quantity">
          <button type="button" data-qty="1" aria-label="Increase quantity">+</button>
        </div>
        <button class="btn primary lg" type="submit">Add to bag</button>
        <button class="icon-btn wish" type="button" data-wish="${p.sku}" aria-label="Save ${esc(p.name)} to wishlist" aria-pressed="false">♡</button>
      </div>

      <div class="pincode">
        <label for="pin">Delivery estimate</label>
        <div class="pin-row">
          <input id="pin" type="text" inputmode="numeric" maxlength="6" placeholder="6-digit pincode" aria-describedby="pinOut">
          <button type="button" class="btn" data-check-pin>Check</button>
        </div>
        <p id="pinOut" class="small" aria-live="polite">Enter a pincode to see an estimate. Estimates come from your postal zone, not a courier promise.</p>
      </div>

      <ul class="assurance">
        <li><b>Fit guarantee</b> We remake it at our cost if it does not fit the measurements on your order.</li>
        <li><b>Returns</b> Unused items within 7 days. <a href="${site.base}/policies/returns/">Read the policy</a>.</li>
        <li><b>Shipping</b> Free above ₹499. Made to order, so allow 5–9 working days before dispatch.</li>
        <li><b>Warranty</b> 30 days against making defects.</li>
      </ul>
    </form>
  </div>
  </div>
</section>
<section class="wrap section">

  <div class="pdp-tabs" role="tablist" aria-label="Product details">
    <button role="tab" aria-selected="true" data-tab="specs">Specification</button>
    <button role="tab" aria-selected="false" data-tab="contents">What is in the box</button>
    <button role="tab" aria-selected="false" data-tab="reviews">Reviews</button>
    <button role="tab" aria-selected="false" data-tab="faq">FAQs</button>
  </div>

  <div class="pdp-panel" data-panel="specs">
    <dl class="spec-list">
      <div><dt>SKU</dt><dd>${esc(p.sku)}</dd></div>
      <div><dt>How it is made</dt><dd>${esc(p.specs.making)}</dd></div>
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
    <details><summary>Will it fit if my measurements are slightly off?</summary><p>The design is generated from your numbers. If it does not fit the numbers on your order, we remake it at our cost. If the numbers themselves were wrong, we remake it at cost with your corrected ones.</p></details>
    <details><summary>What should I not use it for?</summary><p>${esc(p.specs.limits)}</p></details>
  </div>

  ${pairs.length === 2 ? `<section class="bundle">
    <div><h2>Three for the same place</h2><p class="muted">Add all three, then type each size at checkout.</p></div>
    <ul>${trio.map((x) => `<li><img src="${site.base}/models/${x.sku}.webp" width="640" height="544" loading="lazy" alt=""><a href="${site.base}/p/${x.sku}/">${esc(x.name)}</a> <span class="num">${x.tiled ? 'from ' : ''}${money(x.price)}</span></li>`).join('')}</ul>
    <div><p class="price big">${trio.some((x) => x.tiled) ? '<small>from</small> ' : ''}${money(sum - save)}</p><p class="small muted">${money(save)} off with code BUNDLE2: 8% off the lowest-priced item.</p><button type="button" class="btn" data-add-bundle="${trio.map((x) => x.sku).join(',')}">Add all three</button></div>
  </section>` : ''}

  <section class="section"><h2>More in ${esc(p.collection)}</h2><div class="rail" tabindex="0" role="region" aria-label="More in ${esc(p.collection)}">${related.map((x) => card(x)).join('')}</div></section>
  ${alsoLike.length ? `<section class="section"><h2>Other answers to ${esc(p.problemTag.toLowerCase())}</h2><div class="rail" tabindex="0" role="region" aria-label="Other answers">${alsoLike.map((x) => card(x)).join('')}</div></section>` : ''}

  <div class="mobile-buy">
    <div><span class="price" data-price>${money(p.price)}</span> <span class="small muted">incl. GST</span></div>
    <button class="btn primary" type="submit" form="pdpForm">Add to bag</button>
  </div>
</section>`;

  return layout({
    title: p.name + ' · ' + p.collection + ' · NOOKMORPH',
    description: p.problem + ' ' + p.solution + ' Concept design, ' + money(p.price) + ' target retail.',
    path: '/p/' + p.sku + '/',
    body, bodyClass: 'page-pdp',
    jsonld: {
      '@context': 'https://schema.org', '@type': 'Product',
      name: p.name, sku: p.sku, description: p.solution, brand: { '@type': 'Brand', name: 'NOOKMORPH' }, image: site.origin + site.base + '/models/' + p.sku + '.webp',
      offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/PreOrder', url: site.origin + site.base + '/p/' + p.sku + '/' }
    }
  });
}

/* ---------- collections index ---------- */
export function collectionsPage() {
  const body = `<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>Collections</span></nav>
  <h1>Collections</h1>
  <p class="lede">${collections.length} collections, five designs each. Every design exists because a specific everyday thing does not fit, fall or stay where it should.</p>
  <div class="collection-grid">
    ${collections.map((c) => `<a class="collection-tile" href="${site.base}/collections/${c.slug}/">
      <img src="${site.base}/models/${products.find((p) => p.collection === c.name).sku}.webp" width="640" height="544" loading="lazy" alt=""><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p>
      <span class="meta">${c.count} designs · ${c.pilot} pilot · from ${money(c.from)}</span>
    </a>`).join('')}
  </div>
</section>`;
  return layout({ title: 'Collections · NOOKMORPH', description: 'Every collection of made-to-measure home designs.', path: '/collections/', body, active: 'Collections' });
}

/* ---------- cart / checkout / order ---------- */
export function cartPage() {
  const body = `<section class="wrap section">
  <h1>Your bag</h1>
  <div class="cart-layout">
    <div id="cartPageBody" class="cart-lines"></div>
    <aside class="summary" id="cartSummary"></aside>
  </div>
  <p class="small muted">Your bag is stored in this browser. It is sent to the store only when you place an order.</p>
</section>`;
  return layout({ title: 'Your bag · NOOKMORPH', description: 'Your bag.', path: '/cart/', body });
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
          <p class="small muted">These are the numbers your piece is made to. Read them against your tape measure before paying; a wrong number is not a fit failure.</p>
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
  return layout({ title: 'Checkout · NOOKMORPH', description: 'Checkout.', path: '/checkout/', body });
}

export function orderPage() {
  const body = `<section class="wrap section narrow">
  <h1 id="orderTitle">Order status</h1>
  <div id="orderBody" aria-live="polite"></div>
  <p class="small muted">This page reads the order from our order store. It shows what Razorpay actually reported for the payment, never a guess: an unpaid order says unpaid, and a test payment says so.</p>
</section>`;
  return layout({ title: 'Order · NOOKMORPH', description: 'Order status.', path: '/order/', body });
}

/* ---------- content pages ---------- */
export function aboutPage() {
  const body = `<section class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>About</span></nav>
  <h1>Make room for better.</h1>
  <p class="lede">Home pieces for Indian homes, made to order where standard sizes fail: printed, cut, stitched, pressed or cast.</p>

  <div class="prose">
    <h2 id="how">How fitting works</h2>
    <ol class="steps">
      <li><b>Measure</b> Inside width, depth and usable height of the space, plus anything that obstructs it.</li>
      <li><b>Configure</b> Pick the design and the layout that suits what you store.</li>
      <li><b>Confirm fit</b> We check the numbers against the design before anything is made.</li>
      <li><b>Make and check</b> Made to your numbers, measured against them, inspected and packed.</li>
      <li><b>Deliver</b> Dispatched with your dimension record so a remake is exact.</li>
    </ol>

    <h2>Why models instead of photographs</h2>
    <p>No NOOKMORPH product has been manufactured, so no photograph of one exists. Rather than borrow a picture of something else, every product image on this site is a 3D model built from that product's own measurements. When real products exist and are photographed, photographs will replace the stills.</p>

    <h2>What is proposed, and what is real</h2>
    <ul class="clean">
      <li>Real: the design concepts, the measurement logic, the pricing model and the material limits.</li>
      <li>Proposed: every product, every price, every delivery window and every policy on this site.</li>
      <li>Absent: stock, customers, reviews, certifications and a payment gateway.</li>
    </ul>

    <h2>Materials and limits</h2>
    <p>Printed plastic, birch ply, acrylic, canvas, coated fabric, vinyl and cast mineral, chosen by the job. Nothing is food-contact, load-bearing or suitable for children. Each product page repeats the limits that apply to it.</p>
  </div>
</section>`;
  return layout({ title: 'About · NOOKMORPH', description: 'How made-to-fit works, and what is proposed versus real.', path: '/about/', body, active: 'How it works' });
}

export function faqsPage() {
  const items = [
    ['Can I buy anything here?',
      'No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.',
      '<span data-when-payments-off>No. This is a concept storefront. Designs are proposed, no product has been manufactured, and payments are not open, so nothing can be charged.</span><span data-when-payments-on hidden>You can place an order and pay for it, but this is still a concept business: nothing has been manufactured, production is not set up, and no delivery date is promised.</span>'],
    ['Why are there models instead of photographs?', 'Because there is nothing to photograph. Each image is a 3D model built from the design\'s own measurements.'],
    ['Why does a big drawer cost more?', 'Printed bins are priced in sets that each cover up to 250 × 250 mm. A 450 × 500 mm drawer takes four sets. The laser-cut ply grid is one price up to 600 mm, so it is the better buy for large drawers.'],
    ['What do I need to measure?', 'Inside width, depth and usable height of the space, plus anything that obstructs it. Each product page lists exactly which measurements it needs.'],
    ['What if it does not fit?', 'If it does not fit the numbers on your order, we remake it at our cost. If the numbers were wrong, we remake it at cost with corrected measurements.'],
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
    title: 'FAQs · NOOKMORPH', description: 'Answers about fitting, delivery, returns and what this concept storefront can and cannot do.', path: '/faqs/', body, active: 'FAQs',
    jsonld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  });
}

export function contactPage() {
  const body = `<section class="wrap section narrow">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>Contact</span></nav>
  <h1>Contact</h1>
  <p class="lede">Your message goes straight to the person building NOOKMORPH.</p>
  <form id="contactForm" class="panel contact-form" novalidate>
    <label class="field"><span>What is it about?</span><select name="topic"><option value="question">A question</option><option value="order">An order</option><option value="complaint">A complaint</option><option value="trade">Business or bulk</option></select></label>
    <label class="field"><span>Name</span><input name="name" autocomplete="name" required maxlength="120"></label>
    <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required maxlength="160"></label>
    <label class="field" data-order-field hidden><span>Order reference</span><input name="order" maxlength="40"></label>
    <label class="field"><span>Message</span><textarea name="message" rows="6" required maxlength="2000"></textarea></label>
    <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn primary lg" type="submit">Send message</button>
    <p id="contactStatus" role="status"></p>
  </form>
  <p class="small muted">Stored with the store's orders so it can be answered, and used for nothing else. <a class="link" href="${site.base}/policies/privacy/">Privacy</a> · <a class="link" href="${site.base}/policies/grievance/">Grievance redressal</a></p>
</section>`;
  return layout({ title: 'Contact · NOOKMORPH', description: 'Send NOOKMORPH a message.', path: '/contact/', body });
}

export function policyPage(key) {
  const p = policies[key];
  const body = `<section class="wrap section narrow">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${site.base}/">Home</a><span>/</span><span>${esc(p.title)}</span></nav>
  <h1>${esc(p.title)}</h1>
  <div class="prose">${p.body.map((para) => `<p>${esc(para)}</p>`).join('')}</div>
  <p class="small muted">Last updated ${'2026-12-22'}. This policy is proposed for a business that has not launched.</p>
</section>`;
  return layout({ title: p.title + ' · NOOKMORPH', description: p.title + ' for the NOOKMORPH concept storefront.', path: '/policies/' + key + '/', body });
}

export function wishlistPage() {
  const body = `<section class="wrap section">
  <h1>Wishlist</h1>
  <p class="lede">Saved in this browser only. No account is needed and nothing is sent anywhere.</p>
  <div class="product-grid" id="wishGrid"></div>
  <p class="empty" id="wishEmpty">Nothing saved yet. <a class="link" href="${site.base}/shop/">Browse designs</a>.</p>
</section>`;
  return layout({ title: 'Wishlist · NOOKMORPH', description: 'Your saved designs.', path: '/wishlist/', body });
}

export function accountPage() {
  const body = `<section class="wrap section narrow">
  <h1>Account</h1>
  <p class="lede">You do not need one. Each order has its own private link, given at checkout.</p>
  <div class="prose">
    <p>You can save your details in this browser to fill in checkout faster.</p>
  </div>
  <div class="panel">
    <h2>Checkout details</h2>
    <p class="small muted">Kept in this browser. Sent only with an order you place.</p>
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
  <div class="prose"><h2>Order history</h2><p class="empty-note"><span data-when-payments-off>Ordering is not open yet, so there are none.</span><span data-when-payments-on hidden>Orders placed in this browser are listed below.</span></p><ul id="orderList" class="clean"></ul></div>
</section>`;
  return layout({ title: 'Account · NOOKMORPH', description: 'Local checkout details for the concept storefront.', path: '/account/', body });
}

export function notFoundPage() {
  const body = `<section class="wrap section narrow"><h1>Page not found</h1><p class="lede">That URL does not exist on this storefront.</p><a class="btn primary" href="${site.base}/shop/">Shop all designs</a></section>`;
  return layout({ title: 'Not found · NOOKMORPH', description: 'Page not found.', path: '/404.html', body });
}
