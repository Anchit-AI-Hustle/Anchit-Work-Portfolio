/* Lifecycle OS · Case Study Studio runtime */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = LOS.esc;
  var state = {
    issues: [],
    media: [],
    econ: { users: 10000, price: 600, retention: 50, varCost: 55, cac: 180 }
  };

  function getPlatforms() {
    return Array.prototype.slice.call(document.querySelectorAll('.cs-plat:checked')).map(function (x) { return x.value; });
  }

  function defaultIssues(name, model, plats) {
    var p0Plat = plats[0] || 'iOS App';
    var p1Plat = plats[1] || p0Plat;
    var webPlat = plats.indexOf('Web / mWeb') > -1 ? 'Web / mWeb' : p0Plat;
    if (/mirchi|gaana/i.test(name)) {
      return [
        { id: 'ISS-01', pri: 'P0', plat: 'Gaana iOS', title: 'Forced auto-popup paywall every 1-2 min with Close delay', impact: 'Interrupts playback before value is earned; hurts D1/D7 retention and App Store ratings.', fix: 'Cap frequency (1x/7d), remove Close countdown, trigger only on gated intents.', ev: 'Pending video export', score: 96 },
        { id: 'ISS-02', pri: 'P0', plat: 'Gaana iOS', title: 'Offer contradictions & broken per-month math (₹58.27/mo on ₹709)', impact: 'Erodes buyer trust at checkout and risks billing disputes/refunds.', fix: 'Reconcile true monthly math (₹59.08 for 12m / ₹54.54 for 13m) and disclose renewal.', ev: 'Verified screenshot (EV-01)', score: 94 },
        { id: 'ISS-03', pri: 'P0', plat: 'Gaana iOS', title: 'Mini-player + bottom nav overlap Monthly Plan ₹129 CTA', impact: 'Directly blocks taps on paid conversion buttons and song rows.', fix: 'Add 140-160pt bottom scroll clearance plus iOS safe-area inset.', ev: 'Verified screenshot (EV-01)', score: 91 },
        { id: 'ISS-04', pri: 'P1', plat: 'Gaana iOS / Web', title: 'Unclear differentiation between ₹709, ₹799 and ₹899 annual plans', impact: 'Choice paralysis across auto-renewing vs one-time annual SKUs.', fix: 'Standardise tier naming, unified benefit matrix and verified savings badge.', ev: 'Verified screenshot (EV-01)', score: 84 },
        { id: 'ISS-05', pri: 'P1', plat: 'Mirchi Plus iOS/Android', title: 'Audience split across Mirchi Plus & Gaana with weak handoff', impact: 'Loses returning FM and podcast listeners between disconnected apps.', fix: 'Define distinct roles: Gaana for music utility; Mirchi for community & live events.', ev: 'Public storefront & filing', score: 82 },
        { id: 'ISS-06', pri: 'P2', plat: 'Gaana iOS', title: 'Crowded home promotions & unpolished microcopy', impact: 'Lowers perceived premium value vs Spotify and YouTube Music.', fix: 'Single high-contrast dismissible promo strip with music-native visuals.', ev: 'Pending screenshot upload', score: 68 }
      ];
    }
    if (model === 'd2c') {
      return [
        { id: 'ISS-01', pri: 'P0', plat: webPlat, title: 'First-to-second order drop-off in 30-60 day window', impact: 'Paid acquisition loses money when repeat rate lags CAC payback.', fix: 'Launch consumption-timed replenishment + cross-sell flows on email/WhatsApp.', ev: 'Hypothesis (needs cohort CSV)', score: 92 },
        { id: 'ISS-02', pri: 'P0', plat: p0Plat, title: 'Interruptive discount popups before product discovery', impact: 'Trains buyers to wait for discounts and raises bounce rate.', fix: 'Trigger value-led capture after 2nd product view or exit intent.', ev: 'Needs screenshot capture', score: 88 },
        { id: 'ISS-03', pri: 'P1', plat: webPlat, title: 'Unclear subscription vs one-time savings & cancel terms', impact: 'Hesitation on Subscribe & Save checkout option.', fix: 'Show exact per-unit math, next charge date and 1-click pause/cancel.', ev: 'Needs checkout audit', score: 81 },
        { id: 'ISS-04', pri: 'P1', plat: p1Plat, title: 'Weak post-purchase onboarding & usage education', impact: 'Early churn from buyers who never form a daily usage habit.', fix: 'Send Day 1/3/10 usage guides and WhatsApp check-in before refill date.', ev: 'Hypothesis', score: 76 },
        { id: 'ISS-05', pri: 'P2', plat: webPlat, title: 'Generic homepage merchandising without segment personalisation', impact: 'Returning customers see new-user offers instead of relevant refills.', fix: 'Swap hero banner dynamically by lifecycle cohort (New vs Repeat vs VIP).', ev: 'Needs visual audit', score: 65 }
      ];
    }
    return [
      { id: 'ISS-01', pri: 'P0', plat: p0Plat, title: 'Monetisation prompts fire before user experiences core value', impact: 'Suppresses Day-1 activation and drives early uninstalls.', fix: 'Gate upgrade prompts behind high-intent actions after first core success.', ev: 'Hypothesis (attach capture)', score: 93 },
      { id: 'ISS-02', pri: 'P0', plat: p0Plat, title: 'Pricing, renewal terms and tier differences lack clarity', impact: 'Checkout drop-off and support tickets from confused buyers.', fix: 'Show amount due today, billing cycle, true monthly rate and clear tier table.', ev: 'Hypothesis (attach capture)', score: 89 },
      { id: 'ISS-03', pri: 'P1', plat: p1Plat, title: 'Cross-platform UX and feature parity gaps (' + p0Plat + ' vs ' + p1Plat + ')', impact: 'Inconsistent retention and broken deep-links across devices.', fix: 'Run side-by-side OS audit on onboarding, core loop, checkout and restore.', ev: 'Device QA pending', score: 82 },
      { id: 'ISS-04', pri: 'P1', plat: webPlat, title: 'Missing habit loop or switching-cost moat vs global incumbents', impact: 'High CAC and weak renewal once introductory offers expire.', fix: 'Build recurring community rituals, personalisation memory and 1-tap import.', ev: 'Strategic thesis', score: 79 },
      { id: 'ISS-05', pri: 'P2', plat: webPlat, title: 'Cluttered first scroll and weak visual hierarchy on CTAs', impact: 'Dilutes primary action and lowers click-through on upgrades.', fix: 'Consolidate to one clear primary action with verified savings proof.', ev: 'Needs screenshot capture', score: 66 }
    ];
  }

  function renderAll() {
    var brand = $('brand').value.trim() || 'Your Company';
    var url = $('url').value.trim();
    var plats = getPlatforms();
    var f = LOS.facts(brand, url);
    var extraText = LOS.extraBrief();

    $('hd').textContent = f.name + ' · Complete Product & Growth Case Study';
    LOS.badge($('bdg'), /mirchi|gaana/i.test(f.name) ? 'ai' : 'template');

    $('t-context').innerHTML =
      '<div class="kpis">'
      + '<div class="kpi"><div class="m">Subject</div><div class="v" style="font-size:18px">' + esc(f.name) + '</div></div>'
      + '<div class="kpi"><div class="m">Platforms audited</div><div class="v">' + plats.length + '</div></div>'
      + '<div class="kpi"><div class="m">Ranked issues</div><div class="v">' + state.issues.length + '</div></div>'
      + '<div class="kpi"><div class="m">Media attached</div><div class="v">' + state.media.length + '</div></div>'
      + '</div>'
      + '<div class="cs-grid-2">'
      + '<div class="cs-card"><h3>1. Objective &amp; Business Context</h3><p><strong>Company positioning:</strong> ' + esc(f.one) + '</p><p><strong>Primary mandate:</strong> ' + esc($('cs-goal').options[$('cs-goal').selectedIndex].text) + ' across ' + esc(plats.join(', ') || 'core platforms') + '.</p>' + (extraText ? '<p><strong>Your added context:</strong> ' + esc(extraText.slice(0, 260)) + (extraText.length > 260 ? '...' : '') + '</p>' : '<p><strong>Tip:</strong> Paste investor notes, Play Store reviews or funnel observations in <em>Add your own context</em> below to fold them into exports.</p>') + '</div>'
      + '<div class="cs-card"><h3>2. Strict Evidence Boundary</h3><p>This studio separates four truth levels so your case study holds up under VP/Staff PM scrutiny:</p><p><span class="cs-pill p2">Public filings</span> Verified company disclosures &amp; store listings.<br><span class="cs-pill p1">Observed evidence</span> Direct screenshots or screen recordings you attach.<br><span class="cs-pill">Proposal</span> Recommended UX, pricing or product architecture changes.<br><span class="cs-pill p0">Hypothesis</span> Unverified assumptions requiring A/B validation.</p></div>'
      + '</div>';

    var dims = ['Target Audience & Positioning', 'Acquisition & Onboarding', 'Home & Content Discovery', 'Core Experience & Reliability', 'Pricing, Paywall & Conversion', 'Retention, Notifications & Habit'];
    $('t-audit').innerHTML =
      '<div class="cs-card"><h3>Multi-Platform Product Audit (' + esc(plats.join(' · ') || 'All') + ')</h3><p>Compare ' + esc(f.name) + ' systematically across each surface so platform-specific defects and parity gaps never get missed.</p>'
      + '<div class="cs-table-wrap"><table class="cs-table"><thead><tr><th>Audit Dimension</th>' + plats.map(function (pl) { return '<th>' + esc(pl) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + dims.map(function (d) {
        return '<tr><td><strong>' + esc(d) + '</strong></td>' + plats.map(function (pl) {
          return '<td>Verify live ' + esc(pl) + ' flow for ' + esc(f.name) + '; capture screenshot/recording before asserting defect severity.</td>';
        }).join('') + '</tr>';
      }).join('')
      + '</tbody></table></div></div>';

    renderIssues();
    renderEvidence();

    $('t-strategy').innerHTML =
      '<div class="cs-grid-2">'
      + '<div class="cs-card"><h3>Core Strategic Thesis: Habit First, Monetise Second</h3><p>Competing purely on catalogue or discounts against global incumbents erodes margin. ' + esc(f.name) + ' wins by fixing P0 trust and usability leaks first, then building recurring daily rituals that earn high-intent conversion.</p><p><strong>Architecture check:</strong> Evaluate whether utility consumption and community/relationship experiences belong in one app or two distinct products with clean handoffs.</p></div>'
      + '<div class="cs-card"><h3>Five Differentiation Pillars</h3><p>1. <strong>Personalised human/voice warmth</strong> tied to owned brand IP.<br>2. <strong>Daily &amp; cultural ritual triggers</strong> instead of generic feeds.<br>3. <strong>Social &amp; WhatsApp-native sharing loops</strong> that lower CAC.<br>4. <strong>Superfan / VIP loyalty identity</strong> with exclusive perks.<br>5. <strong>Low-friction onboarding &amp; switching memory</strong> (1-tap import/history).</p></div>'
      + '</div>'
      + '<div class="cs-grid-3">'
      + '<div class="cs-card"><span class="cs-pill p2">INITIATIVE A</span><h3>Digital Events &amp; Live Sessions</h3><p>Participatory live formats (host Q&amp;As, watchstreams, regional competitions) monetised via sponsorships and opt-in passes. Validate repeat attendance before building new apps.</p></div>'
      + '<div class="cs-card"><span class="cs-pill p1">INITIATIVE B</span><h3>Community &amp; Safeguarded Services</h3><p>Extend verified offline/campus/community assets into digital touchpoints. Any youth, wellbeing or advice feature requires strict non-diagnostic framing, consent and human escalation.</p></div>'
      + '<div class="cs-card"><span class="cs-pill">INITIATIVE C</span><h3>B2B, Retailer &amp; Sponsor Engine</h3><p>Package owned audience reach, WhatsApp response loops and hyperlocal activations into measurable sponsor bundles with structured CRM lead tracking.</p></div>'
      + '</div>';

    $('t-kpis').innerHTML =
      '<div class="cs-card"><h3>Primary Business KPIs &amp; Tracking Specification</h3><p>Every recommendation in ' + esc(f.name) + ' maps to measurable outcomes and explicit guardrails (never vanity metrics alone).</p>'
      + '<div class="cs-table-wrap"><table class="cs-table"><thead><tr><th>KPI</th><th>Definition &amp; Formula</th><th>Required Tracking Event</th><th>Owner &amp; Guardrail</th></tr></thead><tbody>'
      + '<tr><td><strong>Core Consumption (Listens / Active Use)</strong></td><td>Completed core sessions per active user per week</td><td><code>core_session_complete</code></td><td>Product · Guardrail: crash/playback error rate</td></tr>'
      + '<tr><td><strong>Unique Reach &amp; Views</strong></td><td>Deduplicated users reached &amp; qualified 30s+ views</td><td><code>content_impression</code>, <code>video_view_30s</code></td><td>Growth · Guardrail: organic vs paid split</td></tr>'
      + '<tr><td><strong>WhatsApp &amp; Direct Responses</strong></td><td>Opt-in replies / total prompts delivered (%)</td><td><code>whatsapp_opt_in</code>, <code>whatsapp_reply_received</code></td><td>CRM · Guardrail: block/opt-out rate</td></tr>'
      + '<tr><td><strong>Inbound Sponsor &amp; Brand Enquiries</strong></td><td>Qualified advertiser/partner briefs logged in CRM</td><td><code>sponsor_enquiry_submitted</code>, <code>brand_brief_qualified</code></td><td>Sales Ops · Guardrail: 4h SLA &amp; close rate</td></tr>'
      + '<tr><td><strong>Paid Conversion &amp; D30 Renewal</strong></td><td>Net payers / eligible users; Year-1 &amp; Month-2 renewal %</td><td><code>paywall_intent_trigger</code>, <code>subscription_renewed</code></td><td>Monetisation · Guardrail: refunds &amp; 1-star reviews</td></tr>'
      + '<tr><td><strong>Contribution Margin &amp; LTV:CAC</strong></td><td>(Net ARPU x (1 - var cost) - direct cost) vs CAC</td><td><code>net_revenue_recognised</code>, <code>cac_attributed</code></td><td>Finance + Growth · Guardrail: payback months</td></tr>'
      + '</tbody></table></div></div>';

    renderEcon();

    $('t-prep').innerHTML =
      '<div class="cs-grid-2">'
      + '<div class="cs-card"><h3>30 / 60 / 90-Day Execution Roadmap</h3><p><strong>Days 1-30 (Trust &amp; P0 Fixes):</strong> Reproduce and ship all P0 usability, billing transparency and frequency-cap fixes; instrument baseline funnel events.</p><p><strong>Days 31-60 (Habit &amp; Controlled Pilots):</strong> A/B test 1 core differentiation pilot in 1 high-signal segment/market with clean holdout control.</p><p><strong>Days 61-90 (Scale or Kill Gate):</strong> Expand only if D7/D30 repeat use and net contribution beat payback thresholds; kill or iterate features that hurt guardrails.</p></div>'
      + '<div class="cs-card"><h3>2-Minute Executive Pitch</h3><p>“' + esc(f.name) + ' already has strong brand equity, but conversion friction and unclear pricing tax every acquisition rupee. My 90-day plan fixes P0 trust leaks in month one, tests a differentiated habit loop in month two against a clean control group, and ties every growth bet to net contribution, repeat engagement and sponsor demand.”</p></div>'
      + '</div>'
      + '<div class="cs-qa">'
      + '<details open><summary>Bar-raiser Q1: How do you know these issues actually move revenue?</summary><p>We do not claim unmeasured revenue uplift upfront. P0 fixes protect baseline conversion and retention immediately; every growth bet runs as a controlled A/B test measuring incremental contribution after licensing, delivery and marketing costs.</p></details>'
      + '<details><summary>Bar-raiser Q2: Why wouldn’t a global competitor just copy your differentiation?</summary><p>Features are easy to copy; local brand trust, regional voice/community DNA, offline distribution and owned advertiser relationships are not. Our roadmap anchors product features directly onto ' + esc(f.name) + '’s hardest-to-replicate assets.</p></details>'
      + '<details><summary>Bar-raiser Q3: You only have two engineers for 30 days. What ships first?</summary><p>Fix blocked conversion CTAs, reconcile pricing math and cap interruptive popups first. Never pour new acquisition or AI spend into a leaky checkout and onboarding funnel.</p></details>'
      + '<details><summary>Bar-raiser Q4: What questions would you ask leadership in week one?</summary><p>1) What is the real D7/D30 cohort retention split by acquisition channel? 2) Where do product, billing and marketing ownership boundaries sit? 3) What payback window and refund guardrail govern new experiments?</p></details>'
      + '</div>';
  }

  function renderIssues() {
    var rows = state.issues.map(function (x, i) {
      var cls = x.pri.toLowerCase();
      return '<tr><td><strong>' + esc(x.id) + '</strong><br><span class="cs-pill ' + cls + '">' + esc(x.pri) + '</span></td><td>' + esc(x.plat) + '</td><td><strong>' + esc(x.title) + '</strong><br><span style="color:var(--ink-dim)">' + esc(x.impact) + '</span></td><td>' + esc(x.fix) + '</td><td>' + esc(x.ev) + '</td><td><strong>' + x.score + '</strong></td><td><button type="button" class="cs-btn" data-del-iss="' + i + '">Remove</button></td></tr>';
    }).join('');
    $('t-issues').innerHTML =
      '<div class="cs-card"><h3>Ranked Issues Matrix (RICE-S Prioritisation)</h3><p>Add real observed issues from your app/web teardown. Never treat unavailable private metrics as a product defect.</p>'
      + '<div class="cs-controls">'
      + '<div class="cs-field"><label for="ni-title">Issue title</label><input id="ni-title" type="text" placeholder="e.g. Checkout CTA covered on iOS"></div>'
      + '<div class="cs-field"><label for="ni-plat">App / OS</label><input id="ni-plat" type="text" placeholder="e.g. iOS App"></div>'
      + '<div class="cs-field"><label for="ni-pri">Priority</label><select id="ni-pri"><option value="P0">P0 · Fix First</option><option value="P1">P1 · Improve Next</option><option value="P2">P2 · Polish</option></select></div>'
      + '</div>'
      + '<div class="cs-controls">'
      + '<div class="cs-field"><label for="ni-impact">User &amp; business impact</label><input id="ni-impact" type="text" placeholder="What breaks for user and revenue?"></div>'
      + '<div class="cs-field"><label for="ni-fix">Proposed fix</label><input id="ni-fix" type="text" placeholder="Concrete product/UX fix"></div>'
      + '<div class="cs-field"><label for="ni-ev">Evidence status</label><input id="ni-ev" type="text" placeholder="e.g. Screenshot attached / Hypothesis"></div>'
      + '</div>'
      + '<button type="button" class="cs-btn primary" id="ni-add">+ Add ranked issue</button>'
      + '<div class="cs-table-wrap"><table class="cs-table"><thead><tr><th>ID</th><th>Platform</th><th>Problem &amp; Impact</th><th>Proposed Fix</th><th>Evidence</th><th>Score</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    $('ni-add').addEventListener('click', function () {
      var t = $('ni-title').value.trim(); if (!t) return;
      var pri = $('ni-pri').value;
      state.issues.unshift({
        id: 'ISS-' + String(state.issues.length + 1).padStart(2, '0'),
        pri: pri, plat: $('ni-plat').value.trim() || 'Web / App',
        title: t, impact: $('ni-impact').value.trim() || 'Requires quantitative validation.',
        fix: $('ni-fix').value.trim() || 'Define scoped fix and A/B test.',
        ev: $('ni-ev').value.trim() || 'Observed in audit',
        score: pri === 'P0' ? 92 : pri === 'P1' ? 80 : 65
      });
      renderIssues(); renderEvidence();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-del-iss]'), function (b) {
      b.addEventListener('click', function () { state.issues.splice(+b.getAttribute('data-del-iss'), 1); renderIssues(); renderEvidence(); });
    });
  }

  function renderEvidence() {
    var total = state.issues.length || 1;
    var verifiedCount = state.issues.filter(function (x) { return /verified|attached|screenshot|recording/i.test(x.ev) && !/pending|needs/i.test(x.ev); }).length + state.media.length;
    var cov = Math.min(100, Math.round((verifiedCount / total) * 100));
    $('t-evidence').innerHTML =
      '<div class="cs-card"><h3>Visual Evidence &amp; Coverage Tracker</h3><p>Attach original screenshots or screen recordings directly in your browser (nothing is uploaded to a third-party server). Click any thumbnail to open full-screen.</p>'
      + '<div class="kpis">'
      + '<div class="kpi"><div class="m">Total issues</div><div class="v">' + state.issues.length + '</div></div>'
      + '<div class="kpi"><div class="m">Attached media</div><div class="v">' + state.media.length + '</div></div>'
      + '<div class="kpi"><div class="m">Evidence coverage</div><div class="v">' + cov + '%</div></div>'
      + '<div class="kpi"><div class="m">AI-faked screenshots</div><div class="v">0 (Strict)</div></div>'
      + '</div>'
      + '<div style="margin:12px 0;display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<label class="cs-btn primary" style="display:inline-block"><input id="ev-upload" type="file" accept="image/*,video/*" multiple style="display:none">+ Attach Screenshots / Screen Recordings</label>'
      + '<input id="ev-map" type="text" placeholder="Tag to Issue ID (e.g. ISS-01)" style="background:var(--bg);color:var(--ink);border:1px solid var(--rule);border-radius:8px;padding:8px 10px;font-size:13px">'
      + '</div>'
      + '<div class="cs-ev-grid" id="ev-grid">'
      + (state.media.length ? state.media.map(function (m, idx) {
        return '<div class="cs-ev-card">' + (m.isVideo ? '<video src="' + m.url + '" controls muted></video>' : '<img src="' + m.url + '" alt="' + esc(m.name) + '" data-open-media="' + idx + '">') + '<div class="meta"><strong>' + esc(m.tag) + '</strong> · ' + esc(m.name) + '<br><button type="button" class="cs-btn" style="margin-top:6px;padding:4px 8px;font-size:11px" data-open-media="' + idx + '">Full screen</button></div></div>';
      }).join('') : '<p style="color:var(--ink-mute);font-size:13px">No local screenshots or recordings attached yet. Attach real captures above to increase verified evidence coverage.</p>')
      + '</div></div>';
    $('ev-upload').addEventListener('change', function (e) {
      var tag = $('ev-map').value.trim() || 'ISS-01';
      Array.prototype.forEach.call(e.target.files, function (file) {
        var isVideo = /^video\//.test(file.type);
        var url = URL.createObjectURL(file);
        state.media.push({ name: file.name, type: file.type, isVideo: isVideo, url: url, tag: tag });
      });
      renderEvidence();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-open-media]'), function (el) {
      el.addEventListener('click', function () {
        var m = state.media[+el.getAttribute('data-open-media')]; if (!m) return;
        $('cs-lb-title').textContent = m.tag + ' · ' + m.name;
        $('cs-lb-body').innerHTML = m.isVideo ? '<video src="' + m.url + '" controls autoplay></video>' : '<img src="' + m.url + '" alt="' + esc(m.name) + '">';
        $('cs-lightbox').showModal();
      });
    });
  }

  function renderEcon() {
    var e = state.econ;
    var unitMargin = e.price * (1 - e.varCost / 100);
    var y1 = Math.round(e.users * (unitMargin - e.cac));
    var y2 = Math.round(e.users * (e.retention / 100) * unitMargin);
    var payback = unitMargin > 0 ? ((e.cac / (unitMargin / 12)).toFixed(1) + ' mo') : 'N/A';
    $('t-lab').innerHTML =
      '<div class="cs-card"><h3>Interactive Unit Economics Lab (Illustrative)</h3><p>Adjust cohort assumptions to test whether proposed retention and CAC improvements pay back.</p>'
      + '<div class="cs-slider-grid"><div>'
      + '<div class="cs-slider-row"><label><span>Starting paid users</span><strong id="e-users-v">' + e.users.toLocaleString() + '</strong></label><input id="e-users" type="range" min="1000" max="100000" step="1000" value="' + e.users + '"></div>'
      + '<div class="cs-slider-row"><label><span>Net annual revenue / user (₹)</span><strong id="e-price-v">₹' + e.price + '</strong></label><input id="e-price" type="range" min="100" max="5000" step="50" value="' + e.price + '"></div>'
      + '<div class="cs-slider-row"><label><span>Variable cost share (%)</span><strong id="e-var-v">' + e.varCost + '%</strong></label><input id="e-var" type="range" min="10" max="85" step="1" value="' + e.varCost + '"></div>'
      + '<div class="cs-slider-row"><label><span>Acquisition cost / user (CAC ₹)</span><strong id="e-cac-v">₹' + e.cac + '</strong></label><input id="e-cac" type="range" min="20" max="1000" step="10" value="' + e.cac + '"></div>'
      + '<div class="cs-slider-row"><label><span>Next-year renewal rate (%)</span><strong id="e-ret-v">' + e.retention + '%</strong></label><input id="e-ret" type="range" min="10" max="90" step="1" value="' + e.retention + '"></div>'
      + '</div><div>'
      + '<div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">'
      + '<div class="kpi"><div class="m">Year-1 contribution</div><div class="v">₹' + y1.toLocaleString() + '</div></div>'
      + '<div class="kpi"><div class="m">Next-year renewal</div><div class="v">₹' + y2.toLocaleString() + '</div></div>'
      + '<div class="kpi"><div class="m">Unit margin / yr</div><div class="v">₹' + Math.round(unitMargin) + '</div></div>'
      + '<div class="kpi"><div class="m">CAC payback</div><div class="v">' + payback + '</div></div>'
      + '</div>'
      + '<p style="margin-top:10px;font-size:12.5px;color:var(--ink-mute)">All inputs are illustrative assumptions. Validate actual ARPU, payment fees, licensing/COGS and GST with finance before budgeting.</p>'
      + '</div></div></div>';
    [['e-users', 'users'], ['e-price', 'price'], ['e-var', 'varCost'], ['e-cac', 'cac'], ['e-ret', 'retention']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function (ev) { state.econ[pair[1]] = +ev.target.value; renderEcon(); });
    });
  }

  function buildMarkdown() {
    var brand = $('brand').value.trim() || 'Company';
    var lines = [
      '# ' + brand + ' : Product & Growth Case Study',
      '',
      '- **Website:** ' + ($('url').value.trim() || 'N/A'),
      '- **Business Model:** ' + $('cs-model').options[$('cs-model').selectedIndex].text,
      '- **Primary Objective:** ' + $('cs-goal').options[$('cs-goal').selectedIndex].text,
      '- **Platforms Audited:** ' + getPlatforms().join(', '),
      '',
      '## Ranked Issues (RICE-S)',
      '| ID | Priority | Platform | Issue | Impact | Proposed Fix | Evidence |',
      '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |'
    ];
    state.issues.forEach(function (x) {
      lines.push('| ' + x.id + ' | ' + x.pri + ' | ' + x.plat + ' | ' + x.title + ' | ' + x.impact + ' | ' + x.fix + ' | ' + x.ev + ' |');
    });
    lines.push('', '## Unit Economics Snapshot (Illustrative)');
    lines.push('- Starting paid users: ' + state.econ.users);
    lines.push('- Net annual revenue/user: ₹' + state.econ.price + ' | Variable cost: ' + state.econ.varCost + '% | CAC: ₹' + state.econ.cac + ' | Renewal: ' + state.econ.retention + '%');
    var extra = LOS.extraBrief();
    if (extra) lines.push('', '## Added Context & Notes', '', extra);
    return lines.join('\n');
  }

  function run() {
    var b = $('brand').value.trim() || 'Glossier';
    state.issues = defaultIssues(b, $('cs-model').value, getPlatforms());
    renderAll();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.cs-tab'), function (tab) {
    tab.addEventListener('click', function () {
      var id = tab.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.cs-tab'), function (t) { t.setAttribute('aria-selected', String(t === tab)); });
      Array.prototype.forEach.call(document.querySelectorAll('.cs-panel'), function (p) { p.classList.toggle('active', p.id === id); });
    });
  });
  $('cs-lb-close').addEventListener('click', function () { $('cs-lightbox').close(); });
  $('cs-preset-mirchi').addEventListener('click', function () {
    $('brand').value = 'Radio Mirchi & Gaana';
    $('url').value = 'mirchi.in / gaana.com';
    $('cs-model').value = 'media-sub';
    $('cs-goal').value = 'retention-paywall';
    run();
  });
  $('cs-copy-md').addEventListener('click', function () {
    var md = buildMarkdown();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(function () {
        $('cs-copy-md').textContent = 'Copied Markdown ✓';
        setTimeout(function () { $('cs-copy-md').textContent = 'Copy Markdown'; }, 2000);
      });
    }
  });
  if ($('cs-print-btn')) $('cs-print-btn').addEventListener('click', function () { window.print(); });
  $('cs-model').addEventListener('change', run);
  $('cs-goal').addEventListener('change', renderAll);
  Array.prototype.forEach.call(document.querySelectorAll('.cs-plat'), function (cb) { cb.addEventListener('change', renderAll); });

  LOS.wireSubject('brand', 'url', run);
  run();
  LOS.mountExtras('casestudy', renderAll);
})();
