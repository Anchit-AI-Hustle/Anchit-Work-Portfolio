/* NOOKMORPH storefront client.
 *
 * The cart, wishlist and the details typed into checkout live in this browser's
 * storage. The one thing that is not local is the order itself: at Place order
 * the bag is sent to the store's own server, which prices
 * it again from the catalogue, opens a Razorpay order, and marks the order paid
 * only after Razorpay's signature and Razorpay's own payment record agree. This
 * file never decides that a payment succeeded.
 */
import { setsNeeded, measurementError } from './fit.mjs';
import { coupons, shippingRules, zones } from './rules.mjs';
import { plan } from './plan.mjs';

(function () {
  var BASE = __BASE__;
  var RULES = { freeAbove: shippingRules.freeAbove, flat: shippingRules.flat, codFee: shippingRules.codFee, codLimit: shippingRules.codLimit, gst: shippingRules.gstRate };
  var COUPONS = {}; coupons.forEach(function (c) { COUPONS[c.code] = c; });

  var CATALOGUE = window.NM_CATALOGUE || [];

  /* ---------------- storage ---------------- */
  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  var state = {
    cart: read('nm_cart', []),
    wish: read('nm_wish', []),
    coupon: read('nm_coupon', null),
    profile: read('nm_profile', {})
  };
  /* Bags saved before sizes travelled with each line, or for a design that is
   * no longer sold, are tidied once here. */
  state.cart = state.cart.filter(function (l) { return l && find(l.sku); }).map(function (l) {
    var p = find(l.sku);
    return { id: l.id || newId(), sku: l.sku, qty: Math.max(1, Math.min(9, Number(l.qty) || 1)), finish: p.finishes.some(function (f) { return f.name === l.finish; }) ? l.finish : p.finishes[0].name, m: l.m || {} };
  });
  function newId() { return Math.random().toString(36).slice(2, 9); }
  function persist() { write('nm_cart', state.cart); write('nm_wish', state.wish); write('nm_coupon', state.coupon); }

  function money(n) { return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0)); }
  function find(sku) { return CATALOGUE.filter(function (p) { return p.sku === sku; })[0]; }

  /* ---------------- pricing ---------------- */
  function lines() {
    return state.cart.map(function (l) {
      var p = find(l.sku);
      if (!p) return null;
      var sets = setsNeeded(p, l.m);
      return { id: l.id, p: p, qty: l.qty, finish: l.finish, m: l.m, sets: sets, unit: p.price * sets, total: p.price * sets * l.qty };
    }).filter(Boolean);
  }
  function subtotal() { return lines().reduce(function (s, l) { return s + l.total; }, 0); }

  function totals(opts) {
    opts = opts || {};
    var items = lines();
    var sub = subtotal();
    var itemCount = items.reduce(function (s, l) { return s + l.qty; }, 0);
    var discount = 0;
    var freeShip = sub >= RULES.freeAbove;
    var c = state.coupon && COUPONS[state.coupon];
    var couponNote = '';

    if (c) {
      if (c.minOrder && sub < c.minOrder) {
        couponNote = 'Code needs a minimum order of ' + money(c.minOrder) + '.';
      } else if (c.kind === 'percent') {
        if (c.prepaidOnly && opts.payment === 'cod') couponNote = 'This code is prepaid only, so it does not apply to cash on delivery.';
        else discount = Math.min(Math.round(sub * c.value / 100), c.maxDiscount || Infinity);
      } else if (c.kind === 'bundle') {
        if (itemCount < c.minItems) couponNote = 'Needs at least ' + c.minItems + ' items.';
        else {
          var prices = items.map(function (l) { return l.unit; }).sort(function (a, b) { return a - b; });
          discount = Math.round(prices[0] * c.value / 100);
        }
      } else if (c.kind === 'shipping') {
        freeShip = true;
      }
    }

    var afterDiscount = Math.max(0, sub - discount);
    var shipping = itemCount === 0 ? 0 : (freeShip ? 0 : RULES.flat);
    var codFee = opts.payment === 'cod' ? RULES.codFee : 0;
    var taxable = afterDiscount;
    var gstIncluded = Math.round(taxable - taxable / (1 + RULES.gst / 100));
    var total = afterDiscount + shipping + codFee;

    return {
      items: items, itemCount: itemCount, sub: sub, discount: discount, shipping: shipping,
      codFee: codFee, total: total, freeShip: freeShip, gstIncluded: gstIncluded, couponNote: couponNote,
      codBlocked: total > RULES.codLimit
    };
  }

  /* ---------------- rendering: cart ---------------- */
  function sizesText(l) {
    var have = l.p.fields.filter(function (f) { return l.m[f.label]; });
    if (measurementError(l.p, l.m)) return '<span class="need">Sizes needed at checkout</span>';
    return have.map(function (f) { return f.type === 'text' ? esc(l.m[f.label]) : esc(l.m[f.label]) + ' mm'; }).join(' × ');
  }
  function cartLineHTML(l) {
    var name = esc(l.p.name);
    return '<div class="cart-line">' +
      '<img class="mini" src="' + pic(l.p.sku) + '" width="64" height="54" alt="">' +
      '<div><h4><a href="' + BASE + '/p/' + l.p.sku + '/">' + name + '</a></h4>' +
      '<p class="meta">' + esc(l.finish) + '<br>' + sizesText(l) + (l.sets > 1 ? '<br>' + l.sets + ' sets at ' + money(l.p.price) : '') + '</p>' +
      '<div class="line-qty"><button data-qty-line="-1" data-id="' + l.id + '" aria-label="One fewer ' + name + '">−</button><span>' + l.qty + '</span><button data-qty-line="1" data-id="' + l.id + '" aria-label="One more ' + name + '"' + (l.qty >= 9 ? ' disabled' : '') + '>+</button></div>' +
      '</div>' +
      '<div class="line-end"><div class="num">' + money(l.total) + '</div><button class="remove" data-remove="' + l.id + '" aria-label="Remove ' + name + '">Remove</button></div>' +
      '</div>';
  }
  function pic(sku) { return BASE + '/models/' + sku + '.webp'; }

  function summaryHTML(t, opts) {
    opts = opts || {};
    var rows = '';
    rows += '<div class="sum-row"><span>Subtotal</span><span class="num">' + money(t.sub) + '</span></div>';
    if (t.discount) rows += '<div class="sum-row discount"><span>Coupon ' + (state.coupon || '') + '</span><span class="num">−' + money(t.discount) + '</span></div>';
    rows += '<div class="sum-row"><span>Shipping</span><span class="num">' + (t.shipping ? money(t.shipping) : 'Free') + '</span></div>';
    if (t.codFee) rows += '<div class="sum-row"><span>COD handling</span><span class="num">' + money(t.codFee) + '</span></div>';
    rows += '<div class="sum-row total"><span>Total payable</span><span class="num">' + money(t.total) + '</span></div>';
    rows += '<p class="small muted" style="margin:6px 0 0">Includes ' + money(t.gstIncluded) + ' GST (18%, included in the prices shown).</p>';
    if (!t.freeShip && t.itemCount) rows += '<p class="small muted" style="margin:6px 0 0">Add ' + money(RULES.freeAbove - t.sub) + ' for free shipping.</p>';
    if (opts.withCoupon) {
      rows = '<div class="coupon-row"><input data-coupon placeholder="Coupon code" value="' + (state.coupon || '') + '" aria-label="Coupon code"><button class="btn" data-apply-coupon>Apply</button></div>' +
        '<p class="coupon-msg ' + (t.couponNote ? 'bad' : 'ok') + '" data-coupon-msg>' + (t.couponNote || (state.coupon ? 'Code applied.' : 'Try FIRST10, or BUNDLE2 with two items.')) + '</p>' + rows;
    }
    return rows;
  }

  function renderCart() {
    var t = totals({ payment: currentPayment() });
    var drawerBody = document.getElementById('cartDrawerBody');
    var drawerFoot = document.getElementById('cartDrawerFoot');
    var pageBody = document.getElementById('cartPageBody');
    var pageSum = document.getElementById('cartSummary');

    if (!t.itemCount) {
      var empty = '<p class="empty-note"><b>Your bag is empty.</b><br>Add a design to see it here. <a class="link" href="' + BASE + '/shop/">Browse designs</a></p>';
      if (drawerBody) drawerBody.innerHTML = empty;
      if (drawerFoot) drawerFoot.innerHTML = '';
      if (pageBody) pageBody.innerHTML = empty;
      if (pageSum) pageSum.innerHTML = '';
    } else {
      var list = t.items.map(function (l) { return cartLineHTML(l); }).join('');
      if (drawerBody) drawerBody.innerHTML = list;
      if (drawerFoot) drawerFoot.innerHTML = summaryHTML(t, { withCoupon: true }) +
        '<a class="btn primary lg" style="width:100%;margin-top:10px" href="' + BASE + '/checkout/">Checkout</a>' +
        '<a class="btn ghost" style="width:100%;margin-top:6px" href="' + BASE + '/cart/">View bag</a>';
      if (pageBody) pageBody.innerHTML = list;
      if (pageSum) pageSum.innerHTML = '<h2 style="font-size:16px;margin-bottom:8px">Order summary</h2>' + summaryHTML(t, { withCoupon: true }) +
        '<a class="btn primary lg" style="width:100%;margin-top:12px" href="' + BASE + '/checkout/">Proceed to checkout</a>';
    }
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = t.itemCount; });
    var chk = document.getElementById('checkoutSummary');
    if (chk) renderCheckoutSummary();
  }

  function currentPayment() {
    var el = document.querySelector('input[name="pay"]:checked');
    return el ? el.value : null;
  }

  /* ---------------- cart actions ---------------- */
  function add(sku, qty, finish, m) {
    var p = find(sku);
    if (!p) return;
    finish = finish || p.finishes[0].name; m = m || {};
    var key = JSON.stringify(m);
    var line = state.cart.filter(function (l) { return l.sku === sku && l.finish === finish && JSON.stringify(l.m) === key; })[0];
    if (line) line.qty = Math.min(9, line.qty + (qty || 1));
    else state.cart.push({ id: newId(), sku: sku, qty: Math.min(9, qty || 1), finish: finish, m: m });
    persist(); renderCart();
  }
  function setQty(id, delta) {
    state.cart.forEach(function (l) { if (l.id === id) l.qty = Math.min(9, l.qty + delta); });
    state.cart = state.cart.filter(function (l) { return l.qty > 0; });
    var from = document.activeElement && document.activeElement.closest('#cartDrawer, #cartPageBody');
    persist(); renderCart(); renderMeasureFields();
    // The list is drawn again, so put the keyboard back where it was.
    if (from) (from.querySelector('[data-qty-line="' + delta + '"][data-id="' + id + '"]:not([disabled])') || from.querySelector('[data-id="' + id + '"]') || from.querySelector('a, button') || from).focus();
  }
  function removeLine(id) {
    state.cart = state.cart.filter(function (l) { return l.id !== id; });
    persist(); renderCart(); renderMeasureFields();
  }

  /* ---------------- wishlist ---------------- */
  function toggleWish(sku) {
    var i = state.wish.indexOf(sku);
    if (i > -1) state.wish.splice(i, 1); else state.wish.push(sku);
    persist(); syncWishButtons(); renderWishGrid();
    toast(i > -1 ? 'Removed from wishlist' : 'Saved to wishlist');
  }
  function syncWishButtons() {
    document.querySelectorAll('[data-wish]').forEach(function (b) {
      var on = state.wish.indexOf(b.getAttribute('data-wish')) > -1;
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? '♥' : '♡';
    });
    document.querySelectorAll('[data-wish-count]').forEach(function (el) { el.textContent = state.wish.length; });
  }
  function renderWishGrid() {
    var grid = document.getElementById('wishGrid');
    if (!grid) return;
    var empty = document.getElementById('wishEmpty');
    var items = state.wish.map(find).filter(Boolean);
    if (!items.length) { grid.innerHTML = ''; if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    grid.innerHTML = items.map(function (p) {
      return '<article class="card"><a class="card-media" href="' + BASE + '/p/' + p.sku + '/" aria-label="' + esc(p.name) + '"><img src="' + pic(p.sku) + '" width="640" height="544" loading="lazy" alt=""></a>' +
        '<div class="card-body"><h3><a href="' + BASE + '/p/' + p.sku + '/">' + esc(p.name) + '</a></h3><p class="card-problem">' + esc(p.problem) + '</p>' +
        '<div class="card-actions"><span class="price">' + money(p.price) + '</span><button class="icon-btn wish" data-wish="' + p.sku + '" aria-label="Remove ' + esc(p.name) + ' from wishlist" aria-pressed="true">♥</button><a class="btn primary" href="' + BASE + '/p/' + p.sku + '/">Set your size</a></div></div></article>';
    }).join('');
    syncWishButtons();
  }

  /* ---------------- drawer / search ---------------- */
  var before = null;
  function openPanel(id, first) {
    var d = document.getElementById(id);
    if (!d || !d.hidden) return;
    before = document.activeElement; d.hidden = false;
    document.body.style.overflow = 'hidden';
    var f = d.querySelector(first); if (f) f.focus();
  }
  function closePanel(id) {
    var d = document.getElementById(id);
    if (!d || d.hidden) return;
    d.hidden = true; document.body.style.overflow = '';
    if (before && before.isConnected) before.focus();
  }
  function openCart() { renderCart(); openPanel('cartDrawer', '[data-close-cart]'); }
  function closeCart() { closePanel('cartDrawer'); }
  function openSearch() { openPanel('searchPanel', '#siteSearch'); runSearch((document.getElementById('siteSearch') || {}).value); }
  function closeSearch() { closePanel('searchPanel'); }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var d = document.querySelector('#cartDrawer:not([hidden]), #searchPanel:not([hidden])'); if (!d) return;
    var f = Array.prototype.filter.call(d.querySelectorAll('a[href],button:not([disabled]),input'), function (x) { return x.offsetParent; });
    if (!f.length) return;
    var last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); f[0].focus(); }
  });
  function runSearch(q) {
    var out = document.getElementById('searchResults');
    if (!out) return;
    var term = (q || '').trim().toLowerCase();
    if (!term) { out.innerHTML = '<p class="small muted">Type to search ' + CATALOGUE.length + ' designs by name, room or problem.</p>'; return; }
    var hits = CATALOGUE.filter(function (p) {
      return (p.name + ' ' + p.collection + ' ' + p.problemTag + ' ' + p.problem + ' ' + p.useCase).toLowerCase().indexOf(term) > -1;
    }).slice(0, 8);
    out.innerHTML = hits.length
      ? hits.map(function (p) { return '<a class="search-hit" href="' + BASE + '/p/' + p.sku + '/"><img src="' + pic(p.sku) + '" width="56" height="48" alt=""><b>' + p.name + '</b><span>' + p.collection + ' · ' + money(p.price) + '</span></a>'; }).join('')
      : '<p class="small muted">No design matches "' + esc(term) + '". Try a room, a problem, or a word like drawer, cable, shelf.</p>';
  }

  /* ---------------- toast ---------------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------------- pincode ---------------- */
  function checkPin(input, out) {
    var v = (input.value || '').replace(/\D/g, '');
    if (v.length !== 6) { out.textContent = 'Enter a 6-digit pincode.'; out.style.color = 'var(--warn)'; return; }
    var zone = zones[Number(v[0])];
    if (!zone) { out.textContent = 'That pincode does not look like an Indian delivery pincode.'; out.style.color = 'var(--warn)'; return; }
    out.innerHTML = '<b>Estimate:</b> made in 5–9 working days, then ' + zone.days[0] + '–' + zone.days[1] + ' days in transit. This is a zone estimate, not a courier commitment.';
    out.style.color = '';
  }

  /* ---------------- shop filters ---------------- */
  function initShop() {
    var grid = document.getElementById('productGrid');
    if (!grid) return;
    var f = { collection: '', problem: '', status: '', made: '', price: 999, q: '', sort: 'featured' };
    var original = Array.prototype.slice.call(grid.children);
    var params = new URLSearchParams(location.search);
    if (params.get('problem')) f.problem = params.get('problem');
    if (params.get('status')) f.status = params.get('status');
    if (params.get('made')) f.made = params.get('made');
    if (params.get('q')) f.q = params.get('q');
    var path = location.pathname.replace(/\/$/, '');
    var m = path.match(/collections\/([^/]+)$/);
    if (m) f.collection = m[1];

    function apply() {
      var cards = Array.prototype.slice.call(grid.children);
      var shown = 0;
      cards.forEach(function (c) {
        var p = find(c.getAttribute('data-product'));
        if (!p) return;
        var ok = (!f.collection || p.collectionSlug === f.collection)
          && (!f.problem || p.problemSlug === f.problem)
          && (!f.status || (f.status === 'pilot' && p.status === 'Pilot'))
          && (!f.made || p.method === f.made)
          && p.price <= f.price
          && (!f.q || (p.name + ' ' + p.problem + ' ' + p.problemTag + ' ' + p.collection + ' ' + p.useCase).toLowerCase().indexOf(f.q.toLowerCase()) > -1);
        c.hidden = !ok;
        if (ok) shown++;
      });
      var count = document.getElementById('resultCount'); if (count) count.textContent = shown;
      var empty = document.getElementById('emptyState'); if (empty) empty.hidden = shown > 0;
      var fc = document.querySelector('[data-filter-count]');
      var on = [f.problem, f.status, f.made, f.q, f.price < 999 ? 1 : '', m ? '' : f.collection].filter(Boolean).length;
      if (fc) fc.textContent = on ? '(' + on + ')' : '';
      if (f.sort === 'featured') original.forEach(function (c) { grid.appendChild(c); });
      else {
        var sorted = cards.slice().sort(function (a, b) {
          var pa = find(a.getAttribute('data-product')), pb = find(b.getAttribute('data-product'));
          if (f.sort === 'low') return pa.price - pb.price;
          if (f.sort === 'high') return pb.price - pa.price;
          return pa.name.localeCompare(pb.name);
        });
        sorted.forEach(function (c) { grid.appendChild(c); });
      }
    }

    function press() {
      ['collection', 'problem', 'status', 'made'].forEach(function (k) {
        document.querySelectorAll('button[data-' + k + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + k) === f[k])); });
      });
    }
    document.getElementById('filterForm').addEventListener('click', function (e) {
      var b = e.target.closest('button.chip'); if (!b) return;
      ['collection', 'problem', 'status', 'made'].forEach(function (k) { if (b.hasAttribute('data-' + k)) f[k] = b.getAttribute('data-' + k); });
      press(); apply();
    });
    document.getElementById('filterForm').addEventListener('submit', function (e) { e.preventDefault(); });
    var box = document.getElementById('filterBox');
    if (box && window.matchMedia('(min-width:900px)').matches) box.open = true;
    var price = document.getElementById('fPrice');
    if (price) price.addEventListener('input', function () {
      f.price = Number(price.value);
      var out = document.getElementById('fPriceOut'); if (out) out.textContent = money(f.price);
      apply();
    });
    var search = document.getElementById('fSearch');
    if (search) search.addEventListener('input', function () { f.q = search.value; apply(); });
    var sort = document.getElementById('fSort');
    if (sort) sort.addEventListener('change', function () { f.sort = sort.value; apply(); });
    var reset = document.getElementById('fReset');
    if (reset) reset.addEventListener('click', function (e) {
      e.preventDefault();
      f = { collection: m ? m[1] : '', problem: '', status: '', made: '', price: 999, q: '', sort: f.sort };
      press();
      if (search) search.value = '';
      if (price) price.value = 999;
      var out = document.getElementById('fPriceOut'); if (out) out.textContent = money(999);
      apply();
    });
    var clearEmpty = document.getElementById('clearFromEmpty');
    if (clearEmpty) clearEmpty.addEventListener('click', function () { if (reset) reset.click(); });

    if (search) search.value = f.q;
    press(); apply();
  }

  /* ---------------- pdp ---------------- */
  function initPdp() {
    var qty = document.getElementById('qty');
    document.querySelectorAll('[data-qty]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!qty) return;
        qty.value = Math.max(1, Math.min(9, Number(qty.value) + Number(b.getAttribute('data-qty'))));
      });
    });
    var tabs = document.querySelectorAll('.pdp-tabs button');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        document.querySelectorAll('.pdp-panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== t.getAttribute('data-tab'); });
      });
    });
    var pin = document.getElementById('pin');
    var pinBtn = document.querySelector('[data-check-pin]');
    if (pin && pinBtn) pinBtn.addEventListener('click', function () { checkPin(pin, document.getElementById('pinOut')); });
    var form = document.getElementById('pdpForm');
    if (!form) return;
    var p = find(document.getElementById('pdp').getAttribute('data-sku'));
    var view = stages.pdpStage, msg = document.getElementById('fitMsg'), alt = document.getElementById('altMsg'), touched = false;
    var fields = Array.prototype.slice.call(form.querySelectorAll('[data-field]'));
    function given() { var m = {}; fields.forEach(function (i) { var v = i.value.trim(); if (v) m[i.getAttribute('data-field')] = v; }); return m; }
    function update() {
      var m = given(), sets = setsNeeded(p, m), dims = {}, err = measurementError(p, m);
      fields.forEach(function (i) {
        var f = p.fields.filter(function (x) { return x.label === i.getAttribute('data-field'); })[0], v = Number(i.value);
        var bad = f.type === 'mm' && i.value !== '' && !(v >= f.min && v <= f.max);
        i.setAttribute('aria-invalid', String(bad));
        if (f.type === 'mm' && /[wdh]/.test(f.role)) dims[f.role] = v >= f.min && v <= f.max ? v : f.def;
      });
      view.size(dims, p, m);
      document.querySelectorAll('[data-price]').forEach(function (x) { x.textContent = money(p.price * sets); });
      if (!Object.keys(m).length && !touched) return;
      if (err) { msg.textContent = err; msg.className = 'fit-msg' + (fields.some(function (i) { return i.getAttribute('aria-invalid') === 'true'; }) || touched ? ' bad' : ''); }
      else { msg.className = 'fit-msg good'; msg.textContent = 'We can make this.' + (sets > 1 ? ' It takes ' + sets + ' sets, each covering up to 250 × 250 mm.' : ''); }
      var ply = find('NM-LASE-01');
      alt.hidden = !(sets > 1 && p.sku !== ply.sku && dims.w <= 600 && dims.d <= 600 && (p.form === 'tray' || p.form === 'divider') && p.price * sets > ply.price);
      if (!alt.hidden) alt.innerHTML = 'For a drawer this big, <a href="' + BASE + '/p/' + ply.sku + '/">the ply grid</a> does it for <b>' + money(ply.price) + '</b>.';
    }
    form.addEventListener('input', function (e) { if (e.target.hasAttribute('data-field')) update(); });
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-finish]'); if (!b) return;
      form.querySelectorAll('[data-finish]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      form.querySelector('[data-finish-name]').textContent = b.getAttribute('data-finish');
      view.finish(b.getAttribute('data-hex'));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); touched = true;
      var m = given(), err = measurementError(p, m);
      if (err) {
        update();
        var first = fields.filter(function (i) { return !i.value.trim() || i.getAttribute('aria-invalid') === 'true'; })[0];
        if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center' }); }
        return;
      }
      add(p.sku, Number(qty.value) || 1, form.querySelector('[data-finish][aria-pressed="true"]').getAttribute('data-finish'), m);
      openCart();
    });
    var tools = document.querySelector('.stage-tools');
    view.ready(function (v) {
      tools.hidden = false;
      tools.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tool]'); if (!b) return;
        var t = b.getAttribute('data-tool'), on = b.getAttribute('aria-pressed') !== 'true';
        if (t === 'apart') v.set({ explode: on ? 1 : 0 });
        if (t === 'marks') v.set({ marks: on ? 1 : 0, holder: on ? 1 : 0 });
        if (t === 'build') { v.set({ explode: 0 }); v.replay(); }
        if (t === 'reset') v.set({ explode: 0, marks: 0, holder: 0, yaw: -0.62, pitch: 0.52 });
        tools.querySelectorAll('[aria-pressed]').forEach(function (x) { if (x === b) x.setAttribute('aria-pressed', String(on)); else if (t === 'reset' || (t === 'build' && x.getAttribute('data-tool') === 'apart')) x.setAttribute('aria-pressed', 'false'); });
      });
    });
    var sticky = document.querySelector('.mobile-buy'), row = form.querySelector('.buy-row');
    if (sticky) new IntersectionObserver(function (es) { sticky.classList.toggle('show', !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }).observe(row);
  }

  /* ---------------- the live stage ---------------- */
  /* Everyone sees the still at once. The 3D code is fetched only when a stage
   * is near the screen, and on a small phone only when it is asked for. */
  var stages = {}, small = window.matchMedia('(max-width:480px)').matches, saver = navigator.connection && navigator.connection.saveData;
  function canDraw() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }
  function initStages() {
    document.querySelectorAll('[data-viewer]').forEach(function (el) {
      var o = JSON.parse(el.getAttribute('data-viewer')), live = null, waiting = [], pending = {}, asked = false;
      var btn = el.querySelector('.stage-load'), flat = el.querySelector('.stage-plan');
      function start() {
        if (asked) return; asked = true; btn.hidden = true;
        import(BASE + '/assets/viewer.js?v=' + __VERSION__).then(function (lib) {
          o.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          o.onLost = function () { el.classList.remove('is-live'); live = null; };
          live = lib.mount(el.querySelector('.stage-live'), o);
          live.set(pending); el.classList.add('is-live'); flat.hidden = true;
          waiting.forEach(function (f) { f(live); });
        }).catch(function () { el.classList.remove('is-live'); });
      }
      stages[el.id] = {
        size: function (d, p, m) { pending.dims = d; if (live) live.set({ dims: d }); else if (m && Object.keys(m).length) { flat.innerHTML = plan(p, m); flat.hidden = false; } },
        finish: function (h) { pending.finish = h; if (live) live.set({ finish: h, clear: o.clear }); },
        set: function (x) { Object.assign(pending, x); if (live) live.set(x); },
        ready: function (f) { if (live) f(live); else waiting.push(f); }
      };
      if (o.story && small) return;
      if (!canDraw()) return;
      if (small || saver) { btn.hidden = false; btn.addEventListener('click', start); return; }
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); (window.requestIdleCallback || setTimeout)(start, { timeout: 900 }); } }, { rootMargin: '300px' });
      io.observe(el);
    });
  }

  /* ---------------- home ---------------- */
  function initHome() {
    var form = document.getElementById('heroForm');
    if (!form) return;
    var p = find(form.getAttribute('data-sku')), ply = find(form.getAttribute('data-alt')), dials = Array.prototype.slice.call(form.querySelectorAll('[data-dial]'));
    var word = document.querySelector('[data-stretch]'), wide = dials[0];
    function read() { var m = {}; dials.forEach(function (d) { m[d.getAttribute('data-label')] = d.value; }); return m; }
    function draw(e) {
      var m = read(), dims = {}, sets = setsNeeded(p, m);
      dials.forEach(function (d) { dims[d.getAttribute('data-dial')] = Number(d.value); form.querySelector('[data-out="' + d.getAttribute('data-dial') + '"]').textContent = d.value + ' mm'; });
      word.style.fontStretch = (62 + (wide.value - wide.min) / (wide.max - wide.min) * 63).toFixed(0) + '%';
      form.querySelector('[data-hero-price]').textContent = money(p.price * sets);
      form.querySelector('[data-hero-sets]').textContent = sets === 1 ? 'One set covers this drawer.' : 'This drawer takes ' + sets + ' sets.';
      form.querySelector('[data-hero-alt]').hidden = !(p.price * sets > ply.price && sets > 1 && dims.w <= 600 && dims.d <= 600);
      if (e) stages.heroStage.size(dims, p, m);
    }
    form.addEventListener('input', draw);
    form.addEventListener('submit', function (e) { e.preventDefault(); add(p.sku, 1, null, read()); openCart(); });
    draw();

    /* The story moves in whole steps: each one is a finished picture. */
    var steps = document.querySelectorAll('[data-scene]'), now = '';
    var POSE = {
      1: { show: 0, holder: 1, marks: 1, explode: 0, build: 1, pitch: 0.7, yaw: -0.62 }, 2: { show: 1, holder: 1, marks: 0, explode: 1, build: 1, pitch: 0.5, yaw: -0.4 },
      3: { show: 1, holder: 0, marks: 0, explode: 0, build: 1, pitch: 0.45, yaw: -0.8 }, 4: { show: 1, holder: 0, marks: 1, explode: 0, build: 1, pitch: 1.05, yaw: -0.3 }, 5: { show: 1, holder: 1, marks: 0, explode: 0, build: 1, pitch: 0.6, yaw: -0.62 }
    };
    function scene(n) {
      if (n === now) return; now = n;
      steps.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-scene') === n); });
      stages.storyStage.set(POSE[n]);
      stages.storyStage.ready(function (v) { if (now === n && n === '3') v.replay(); });
    }
    if (!small && steps.length) {
      stages.storyStage.set(POSE[1]); steps[0].classList.add('is-on');
      var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) scene(x.target.getAttribute('data-scene')); }); }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------------- contact ---------------- */
  function initContact() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var out = document.getElementById('contactStatus'), ord = form.querySelector('[data-order-field]');
    var t = new URLSearchParams(location.search).get('topic'); if (t) form.topic.value = t;
    function topic() { ord.hidden = form.topic.value === 'question' || form.topic.value === 'trade'; }
    form.topic.addEventListener('change', topic); topic();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type=submit]'), body = {};
      new FormData(form).forEach(function (v, k) { body[k] = v; });
      btn.disabled = true; out.textContent = 'Sending…'; out.className = '';
      api('/contact', { method: 'POST', body: JSON.stringify(body) }).then(function () {
        form.reset(); topic(); out.className = 'fit-msg good'; out.textContent = 'Sent. You will get a reply by email.';
      }).catch(function (err) { out.className = 'fit-msg bad'; out.textContent = err.message + ' Your message is still here.'; }).then(function () { btn.disabled = false; });
    });
  }

  /* ---------------- checkout ---------------- */
  function renderCheckoutSummary() {
    var box = document.getElementById('checkoutSummary');
    if (!box) return;
    var t = totals({ payment: currentPayment() });
    if (!t.itemCount) {
      box.innerHTML = '<p class="empty-note"><b>Nothing in the bag.</b> <a class="link" href="' + BASE + '/shop/">Browse designs</a></p>';
      var btn = document.getElementById('payBtn'); if (btn) btn.disabled = true;
      return;
    }
    box.innerHTML = '<h2 style="font-size:16px;margin-bottom:8px">Order summary</h2>' +
      t.items.map(function (l) { return '<div class="sum-row"><span>' + esc(l.p.name) + (l.sets > 1 ? ' (' + l.sets + ' sets)' : '') + ' × ' + l.qty + '</span><span class="num">' + money(l.total) + '</span></div>'; }).join('') +
      summaryHTML(t, { withCoupon: true }) +
      gatewayNoteHTML();
    var btn = document.getElementById('payBtn'); if (btn) { btn.disabled = false; btn.textContent = payLabel(); }
  }
  function payLabel() { return 'Place order, ' + money(totals({ payment: currentPayment() }).total); }

  function renderMeasureFields() {
    var box = document.getElementById('measureFields');
    if (!box) return;
    var items = lines();
    box.innerHTML = items.map(function (l) {
      return '<div class="measure-item" data-line="' + l.id + '"><h4>' + esc(l.p.name) + '</h4><div class="measure-inputs">' + l.p.fields.map(function (f, i) {
        var v = esc(l.m[f.label] || ''), a = 'data-measure="' + esc(f.label) + '" name="m_' + l.id + '_' + i + '" value="' + v + '" required';
        return '<label class="field"><span>' + esc(f.label) + (f.type === 'mm' ? ' (mm)' : '') + '</span>' +
          (f.type === 'mm' ? '<input type="number" inputmode="decimal" step="any" min="' + f.min + '" max="' + f.max + '" ' + a + '>' : '<input maxlength="300" ' + a + '>') + '</label>';
      }).join('') + '</div></div>';
    }).join('') || '<p class="small muted">Add something to your bag first.</p>';
  }

  function initCheckout() {
    var form = document.getElementById('checkoutForm');
    if (!form) return;
    renderMeasureFields();
    form.addEventListener('input', function (e) {
      if (!e.target.hasAttribute('data-measure')) return;
      var id = e.target.closest('[data-line]').getAttribute('data-line');
      state.cart.forEach(function (l) { if (l.id === id) { l.m = Object.assign({}, l.m); if (e.target.value.trim()) l.m[e.target.getAttribute('data-measure')] = e.target.value.trim(); else delete l.m[e.target.getAttribute('data-measure')]; } });
      persist(); renderCart();
    });
    var profile = state.profile || {};
    ['name', 'email', 'phone', 'pincode'].forEach(function (k) {
      if (form[k] && profile[k]) form[k].value = profile[k];
    });
    form.addEventListener('change', function (e) {
      if (e.target.name === 'pay') {
        renderCheckoutSummary();
        var codBlocked = totals({ payment: 'cod' }).codBlocked;
        var note = document.getElementById('gatewayNote');
        if (e.target.value === 'cod' && codBlocked && note) {
          note.hidden = false;
          note.textContent = 'Cash on delivery is capped at ' + money(RULES.codLimit) + ' for this order. Choose UPI, card or net banking, or split the order.';
        } else if (note) { note.hidden = true; }
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = document.getElementById('gatewayNote');
      var btn = document.getElementById('payBtn');
      var t = totals({ payment: currentPayment() });
      if (!t.itemCount) return;
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var method = currentPayment();
      if (method === 'cod' && t.codBlocked) {
        note.hidden = false;
        note.textContent = 'Cash on delivery is capped at ' + money(RULES.codLimit) + ' for this order.';
        return;
      }
      if (!CONFIG.payments || !CONFIG.payments.enabled) {
        note.hidden = false;
        note.textContent = 'Payments are not switched on yet, so nothing can be charged. The bag is unchanged.';
        return;
      }
      var payloadItems = lines().map(function (l) { return { sku: l.p.sku, qty: l.qty, finish: l.finish, measurements: l.m }; });
      var wrong = lines().map(function (l) { return measurementError(l.p, l.m); }).filter(Boolean)[0];
      if (wrong) { note.hidden = false; note.textContent = wrong; return; }
      btn.disabled = true; btn.textContent = 'Creating your order…';
      note.hidden = false; note.textContent = 'Sending the order to the server…';
      api('/order', {
        method: 'POST',
        body: JSON.stringify({
          items: payloadItems,
          coupon: state.coupon || null,
          method: method,
          contact: { name: form.name.value, email: form.email.value, phone: form.phone.value },
          address: { address: form.address.value, city: form.city.value, state: form.state.value, pincode: form.pincode.value },
          idempotencyKey: idempotencyKey([method, form.name.value, form.email.value, form.phone.value, form.address.value, form.city.value, form.state.value, form.pincode.value])
        })
      }).then(function (res) {
        var placed = read('nm_orders', []); placed.unshift({ ref: res.order.ref, token: res.accessToken, at: Date.now() }); write('nm_orders', placed.slice(0, 20));
        write('nm_profile', { name: form.name.value, email: form.email.value, phone: form.phone.value, pincode: form.pincode.value });
        if (!res.payment && ['cod_placed', 'paid', 'authorized'].indexOf(res.order.status) < 0) throw new Error('The payment could not be opened. Try again in a moment.');
        if (!res.payment) {
          state.cart = []; state.coupon = null; persist();
          location.href = orderUrl(res.order.ref, res.accessToken);
          return;
        }
        note.textContent = 'Opening the Razorpay payment window…';
        return openRazorpay(res);
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = payLabel();
        note.innerHTML = '<b>No order was placed and nothing was charged.</b> ' + esc(err.message);
      });
    });
  }
  /* ---------------- order page ---------------- */
  function orderUrl(ref, token) {
    return BASE + '/order/?ref=' + encodeURIComponent(ref) + '&token=' + encodeURIComponent(token);
  }

  function initOrderPage() {
    var box = document.getElementById('orderBody');
    if (!box) return;
    var params = new URLSearchParams(location.search);
    var ref = params.get('ref');
    var token = params.get('token');
    if (!ref || !token) {
      box.innerHTML = '<p class="empty-note"><b>No order reference in this link.</b> An order page needs the link given when the order was placed. <a class="link" href="' + BASE + '/shop/">Browse designs</a></p>';
      return;
    }
    box.innerHTML = '<p class="small muted">Reading the order from the store…</p>';
    api('/order?ref=' + encodeURIComponent(ref) + '&token=' + encodeURIComponent(token))
      .then(function (payload) { renderOrder(payload.order); })
      .catch(function (err) {
        box.innerHTML = '<div class="state-card failure"><h2>That order could not be read</h2><p>' + esc(err.message) + '</p><p class="small muted">Nothing is shown that the store has not confirmed.</p></div>';
      });
  }

  function renderOrder(o) {
    var box = document.getElementById('orderBody');
    if (!box) return;
    var title = document.getElementById('orderTitle');
    if (title) title.textContent = 'Order ' + o.ref;
    var kind = { paid: 'success', authorized: 'pending', awaiting_payment: 'pending', cod_placed: 'pending', failed: 'failure', cancelled: 'failure' }[o.status] || 'pending';
    var next = {
      paid: 'Next: the measurements you sent are checked against the design, and only then does it go to production. No delivery date is promised yet.',
      authorized: 'Razorpay has authorised the payment but not captured it. The order is held, not confirmed, until the capture lands.',
      awaiting_payment: 'Razorpay has not confirmed a payment for this order. Nothing is charged until it does, and nothing is produced on an unpaid order.',
      cod_placed: 'Cash on delivery: nothing has been paid yet. The handling fee is part of the amount due on delivery.',
      failed: 'The payment did not go through and nothing was charged. Your bag is untouched, so you can retry from checkout.',
      cancelled: o.refund === 'sent' ? 'This order was cancelled and your payment has been refunded to the method you paid with.' : o.refund ? 'This order was cancelled. Your payment will be refunded to the method you paid with.' : 'This order was cancelled. Nothing was charged.'
    }[o.status] || '';
    var testLine = o.mode === 'test'
      ? '<p class="small muted"><b>Razorpay test mode.</b> This is a test order: no real money moves and nothing is made or sent.</p>'
      : '';
    var lines = o.items.map(function (i) {
      var m = Object.keys(i.measurements || {}).map(function (k) { return k + ': ' + i.measurements[k] + (/^[\d.]+$/.test(i.measurements[k]) ? ' mm' : ''); }).join(' · ');
      return '<div class="sum-row"><span>' + esc(i.name) + ' × ' + i.qty + (m ? '<br><small class="muted">' + esc(m) + '</small>' : '') + '</span><span class="num">' + money(i.lineTotal) + '</span></div>';
    }).join('');
    var totals = '<div class="sum-row"><span>Subtotal</span><span class="num">' + money(o.totals.subtotal) + '</span></div>' +
      (o.totals.discount ? '<div class="sum-row discount"><span>Coupon ' + esc(o.totals.coupon || '') + '</span><span class="num">−' + money(o.totals.discount) + '</span></div>' : '') +
      '<div class="sum-row"><span>Shipping</span><span class="num">' + (o.totals.shipping ? money(o.totals.shipping) : 'Free') + '</span></div>' +
      (o.totals.codFee ? '<div class="sum-row"><span>COD handling</span><span class="num">' + money(o.totals.codFee) + '</span></div>' : '') +
      '<div class="sum-row total"><span>Total</span><span class="num">' + money(o.totals.total) + '</span></div>';
    var payRef = o.payment && o.payment.paymentId
      ? '<div><dt>Razorpay payment</dt><dd>' + esc(o.payment.paymentId) + (o.payment.status ? ' (' + esc(o.payment.status) + ')' : '') + '</dd></div>'
      : '<div><dt>Razorpay payment</dt><dd>None confirmed</dd></div>';
    box.innerHTML =
      '<div class="state-card ' + kind + '">' +
        '<h2>' + esc(o.statusLabel) + '</h2>' +
        '<p>' + esc(next) + '</p>' + stageHTML(o) +
        '<dl class="spec-list">' +
          '<div><dt>Order</dt><dd>' + esc(o.ref) + '</dd></div>' +
          '<div><dt>Placed</dt><dd>' + esc(new Date(o.placedAt).toLocaleString('en-IN')) + '</dd></div>' +
          '<div><dt>Amount</dt><dd>' + money(o.totals.total) + ' · ' + esc(String(o.method || '').toUpperCase()) + '</dd></div>' +
          payRef +
          '<div><dt>Ship to</dt><dd>' + esc((o.address && [o.address.city, o.address.state, o.address.pincode].filter(Boolean).join(', ')) || 'not recorded') + '</dd></div>' +
        '</dl>' +
        testLine +
        '<h3 style="margin-top:18px;font-size:15px">Items</h3>' + lines + totals +
        '<p class="small muted" style="margin-top:12px"><a class="link" href="#" data-order-refresh>Refresh this status</a> · <a class="link" href="' + BASE + '/shop/">Keep shopping</a></p>' +
      '</div>';
    var refresh = box.querySelector('[data-order-refresh]');
    if (refresh) refresh.addEventListener('click', function (e) { e.preventDefault(); initOrderPage(); });
  }

  var STAGE_NAMES = { received: 'Order received', measured: 'Sizes confirmed', making: 'Being made', checked: 'Checked against your sizes', packed: 'Packed', dispatched: 'Dispatched', delivered: 'Delivered' };
  function stageHTML(o) {
    if (o.status !== 'paid' && o.status !== 'cod_placed') return '';
    if (o.stage === 'returned') return '<p><b>Returned to us.</b></p>';
    var keys = Object.keys(STAGE_NAMES), at = keys.indexOf(o.stage);
    var notes = {}; o.events.forEach(function (e) { if (e.type === 'stage') { var b = e.detail.split(' · '); notes[b[0]] = { t: e.at, n: b.slice(1).join(' · ') }; } });
    return '<ol class="track">' + keys.map(function (k, i) {
      var n = notes[k];
      return '<li class="' + (i <= at ? 'done' : '') + '"' + (i === at ? ' aria-current="step"' : '') + '><b>' + STAGE_NAMES[k] + '</b>' + (n ? '<span>' + esc(new Date(n.t).toLocaleDateString('en-IN')) + (n.n ? ' · ' + esc(n.n) : '') + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  /* ---------------- profile ---------------- */
  function initProfile() {
    var form = document.getElementById('profileForm');
    if (!form) return;
    var list = document.getElementById('orderList');
    if (list) list.innerHTML = read('nm_orders', []).map(function (o) { return '<li><a class="link" href="' + orderUrl(o.ref, o.token) + '">' + esc(o.ref) + '</a> <span class="muted small">' + new Date(o.at).toLocaleDateString('en-IN') + '</span></li>'; }).join('');
    var p = state.profile || {};
    Object.keys(p).forEach(function (k) { if (form[k]) form[k].value = p[k]; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      state.profile = { name: form.name.value, email: form.email.value, phone: form.phone.value, pincode: form.pincode.value };
      write('nm_profile', state.profile);
      var s = document.getElementById('profileStatus'); if (s) s.textContent = 'Saved in this browser.';
    });
    var clear = document.getElementById('clearProfile');
    if (clear) clear.addEventListener('click', function () {
      state.profile = {}; write('nm_profile', {});
      form.reset();
      var s = document.getElementById('profileStatus'); if (s) s.textContent = 'Cleared.';
    });
  }

  /* ---------------- global events ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var bundleBtn = t.closest('[data-add-bundle]');
    if (bundleBtn) {
      bundleBtn.getAttribute('data-add-bundle').split(',').forEach(function (s) { add(s, 1); });
      state.coupon = 'BUNDLE2'; persist();
      openCart();
      return;
    }
    var wishBtn = t.closest('[data-wish]');
    if (wishBtn) { toggleWish(wishBtn.getAttribute('data-wish')); return; }
    if (t.closest('[data-open-cart]')) { openCart(); return; }
    if (t.closest('[data-close-cart]')) { closeCart(); return; }
    if (t.closest('[data-open-search]')) { openSearch(); return; }
    if (t.closest('[data-close-search]')) { closeSearch(); return; }
    var qtyLine = t.closest('[data-qty-line]');
    if (qtyLine) { setQty(qtyLine.getAttribute('data-id'), Number(qtyLine.getAttribute('data-qty-line'))); return; }
    var rm = t.closest('[data-remove]');
    if (rm) { removeLine(rm.getAttribute('data-remove')); return; }
    var cardLink = t.closest('.card-media');
    if (cardLink) { var im = cardLink.querySelector('img'); if (im) im.style.viewTransitionName = 'piece'; }
    if (t.closest('[data-apply-coupon]')) {
      var spot = t.closest('.coupon-row'), input = spot.querySelector('input');
      var code = (input ? input.value : '').trim().toUpperCase();
      if (!code) { state.coupon = null; persist(); renderCart(); return; }
      if (!COUPONS[code]) { var m1 = spot.nextElementSibling; if (m1) { m1.textContent = 'That code is not valid.'; m1.className = 'coupon-msg bad'; } return; }
      state.coupon = code; persist(); renderCart();
      return;
    }
    if (t.id === 'cartDrawer') closeCart();
    if (t.id === 'searchPanel') closeSearch();
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'siteSearch') runSearch(e.target.value);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeCart(); closeSearch(); }
  });

  /* ---------------- server: config, orders, Razorpay ---------------- */
  var CONFIG = { payments: { enabled: false, mode: null, keyId: null } };

  function api(path, options) {
    options = options || {};
    return fetch(BASE + '/api' + path, {
      method: options.method || 'GET',
      headers: { 'content-type': 'application/json' },
      body: options.body
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (!r.ok || b.ok === false) { var e = new Error(b.error || ('The store answered ' + r.status + '.')); e.status = r.status; throw e; }
        return b;
      });
    });
  }

  function loadConfig() {
    return api('/config').then(function (c) {
      CONFIG = c;
      var bar = document.querySelector('[data-concept-bar]');
      if (bar && c.payments && c.payments.enabled) {
        bar.innerHTML = c.payments.mode === 'live'
          ? '<b>Concept storefront</b> · Designs are proposed, not manufactured. Orders are open: you are charged now, and production is not set up yet.'
          : '<b>Razorpay test mode</b> · Payments are connected with test keys. A test checkout runs end to end and no real money moves.';
      }
      var on = !!(c.payments && c.payments.enabled);
      document.querySelectorAll('[data-when-payments-off]').forEach(function (el) { el.hidden = on; });
      document.querySelectorAll('[data-when-payments-on]').forEach(function (el) { el.hidden = !on; });
      var foot = document.querySelector('[data-payments-note]');
      if (foot && c.payments && c.payments.enabled) {
        foot.textContent = c.payments.mode === 'live'
          ? 'Every product image is a 3D model render, not a photograph. Orders are recorded and charged; nothing is manufactured or shipped yet.'
          : 'Every product image is a 3D model render, not a photograph. Payments run in test mode: no real money moves.';
      }
      /* The page rendered before this answer arrived, so anything that depends on
       * the payment state is drawn again now. Without this the checkout keeps the
       * "payments are not switched on" note even when they are. */
      if (document.getElementById('checkoutSummary')) renderCart();
      return c;
    }).catch(function () { return CONFIG; });
  }

  function gatewayNoteHTML() {
    if (CONFIG.payments && CONFIG.payments.enabled) {
      return CONFIG.payments.mode === 'live'
        ? '<p class="small muted" style="margin-top:10px">You are charged when you place the order. It is confirmed only after Razorpay confirms the payment.</p>'
        : '<p class="small muted" style="margin-top:10px">Razorpay test mode: a test payment runs end to end and no real money moves.</p>';
    }
    return '<p class="small muted" style="margin-top:10px">Payments are not switched on for this store yet, so nothing can be charged.</p>';
  }

  function idempotencyKey(details) {
    var sig = JSON.stringify(state.cart) + JSON.stringify(details) + '|' + (state.coupon || '');
    var held = read('nm_idem', null);
    if (!held || held.sig !== sig || !held.key) {
      held = { sig: sig, key: 'nm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) };
      write('nm_idem', held);
    }
    return held.key;
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('The Razorpay payment window could not load. Check the connection and try again.')); };
      document.head.appendChild(s);
    });
  }

  function openRazorpay(res) {
    var note = document.getElementById('gatewayNote');
    var btn = document.getElementById('payBtn');
    function reset() { if (btn) { btn.disabled = false; btn.textContent = payLabel(); } }
    return loadScript('https://checkout.razorpay.com/v1/checkout.js').then(function () {
      var p = res.payment;
      var rzp = new window.Razorpay({
        key: p.keyId,
        order_id: p.orderId,
        amount: p.amount,
        currency: p.currency,
        name: p.name,
        description: p.description,
        prefill: p.prefill,
        theme: { color: '#0f3d33' },
        modal: {
          ondismiss: function () {
            reset();
            if (note) note.innerHTML = 'The payment window was closed before paying. The order is held unpaid, not confirmed. <a href="' + orderUrl(res.order.ref, res.accessToken) + '">See its status</a>.';
          }
        },
        handler: function (response) {
          if (note) note.textContent = 'Verifying the payment with Razorpay…';
          api('/order/verify', {
            method: 'POST',
            body: JSON.stringify({
              ref: res.order.ref,
              token: res.accessToken,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature
            })
          }).then(function () {
            state.cart = []; state.coupon = null; persist();
            location.href = orderUrl(res.order.ref, res.accessToken);
          }).catch(function () {
            /* Even when verification fails the order page is the truth: it reads
             * the row the server actually holds, never the browser's claim. */
            location.href = orderUrl(res.order.ref, res.accessToken);
          });
        }
      });
      rzp.on('payment.failed', function (resp) {
        reset();
        var why = (resp && resp.error && resp.error.description) || 'Razorpay refused the payment.';
        if (note) note.innerHTML = '<b>The payment failed.</b> ' + esc(why) + ' Nothing was charged and the bag is unchanged.';
      });
      rzp.open();
    }).catch(function (err) {
      reset();
      if (note) note.textContent = err.message;
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    loadConfig();
    initStages(); renderCart(); syncWishButtons(); renderWishGrid(); initShop(); initPdp(); initHome(); initCheckout(); initOrderPage(); initProfile(); initContact();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

})();
