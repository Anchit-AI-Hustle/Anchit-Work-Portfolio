(() => {
  const plans = [
    {
      id: 'et',
      name: 'ET Prime',
      cat: 'News',
      color: '#a3262b',
      price: 'Rs 2,999 (Prime) · Rs 4,999 (AI Edge) · Rs 6,999 (Complete)',
      desc: 'Business and financial journalism with Stock Reports Plus (4,000+ stocks), Alpha Trades, BigBull Portfolio, AI Edge, The Economist, and ET/TOI ePaper.',
      highlights: ['Includes 1-yr TOI+ & Docubay complimentary', '3 months TimesHealth+ Daily Yoga with 1-yr plan', 'Dedicated academic & leadership editions available'],
      url: 'https://buy.indiatimes.com/ET/plans',
      links: [
        ['ET Prime Home', 'https://economictimes.indiatimes.com/prime'],
        ['Academic Plan', 'https://buy.indiatimes.com/ET/student'],
        ['ET Wealth', 'https://economictimes.indiatimes.com/et-wealth'],
      ],
      needs: ['finance', 'news'],
    },
    {
      id: 'toi',
      name: 'TOI+',
      cat: 'News',
      color: '#b5262d',
      price: 'Rs 2,599 (6+6M) · Rs 3,899 (1+1Y) · Rs 6,499 (2+2Y)',
      desc: '300+ exclusive TOI+ stories every month, TOI ePaper (PDF & Digital View), 6 curated weekly newsletters, and 95% fewer ads.',
      highlights: ['Tiers: TOI+, TOI+ & ePaper, and TOI+ + ETPrime', 'Higher plans bundle ETPrime & Stock Reports Plus', 'Claim complimentary access at /TOI/complimentary'],
      url: 'https://buy.indiatimes.com/TOI/plans',
      links: [
        ['TOI+ Hub', 'https://timesofindia.indiatimes.com/toi-plus'],
        ['Claim Complimentary', 'https://buy.indiatimes.com/TOI/complimentary'],
      ],
      needs: ['news'],
    },
    {
      id: 'yoga',
      name: 'Times Health+ Daily Yoga',
      cat: 'Wellness',
      color: '#167d75',
      price: 'Flexible plans + 3 months free with 1-yr ET Prime',
      desc: 'Daily 1-hour live online yoga, pranayama, meditation, and mobility sessions with The Yoga Institute & Yogacharya Surakshit Goswami.',
      highlights: ['Morning & evening batches with slot switching', 'Daily WhatsApp class links & reminders', 'For professionals, homemakers, seniors & learners'],
      url: 'https://timeshealthplus.com/TH/plans',
      links: [
        ['Times Health+', 'https://timeshealthplus.com/'],
        ['Member Dashboard', 'https://timeshealthplus.com/TH/dashboard'],
      ],
      needs: ['wellness'],
    },
    {
      id: 'diet',
      name: 'Times Health+ Diet Plans',
      cat: 'Wellness',
      color: '#2e7d32',
      price: 'From Rs 64/day · Up to 50% off · No Cost EMI (3 & 6M)',
      desc: 'Dietitian-led nutrition built around home-cooked Indian food across 80 regional cuisines and 2,500+ meal combinations.',
      highlights: ['Weekly 1-on-1 dietitian check-ins (Mon-Sat)', 'Covers weight management, metabolic & gut wellness', '8 free tools: BMI, macros & nutrition checks'],
      url: 'https://timeshealthplus.com/TH/diet-plans',
      links: [
        ['Diet Plans', 'https://timeshealthplus.com/TH/diet-plans'],
        ['Yoga Plans', 'https://timeshealthplus.com/TH/plans'],
      ],
      needs: ['wellness'],
    },
    {
      id: 'marathon',
      name: 'Times Marathon',
      cat: 'Events',
      color: '#be6521',
      price: 'Bengaluru 10K Classic Rs 2,118 · Premium Rs 6,342',
      desc: '4-city running series (Hyderabad 2026, Bengaluru Dec 20 2026, Mumbai 2027, Delhi 2027) with 3K, 5K, 10K & 21.1K Half Marathon.',
      highlights: ['Timing chips, certified results & finisher medals', 'Delhi prize money across 5K, 10K & 21.1K categories', 'Non-refundable & non-transferable registrations'],
      url: 'https://timeshealthplus.com/times-events/marathon',
      links: [
        ['Bengaluru 2026', 'https://timeshealthplus.com/times-events/marathon/bengaluru/2026'],
        ['Delhi Reference', 'https://timeshealthplus.com/times-events/marathon/delhi/2026'],
      ],
      needs: ['run', 'wellness'],
    },
    {
      id: 'corporate',
      name: 'Corporate & Campus Bundles',
      cat: 'Corporate',
      color: '#364fc7',
      price: 'Custom bulk pricing across ET, Health+ & Marathon',
      desc: 'Group subscriptions for ET Prime Campus/Corporate, Times Health+ Corporate Wellness (up to 3x ROI), and Marathon bulk team entries.',
      highlights: ['28% fewer sick days & 33% higher engagement benchmark', 'Bulk corporate bibs & sponsorship for 4-city marathons', 'Dedicated onboarding & activity reporting'],
      url: 'https://buy.indiatimes.com/ET/corpcampusinfo',
      links: [
        ['ET Corporate', 'https://buy.indiatimes.com/ET/corpcampusinfo'],
        ['Health+ Corporate', 'https://timeshealthplus.com/TH/corporate-wellness'],
      ],
      needs: ['corporate', 'finance', 'wellness'],
    },
  ];

  const g = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const selected = new Set((params.get('plans') || '').split(',').filter((id) => plans.some((p) => p.id === id)));
  let filter = 'All';
  let ragMode = 'agent';
  const ragHistory = [];

  if (params.get('view') === 'customer') {
    g('need').closest('div').hidden = true;
    document.querySelector('.eyebrow').textContent = 'Your personalised plan shortlist';
  }

  function shareUrl() {
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('view', 'customer');
    u.searchParams.set('plans', [...selected].join(','));
    return u.href;
  }

  function render() {
    const need = g('need').value;
    const matches = (p) => need === 'all' || p.needs.includes(need);
    g('pitch').textContent =
      need === 'all'
        ? 'Ask what matters most before pitching price. Verify existing ET/TOI/Yoga entitlements before cross-selling.'
        : 'Recommended starting point: ' + plans.filter(matches).map((p) => p.name).join(' and ') + '. Confirm relevance before discussing tenure.';

    g('cards').innerHTML = plans
      .filter((p) => filter === 'All' || p.cat === filter)
      .sort((a, b) => Number(matches(b)) - Number(matches(a)))
      .map((p) => {
        const isSel = selected.has(p.id);
        return (
          '<article class="card ' + (isSel ? 'selected' : '') + '" style="--brand:' + p.color + '">' +
            '<span class="muted">' + p.cat + (need !== 'all' && matches(p) ? ' · Relevant' : '') + '</span>' +
            '<h3>' + p.name + '</h3>' +
            '<div class="muted" style="font-weight:600;color:#20252a">' + p.price + '</div>' +
            '<p class="card-body">' + p.desc + '</p>' +
            '<ul class="meta-list">' + p.highlights.map((h) => '<li>' + h + '</li>').join('') + '</ul>' +
            '<button type="button" data-plan="' + p.id + '" aria-pressed="' + isSel + '">' + (isSel ? 'Remove from shortlist' : 'Add to shortlist') + '</button>' +
            '<div class="sub-links"><a href="' + p.url + '" target="_blank" rel="noopener">Official page</a>' +
            p.links.map((l) => '<a href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + '</a>').join('') +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    g('count').textContent = selected.size + ' selected';
    g('selection').innerHTML =
      plans
        .filter((p) => selected.has(p.id))
        .map((p) => '<li><a href="' + p.url + '" target="_blank" rel="noopener">' + p.name + '</a> <span class="muted">(' + p.cat + ')</span></li>')
        .join('') || '<li>No plans selected yet.</li>';

    g('copy').disabled = !selected.size;
    g('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Explore your Times plan shortlist: ' + shareUrl());
    g('wa').hidden = !selected.size;
    g('filters').innerHTML = ['All', 'News', 'Wellness', 'Events', 'Corporate']
      .map((f) => '<button type="button" data-filter="' + f + '" aria-pressed="' + (filter === f) + '">' + f + '</button>')
      .join('');
  }

  g('bundles').innerHTML =
    '<button type="button" data-bundle="et,toi">News &amp; markets (ET + TOI+)</button>' +
    '<button type="button" data-bundle="yoga,diet">Daily wellness (Yoga + Diet)</button>' +
    '<button type="button" data-bundle="yoga,marathon">Active runner (Yoga + Marathon)</button>' +
    '<button type="button" data-bundle="et,yoga,marathon">Complete Times ecosystem</button>';

  const LOCAL_CORPUS = [
    { id: 'et-plans', domain: 'et', title: 'ET Prime Subscription Plans & Pricing', url: 'https://buy.indiatimes.com/ET/plans', text: 'ET Prime annual plans on buy.indiatimes.com/ET/plans: Essential ET Prime Rs 250/mo (Rs 2,999 billed annually), ET Prime + AI Edge Rs 417/mo (Rs 4,999/yr), ET Prime + AI Edge + The Economist Rs 583/mo (Rs 6,999/yr). Includes Stock Reports Plus (4,000+ companies), Alpha Trades, BigBull Portfolio, ET & TOI ePaper, complimentary TOI+, Docubay, and TimesHealth+ Daily Yoga. Confirm current offers on official ET.' },
    { id: 'toi-plans', domain: 'toi', title: 'TOI+ Plans, Tiers & ePaper', url: 'https://buy.indiatimes.com/TOI/plans', text: 'TOI+ plans on buy.indiatimes.com/TOI/plans: 6+6 Months Rs 2,599 (Rs 217/mo), 1+1 Year Rs 3,899 (Rs 162/mo), 2+2 Years Rs 6,499 (Rs 135/mo). Tiers: TOI+, TOI+ & ePaper, TOI+ ePaper & ETPrime. 300+ exclusives/month, 6 newsletters, 95% fewer ads. Claim complimentary at buy.indiatimes.com/TOI/complimentary.' },
    { id: 'health-yoga', domain: 'health', title: 'Times Health+ Online Daily Yoga', url: 'https://timeshealthplus.com/TH/plans', text: 'Times Health+ Daily Yoga (timeshealthplus.com/TH/plans): 1-hour live online sessions, morning & evening batches with slot switching, WhatsApp reminders & support. Instructors include Apurva & Shynee, The Yoga Institute, Yogacharya Surakshit Goswami, Sneha Rathi. 3 months free with 1-yr ET Prime.' },
    { id: 'health-diet', domain: 'health', title: 'Times Health+ Diet Plans & Free Tools', url: 'https://timeshealthplus.com/TH/diet-plans', text: 'Times Health+ Diet Plans (timeshealthplus.com/TH/diet-plans): From Rs 64/day, up to 50% off, No Cost EMI (3 & 6 months). Weekly 1-on-1 dietitian check-ins (Mon-Sat). Covers weight management, metabolic & gut wellness; 2,500+ Indian meals, 80 regional cuisines, 8 free calculators.' },
    { id: 'marathon-series', domain: 'marathon', title: 'Times Marathon 4-City Series & Bengaluru 2026', url: 'https://timeshealthplus.com/times-events/marathon/bengaluru/2026', text: 'Times Marathon 4-city series: Hyderabad 2026, Bengaluru Dec 20 2026 (Sree Kanteerava Stadium), Mumbai 2027, Delhi 2027. Categories: 3K, 5K, 10K, 21.1K. Bengaluru 10K Classic Run Rs 2,118 + taxes; 10K Premium Pass Rs 6,342 GST incl. (express bib, physio, lounge, buffet breakfast).' },
    { id: 'marathon-delhi', domain: 'marathon', title: 'Delhi Half Marathon Cut-offs & Prize Money', url: 'https://timeshealthplus.com/times-events/marathon/delhi/2026', text: 'Delhi cut-offs: 21K 3h30m, 10K 90m, 5K 60m, 2K Fun Run 60m (no timing chip/prize). Prize money: 21.1K Overall Rs 35K/25K/15K, Age Rs 20K/15K/10K; 10K Overall Rs 25K/15K/10K, Age Rs 15K/10K/5K; 5K Overall Rs 10K/7.6K/5K. Registrations are non-refundable and non-transferable.' },
    { id: 'et-platform', domain: 'et', title: 'ET Complete Platform: Markets, Tech, Wealth & B2B', url: 'https://economictimes.indiatimes.com/', text: 'The Economic Times spans Markets, Stocks, Mutual Funds, Economy, Industry, Tech & Startups, ET Wealth, ePaper, and 26+ ET B2B verticals (ETAuto, ETCIO, ETBrandEquity, ETBFSI, ETRetail, ETHealthWorld, ETEnergyWorld, ETGovernment, ETEnterpriseAI) with official RSS feeds.' },
    { id: 'toi-platform', domain: 'toi', title: 'TOI Complete Platform: India, World, Cities, Sports & ETimes', url: 'https://timesofindia.indiatimes.com/', text: 'The Times of India spans India, World (US, UK, Europe, Middle East, China, NRI), Business, Sports & Cricket, ETimes Entertainment, Life & Style, Science, Environment, Tech, Education, TOI Voices, ePaper, and 32+ City Editions with official RSS feeds.' },
  ];

  function localRetrieve(query, domain) {
    const terms = query.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').split(/\s+/).filter((t) => t.length > 1);
    return LOCAL_CORPUS
      .map((c) => {
        const hay = (c.title + ' ' + c.text).toLowerCase();
        let score = 0;
        terms.forEach((t) => { if (hay.includes(t)) score += 1.5; });
        if (domain !== 'all' && c.domain === domain) score += 2.5;
        return { ...c, sourceType: 'platform-db', score: Number(score.toFixed(2)) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderRagResult(data) {
    const liveNote = data.liveChunksIndexed ? ' · +' + data.liveChunksIndexed + ' live' : '';
    g('rag-engine-badge').textContent = 'Engine: ' + (data.engine || 'rag') + ' · Scope: ' + (data.domain || 'all').toUpperCase() + liveNote;
    if (window.TimesAdaptiveAssistant && data.envelope) {
      window.TimesAdaptiveAssistant.renderResponse(g('rag-answer'), data, {
        lastQuery: g('rag-input').value,
        onFollowUp: (q, d) => {
          if (q) g('rag-input').value = q;
          askRag(q || g('rag-input').value, d);
        },
      });
      g('rag-sources').innerHTML = '';
      return;
    }
    g('rag-answer').textContent = data.answer || '';
    const cites = data.citations || [];
    g('rag-sources').innerHTML = cites.length
      ? cites
          .map(
            (c) =>
              '<div class="source-item">' +
                '<strong>[' + c.index + '] ' + escapeHtml(c.title) + '</strong>' +
                '<span class="source-score">' + escapeHtml((c.sourceType || 'platform-db').toUpperCase()) + ' · ' + c.score + '</span><br>' +
                '<a href="' + escapeHtml(c.url) + '" target="_blank" rel="noopener">' + escapeHtml(c.url) + '</a>' +
                (c.publishedAt ? '<div class="muted" style="font-size:11px">' + escapeHtml(c.publishedAt) + '</div>' : '') +
                '<div class="muted" style="font-size:12px;margin-top:3px">' + escapeHtml(c.snippet) + '</div>' +
              '</div>'
          )
          .join('')
      : '<span class="muted">No matching chunks found.</span>';
  }

  async function askRag(queryText, depthOverride) {
    const q = String(queryText || '').trim();
    if (!q) return;
    const domain = g('rag-domain').value;
    g('rag-submit').disabled = true;
    g('rag-engine-badge').textContent = 'Retrieving & synthesizing...';
    g('rag-answer').textContent = 'Querying indexed ET, TOI, Times Health+, Marathon DB & live official feeds...';

    try {
      const res = await fetch('/api/et-rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, domain, mode: ragMode, depth: depthOverride || undefined, history: ragHistory.slice(-4), topK: 6, live: true }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      ragHistory.push({ role: 'user', content: q }, { role: 'assistant', content: data.answer });
      renderRagResult(data);
    } catch {
      const picked = localRetrieve(q, domain);
      const answer =
        (ragMode === 'agent' ? 'Agent Copilot (local RAG fallback):\n\n' : 'Customer Assistant (local RAG fallback):\n\n') +
        picked.slice(0, 3).map((c, i) => '[' + (i + 1) + '] ' + c.title + ': ' + c.text).join('\n\n');
      renderRagResult({
        answer,
        engine: 'client-rag-fallback',
        domain,
        citations: picked.map((c, i) => ({
          index: i + 1,
          title: c.title,
          url: c.url,
          score: c.score,
          snippet: c.text.slice(0, 150) + '...',
        })),
      });
    } finally {
      g('rag-submit').disabled = false;
    }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.plan) {
      const id = b.dataset.plan;
      selected.has(id) ? selected.delete(id) : selected.add(id);
      render();
      const btn = document.querySelector('[data-plan="' + id + '"]');
      if (btn) btn.focus();
    } else if (b.dataset.filter) {
      filter = b.dataset.filter;
      render();
      const btn = document.querySelector('[data-filter="' + filter + '"]');
      if (btn) btn.focus();
    } else if (b.dataset.bundle) {
      b.dataset.bundle.split(',').forEach((id) => selected.add(id));
      render();
      g('status').textContent = 'Combination added. Confirm complimentary overlaps before quoting combined pricing.';
    } else if (b.dataset.ragMode) {
      ragMode = b.dataset.ragMode;
      document.querySelectorAll('[data-rag-mode]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.ragMode === ragMode)));
    } else if (b.dataset.ragQ) {
      g('rag-input').value = b.dataset.ragQ;
      askRag(b.dataset.ragQ);
    }
  });

  g('need').addEventListener('change', render);
  g('reset').addEventListener('click', () => {
    selected.clear();
    render();
    g('status').textContent = 'Shortlist cleared.';
  });
  g('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      g('status').textContent = 'Customer link copied.';
    } catch {
      g('status').textContent = shareUrl();
    }
  });
  g('rag-form').addEventListener('submit', (e) => {
    e.preventDefault();
    askRag(g('rag-input').value);
  });

  const cases = {
    article: ['THE ECONOMIC TIMES', 'ET Prime', 'Premium business analysis', 'Read 1,500+ exclusives, HBR stories, and Sectoral Deep Dives without paywall interruptions.', 'https://buy.indiatimes.com/ET/plans', 'Unsure which ET Prime tenure fits?', 'Compare 6+6M (Rs 2,699), 1+1Y (Rs 3,899), and complimentary TOI+ & Yoga perks.', 'et'],
    stock: ['ET MARKETS · PRIME', 'ET Prime Pro Tools', 'Stock Reports Plus & Alpha Trades', 'Access Stock Scores for 4,000+ companies, Alpha Trades, and BigBull Portfolio.', 'https://buy.indiatimes.com/ET/plans', 'Want a walkthrough of the research tools?', 'Explain subscription features and data tools only, never stock tips or guaranteed returns.', 'et'],
    toi: ['THE TIMES OF INDIA', 'TOI+', '300+ TOI+ exclusives & ePaper', 'Compare TOI+, TOI+ & ePaper, and the bundled ETPrime tier from Rs 2,599.', 'https://buy.indiatimes.com/TOI/plans', 'Need help choosing between TOI+ and ET Prime?', 'A specialist can check whether you need TOI+ ePaper alone or the bundled ETPrime plan.', 'toi'],
    health: ['TIMES HEALTH+', 'Yoga & Diet Plans', 'Daily live Yoga & personalised Diet Plans', 'Join morning/evening Yoga batches or dietitian-led nutrition from Rs 64/day.', 'https://timeshealthplus.com/TH/plans', 'Want to pick a batch or diet condition?', 'Check if you already get 3 months of TimesHealth+ Yoga free via ET Prime.', 'yoga'],
    marathon: ['TIMES MARATHON', '4-City Running Series', 'Bengaluru Dec 2026 & Delhi 2027', 'Choose 3K, 5K, 10K (Classic Rs 2,118 / Premium Rs 6,342), or 21.1K Half Marathon.', 'https://timeshealthplus.com/times-events/marathon', 'Need help with race categories or group bibs?', 'Review cut-offs, bib expo rules, and non-refundable policy before checkout.', 'marathon'],
    payment: ['TIMES CHECKOUT', 'Official Support', 'Complete your subscription safely', 'Return to buy.indiatimes.com or timeshealthplus.com to complete UPI or card checkout.', 'https://buy.indiatimes.com/ET/plans', 'Having difficulty paying or claiming complimentary access?', 'Guide to official checkout or /TOI/complimentary. Never ask for verification codes or payment credentials.', 'et'],
  };

  function updateLab() {
    const c = cases[g('surface').value];
    g('previewMast').textContent = c[0];
    g('previewEyebrow').textContent = c[1];
    g('surfaceTitle').textContent = c[2];
    g('surfaceDesc').textContent = c[3];
    g('surfaceCta').href = c[4];
    g('nudgeTitle').textContent = c[5];
    g('nudgeDesc').textContent = c[6];
    g('nudge').hidden = g('variant').value === 'existing';
    g('preview').style.maxWidth = g('viewport').value === 'mobile' ? '360px' : 'none';
    g('request').hidden = true;
    g('leadStatus').textContent = '';
    g('context').textContent = 'Lead context: ' + c[2] + ' (' + c[1] + '). Ask permission before pitching.';
    g('recommendation').textContent =
      c[7] === 'et'
        ? 'Lead with ET Prime 1+1 Year (Rs 3,899) when they need both markets and daily news, since 1-yr TOI+ and 3-mo Yoga are complimentary.'
        : c[7] === 'yoga'
        ? 'Check if the customer already holds ET Prime (3 months Yoga complimentary) before pitching standalone Yoga or Diet Plans (Rs 64/day).'
        : 'Match the exact tier on the official page and confirm non-refundable terms prior to payment.';
  }

  const replies = {
    value: 'Ask which specific output they want (4,000+ Stock Reports, TOI ePaper, daily Yoga batches, or 10K race timing) and map only relevant benefits.',
    price: 'Break down the effective monthly cost (e.g., Rs 162/mo on 1+1 Year ET Prime/TOI+ or Rs 64/day on Diet Plans with No Cost EMI) and check special plan eligibility.',
    payment: 'Direct the customer to official checkout on buy.indiatimes.com or timeshealthplus.com. Never ask for verification codes or payment credentials.',
    refund: 'State policy transparently: ET Prime/TOI+ have no free trial or post-purchase refund, and Marathon registrations are non-refundable and non-transferable.',
    time: 'Offer a mutually agreed callback slot or send the shareable shortlist link via WhatsApp without pressure.',
  };

  function updateObjection() { g('response').textContent = replies[g('objection').value]; }
  function checkEligibility() { g('lead').disabled = !(g('consent').checked && g('time').value); }

  ['surface', 'viewport', 'variant'].forEach((id) => g(id).addEventListener('change', updateLab));
  g('objection').addEventListener('change', updateObjection);
  g('assist').addEventListener('click', () => { g('request').hidden = false; g('intent').focus(); });
  ['consent', 'time'].forEach((id) => g(id).addEventListener('change', checkEligibility));
  g('lead').addEventListener('click', () => {
    g('leadStatus').textContent = 'Preview only: ' + g('surfaceTitle').textContent + ' / ' + g('intent').value + ' / ' + g('time').value + '. No actual lead submitted.';
  });
  g('addRecommended').addEventListener('click', () => {
    selected.add(cases[g('surface').value][7]);
    render();
    g('selection').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  g('askRagJourney').addEventListener('click', () => {
    const c = cases[g('surface').value];
    const objText = g('objection').options[g('objection').selectedIndex].text;
    const q = 'For ' + c[1] + ' (' + c[2] + '), how should an agent handle the objection "' + objText + '" and what official plans/URLs apply?';
    g('rag-input').value = q;
    g('rag-console').scrollIntoView({ behavior: 'smooth', block: 'start' });
    askRag(q);
  });

  function calc() {
    const n = (id) => Math.max(0, Number(g(id).value) || 0);
    const p = (id) => Math.min(100, n(id)) / 100;
    const l = n('visits') * p('leadRate');
    const c = l * p('contactRate');
    const s = c * p('convRate');
    g('result').textContent = [
      Math.round(l) + ' qualified leads',
      Math.round(c) + ' connected calls',
      Math.round(s) + ' paid subscriptions',
      Math.round(s * p('attachRate')) + ' additional paid cross-sells',
    ].join('  |  ');
  }
  ['visits', 'leadRate', 'contactRate', 'convRate', 'attachRate'].forEach((id) => g(id).addEventListener('input', calc));

  render();
  updateLab();
  updateObjection();
  calc();
})();
