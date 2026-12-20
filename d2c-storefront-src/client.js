/* NOOKMORPH storefront client.
 *
 * The cart, wishlist and the details typed into checkout live in this browser's
 * storage. The one thing that is not local is the order itself: at Place order
 * the bag is sent to the store's own server (/d2c-storefront/api), which prices
 * it again from the catalogue, opens a Razorpay order, and marks the order paid
 * only after Razorpay's signature and Razorpay's own payment record agree. This
 * file never decides that a payment succeeded.
 */
(function () {
  'use strict';
  var BASE = '/d2c-storefront';
  var RULES = { freeAbove: 499, flat: 59, codFee: 35, codLimit: 2000, gst: 18 };
  var COUPONS = {
    FIRST10: { kind: 'percent', value: 10, maxDiscount: 150, minOrder: 499, prepaidOnly: true },
    BUNDLE2: { kind: 'bundle', value: 8, minItems: 2 },
    SHIP499: { kind: 'shipping', minOrder: 499 }
  };
  var ZONES = {
    1: [3, 6], 2: [3, 6], 3: [4, 7], 4: [4, 7], 5: [4, 8], 6: [5, 8], 7: [5, 9], 8: [5, 9], 9: [7, 12]
  };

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
  function persist() { write('nm_cart', state.cart); write('nm_wish', state.wish); write('nm_coupon', state.coupon); }

  function money(n) { return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0)); }
  function find(sku) { return CATALOGUE.filter(function (p) { return p.sku === sku; })[0]; }

  /* ---------------- pricing ---------------- */
  function lines() {
    return state.cart.map(function (l) {
      var p = find(l.sku);
      return p ? { p: p, qty: l.qty, finish: l.finish || 'PLA matte', total: p.price * l.qty } : null;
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
          var prices = items.map(function (l) { return l.p.price; }).sort(function (a, b) { return a - b; });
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
  function cartLineHTML(l, compact) {
    return '<div class="cart-line" data-line="' + l.p.sku + '">' +
      '<div class="mini">' + (l.p.thumb || '') + '</div>' +
      '<div><h4>' + l.p.name + '</h4>' +
      '<p class="meta">' + l.p.collection + ' · ' + l.finish + '</p>' +
      '<div class="line-qty"><button data-qty-line="-1" data-sku="' + l.p.sku + '" aria-label="Decrease">−</button><span>' + l.qty + '</span><button data-qty-line="1" data-sku="' + l.p.sku + '" aria-label="Increase">+</button></div>' +
      (compact ? '' : '<p class="meta">' + money(l.p.price) + ' each</p>') +
      '</div>' +
      '<div style="text-align:right"><div class="num">' + money(l.total) + '</div><button class="remove" data-remove="' + l.p.sku + '">Remove</button></div>' +
      '</div>';
  }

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
      rows = '<div class="coupon-row"><input id="couponInput" placeholder="Coupon code" value="' + (state.coupon || '') + '" aria-label="Coupon code"><button class="btn" data-apply-coupon>Apply</button></div>' +
        '<p class="coupon-msg ' + (t.couponNote ? 'bad' : 'ok') + '" id="couponMsg">' + (t.couponNote || (state.coupon ? 'Code applied.' : 'Try FIRST10, BUNDLE2 or SHIP499.')) + '</p>' + rows;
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
      var list = t.items.map(function (l) { return cartLineHTML(l, true); }).join('');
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
  function add(sku, qty, finish) {
    var p = find(sku);
    if (!p) return;
    var line = state.cart.filter(function (l) { return l.sku === sku; })[0];
    if (line) line.qty += qty || 1;
    else state.cart.push({ sku: sku, qty: qty || 1, finish: finish || 'PLA matte' });
    persist(); renderCart(); toast(p.name + ' added to bag');
  }
  function setQty(sku, delta) {
    state.cart = state.cart.map(function (l) {
      if (l.sku !== sku) return l;
      l.qty = Math.max(0, Math.min(9, l.qty + delta));
      return l;
    }).filter(function (l) { return l.qty > 0; });
    persist(); renderCart();
  }
  function removeLine(sku) {
    state.cart = state.cart.filter(function (l) { return l.sku !== sku; });
    persist(); renderCart();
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
      return '<article class="card"><a class="card-media" href="' + BASE + '/p/' + p.sku + '/">' + (p.thumb || '') + '</a>' +
        '<div class="card-body"><p class="card-collection">' + p.collection + '</p><h3><a href="' + BASE + '/p/' + p.sku + '/">' + p.name + '</a></h3>' +
        '<div class="price-row"><span class="price">' + money(p.price) + '</span></div>' +
        '<div class="card-actions"><button class="btn primary" data-add="' + p.sku + '">Add to bag</button><button class="icon-btn wish" data-wish="' + p.sku + '" aria-pressed="true">♥</button></div></div></article>';
    }).join('');
    syncWishButtons();
  }

  /* ---------------- drawer / search ---------------- */
  function openCart() {
    var d = document.getElementById('cartDrawer');
    if (!d) return;
    d.hidden = false; renderCart();
    document.body.style.overflow = 'hidden';
    var close = d.querySelector('[data-close-cart]'); if (close) close.focus();
  }
  function closeCart() {
    var d = document.getElementById('cartDrawer');
    if (!d) return;
    d.hidden = true; document.body.style.overflow = '';
  }
  function openSearch() {
    var s = document.getElementById('searchPanel');
    if (!s) return;
    s.hidden = false;
    var i = document.getElementById('siteSearch'); if (i) { i.focus(); runSearch(i.value); }
  }
  function closeSearch() { var s = document.getElementById('searchPanel'); if (s) s.hidden = true; }
  function runSearch(q) {
    var out = document.getElementById('searchResults');
    if (!out) return;
    var term = (q || '').trim().toLowerCase();
    if (!term) { out.innerHTML = '<p class="small muted">Type to search 60 designs by name, room or problem.</p>'; return; }
    var hits = CATALOGUE.filter(function (p) {
      return (p.name + ' ' + p.collection + ' ' + p.problemTag + ' ' + p.problem + ' ' + p.useCase).toLowerCase().indexOf(term) > -1;
    }).slice(0, 8);
    out.innerHTML = hits.length
      ? hits.map(function (p) { return '<a class="search-hit" href="' + BASE + '/p/' + p.sku + '/"><b>' + p.name + '</b><span>' + p.collection + ' · ' + money(p.price) + '</span></a>'; }).join('')
      : '<p class="small muted">No design matches "' + term.replace(/[<>&]/g, '') + '". Try a room, a problem, or a word like drawer, cable, shelf.</p>';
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
    if (v.length !== 6) { out.textContent = 'Enter a 6-digit pincode.'; out.style.color = '#8a4b2a'; return; }
    var zone = ZONES[Number(v[0])];
    if (!zone) { out.textContent = 'That pincode does not look like an Indian delivery pincode.'; out.style.color = '#8a4b2a'; return; }
    out.innerHTML = '<b>Estimate:</b> made in 5–9 working days, then ' + zone[0] + '–' + zone[1] + ' days in transit. This is a zone estimate, not a courier commitment.';
    out.style.color = '';
  }

  /* ---------------- shop filters ---------------- */
  function initShop() {
    var grid = document.getElementById('productGrid');
    if (!grid) return;
    var f = { collection: '', problem: '', status: '', price: 999, q: '', sort: 'featured' };
    var params = new URLSearchParams(location.search);
    if (params.get('problem')) f.problem = params.get('problem');
    if (params.get('status')) f.status = params.get('status');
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
          && p.price <= f.price
          && (!f.q || (p.name + ' ' + p.problem + ' ' + p.problemTag + ' ' + p.collection + ' ' + p.useCase).toLowerCase().indexOf(f.q.toLowerCase()) > -1);
        c.hidden = !ok;
        if (ok) shown++;
      });
      var count = document.getElementById('resultCount'); if (count) count.textContent = shown;
      var empty = document.getElementById('emptyState'); if (empty) empty.hidden = shown > 0;
      if (f.sort !== 'featured') {
        var sorted = cards.slice().sort(function (a, b) {
          var pa = find(a.getAttribute('data-product')), pb = find(b.getAttribute('data-product'));
          if (f.sort === 'low') return pa.price - pb.price;
          if (f.sort === 'high') return pb.price - pa.price;
          return pa.name.localeCompare(pb.name);
        });
        sorted.forEach(function (c) { grid.appendChild(c); });
      }
    }

    document.querySelectorAll('[data-collection]').forEach(function (b) {
      b.addEventListener('click', function () {
        f.collection = b.getAttribute('data-collection');
        document.querySelectorAll('[data-collection]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      });
    });
    document.querySelectorAll('[data-problem]').forEach(function (b) {
      b.addEventListener('click', function () {
        f.problem = b.getAttribute('data-problem');
        document.querySelectorAll('[data-problem]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      });
    });
    document.querySelectorAll('[data-status]').forEach(function (b) {
      b.addEventListener('click', function () {
        f.status = b.getAttribute('data-status');
        document.querySelectorAll('[data-status]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      });
    });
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
    if (reset) reset.addEventListener('click', function () {
      f = { collection: '', problem: '', status: '', price: 999, q: '', sort: 'featured' };
      document.querySelectorAll('[data-collection],[data-problem],[data-status]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-collection') === '' || x.getAttribute('data-problem') === '' || x.getAttribute('data-status') === '')); });
      if (search) search.value = '';
      if (price) price.value = 999;
      var out = document.getElementById('fPriceOut'); if (out) out.textContent = money(999);
      apply();
    });
    var clearEmpty = document.getElementById('clearFromEmpty');
    if (clearEmpty) clearEmpty.addEventListener('click', function () { if (reset) reset.click(); });

    apply();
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
    document.querySelectorAll('[data-finish]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-finish]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    var tabs = document.querySelectorAll('.pdp-tabs button');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        document.querySelectorAll('.pdp-panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== t.getAttribute('data-tab'); });
      });
    });
    var thumbs = document.querySelectorAll('.media-thumbs .thumb');
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () {
        thumbs.forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        var view = t.getAttribute('data-view');
        var main = document.getElementById('mediaMain');
        if (!main) return;
        main.querySelectorAll('[data-media]').forEach(function (n) { n.hidden = n.getAttribute('data-media') !== view; });
      });
    });
    var pin = document.getElementById('pin');
    var pinBtn = document.querySelector('[data-check-pin]');
    if (pin && pinBtn) pinBtn.addEventListener('click', function () { checkPin(pin, document.getElementById('pinOut')); });
    var sticky = document.querySelector('.mobile-buy');
    if (sticky) {
      window.addEventListener('scroll', function () {
        sticky.style.transform = window.scrollY > 420 ? 'translateY(0)' : 'translateY(110%)';
        sticky.style.transition = 'transform .2s';
      }, { passive: true });
    }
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
      t.items.map(function (l) { return '<div class="sum-row"><span>' + l.p.name + ' × ' + l.qty + '</span><span class="num">' + money(l.total) + '</span></div>'; }).join('') +
      summaryHTML(t, { withCoupon: true }) +
      gatewayNoteHTML();
    var btn = document.getElementById('payBtn'); if (btn) btn.disabled = false;
  }

  function renderMeasureFields() {
    var box = document.getElementById('measureFields');
    if (!box) return;
    var items = lines();
    box.innerHTML = items.map(function (l) {
      var labels = l.p.measureLabels.length ? l.p.measureLabels : ['Width', 'Depth', 'Height'];
      return '<div class="measure-item"><h4>' + l.p.name + ' <span class="small muted">(' + l.p.sku + ')</span></h4>' +
        '<p class="small muted">' + l.p.measure + '</p>' +
        '<div class="measure-inputs">' + labels.map(function (lab) {
          return '<label class="field"><span>' + lab + ' (mm)</span><input inputmode="numeric" name="m_' + l.p.sku + '_' + lab.replace(/\W+/g, '_') + '" placeholder="e.g. 420"></label>';
        }).join('') + '</div></div>';
    }).join('') || '<p class="small muted">Add something to your bag first.</p>';
  }

  function initCheckout() {
    var form = document.getElementById('checkoutForm');
    if (!form) return;
    renderMeasureFields();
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
      var payloadItems = lines().map(function (l) {
        var labels = l.p.measureLabels.length ? l.p.measureLabels : ['Width', 'Depth', 'Height'];
        var m = {};
        labels.forEach(function (lab) {
          var input = form.querySelector('[name="m_' + l.p.sku + '_' + lab.replace(/\W+/g, '_') + '"]');
          if (input && String(input.value).trim()) m[lab] = String(input.value).trim();
        });
        return { sku: l.p.sku, qty: l.qty, finish: l.finish, measurements: m };
      });
      var missing = payloadItems.filter(function (i) { return Object.keys(i.measurements).length === 0; });
      if (missing.length) {
        note.hidden = false;
        note.textContent = 'Add the measurements for ' + missing.map(function (i) { return (find(i.sku) || {}).name || i.sku; }).join(', ') + ' before paying. The part is printed to them.';
        return;
      }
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
          idempotencyKey: idempotencyKey()
        })
      }).then(function (res) {
        write('nm_profile', { name: form.name.value, email: form.email.value, phone: form.phone.value, pincode: form.pincode.value });
        if (!res.payment) {
          state.cart = []; state.coupon = null; persist();
          location.href = orderUrl(res.order.ref, res.accessToken);
          return;
        }
        note.textContent = 'Opening the Razorpay payment window…';
        return openRazorpay(res);
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = 'Place order';
        note.innerHTML = '<b>No order was placed and nothing was charged.</b> ' + esc(err.message);
      });
    });
  }
  function labelFor(m) {
    return ({ upi: 'UPI', card: 'card', netbanking: 'net banking', cod: 'cash on delivery' })[m] || m;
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
      paid: 'Next: the measurements you sent are checked against the design, and only then does the part go to production. Nothing has been manufactured yet, no delivery date is promised, and no courier is booked.',
      authorized: 'Razorpay has authorised the payment but not captured it. The order is held, not confirmed, until the capture lands.',
      awaiting_payment: 'Razorpay has not confirmed a payment for this order. Nothing is charged until it does, and nothing is produced on an unpaid order.',
      cod_placed: 'Cash on delivery: nothing has been paid yet. The handling fee is part of the amount due on delivery. Nothing is dispatched from this concept store.',
      failed: 'The payment did not go through and nothing was charged. Your bag is untouched, so you can retry from checkout.',
      cancelled: 'This order was cancelled. Nothing was charged.'
    }[o.status] || '';
    var testLine = o.mode === 'test'
      ? '<p class="small muted"><b>Razorpay test mode.</b> This order was paid with test keys, so no real money moved.</p>'
      : '';
    var lines = o.items.map(function (i) {
      var m = Object.keys(i.measurements || {}).map(function (k) { return k + ': ' + i.measurements[k] + ' mm'; }).join(' · ');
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
        '<p class="state-tag">' + esc(o.statusLabel) + '</p>' +
        '<h2>' + esc(o.statusLabel) + '</h2>' +
        '<p>' + esc(next) + '</p>' +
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

  /* ---------------- profile ---------------- */
  function initProfile() {
    var form = document.getElementById('profileForm');
    if (!form) return;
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
    var addBtn = t.closest('[data-add]');
    if (addBtn) {
      var sku = addBtn.getAttribute('data-add');
      var q = document.getElementById('qty');
      var finishEl = document.querySelector('[data-finish][aria-pressed="true"]');
      add(sku, addBtn.getAttribute('data-detail') && q ? Number(q.value) : 1, finishEl ? finishEl.getAttribute('data-finish') : null);
      if (addBtn.getAttribute('data-detail')) openCart();
      return;
    }
    var bundleBtn = t.closest('[data-add-bundle]');
    if (bundleBtn) {
      bundleBtn.getAttribute('data-add-bundle').split(',').forEach(function (s) { add(s, 1); });
      openCart();
      return;
    }
    var buyNow = t.closest('[data-buy-now]');
    if (buyNow) { add(buyNow.getAttribute('data-buy-now'), 1); location.href = BASE + '/checkout/'; return; }
    var wishBtn = t.closest('[data-wish]');
    if (wishBtn) { toggleWish(wishBtn.getAttribute('data-wish')); return; }
    if (t.closest('[data-open-cart]')) { openCart(); return; }
    if (t.closest('[data-close-cart]')) { closeCart(); return; }
    if (t.closest('[data-open-search]')) { openSearch(); return; }
    if (t.closest('[data-close-search]')) { closeSearch(); return; }
    var qtyLine = t.closest('[data-qty-line]');
    if (qtyLine) { setQty(qtyLine.getAttribute('data-sku'), Number(qtyLine.getAttribute('data-qty-line'))); return; }
    var rm = t.closest('[data-remove]');
    if (rm) { removeLine(rm.getAttribute('data-remove')); return; }
    if (t.closest('[data-apply-coupon]')) {
      var input = document.getElementById('couponInput');
      var code = (input ? input.value : '').trim().toUpperCase();
      if (!code) { state.coupon = null; persist(); renderCart(); return; }
      if (!COUPONS[code]) { var m1 = document.getElementById('couponMsg'); if (m1) { m1.textContent = 'That code is not valid.'; m1.className = 'coupon-msg bad'; } return; }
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
          ? 'Every product image is a dimensioned concept drawing, not a photograph. Orders are recorded and charged; nothing is manufactured or shipped yet.'
          : 'Every product image is a dimensioned concept drawing, not a photograph. Payments run in test mode: no real money moves.';
      }
      if (document.getElementById('payBtn') && c.payments && c.payments.enabled && c.payments.mode === 'test') {
        var note = document.getElementById('gatewayNote');
        if (note) { note.hidden = false; note.textContent = 'Test mode: a test payment will be taken and no real money moves.'; }
      }
      return c;
    }).catch(function () { return CONFIG; });
  }

  function gatewayNoteHTML() {
    if (CONFIG.payments && CONFIG.payments.enabled) {
      return CONFIG.payments.mode === 'live'
        ? '<p class="small muted" style="margin-top:10px">You are charged when you place the order. The order is recorded only after Razorpay confirms the payment.</p>'
        : '<p class="small muted" style="margin-top:10px">Razorpay test mode: a test payment runs end to end and no real money moves.</p>';
    }
    return '<p class="small muted" style="margin-top:10px">Payments are not switched on for this store yet, so nothing can be charged.</p>';
  }

  function idempotencyKey() {
    var sig = JSON.stringify(state.cart) + '|' + (state.coupon || '');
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
    function reset() { if (btn) { btn.disabled = false; btn.textContent = 'Place order'; } }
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
        theme: { color: '#203b32' },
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
    renderCart(); syncWishButtons(); renderWishGrid(); initShop(); initPdp(); initCheckout(); initOrderPage(); initProfile();
    var pdpAdd = document.querySelector('[data-add][data-detail]');
    if (pdpAdd) pdpAdd.addEventListener('click', function () {}, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.NMStore = { add: add, totals: totals, state: state };
})();
