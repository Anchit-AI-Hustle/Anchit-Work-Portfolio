// End-to-end functional regression & desktop/mobile QA for /et-telecalling.
// Run locally against built www/:
//   npm run build && npx serve -l 8099 www &  node scripts/et-telecalling-check.mjs
// Run against live production (also verifies Cloudflare D1, Vectorize, Workers AI, LLM, Memory & Shortlists):
//   BASE=https://anchit-tandon.com CHECK_LIVE_API=1 node scripts/et-telecalling-check.mjs
import assert from 'node:assert/strict';
import { chromium } from './_playwright.js';

const BASE = (process.env.BASE || 'http://127.0.0.1:8099').replace(/\/$/, '');
const CHECK_LIVE_API = process.env.CHECK_LIVE_API === '1' || BASE.startsWith('https://');
const VIEWPORTS = [390, 768, 1440];

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ ok: Boolean(ok), name, detail });
  if (!ok) console.error(`FAIL: ${name} -> ${detail}`);
};

async function verifyBackendApis() {
  const origin = new URL(BASE).origin;

  // 1. Health endpoint
  const hRes = await fetch(`${BASE}/et-telecalling/api/health`);
  check('API /health HTTP 200', hRes.ok, `status ${hRes.status}`);
  const health = await hRes.json();
  check('API /health shortlists KV bound', health.shortlistBinding === true, JSON.stringify(health));
  check('API /health Workers AI bound', health.workersAiBinding === true, JSON.stringify(health));
  check('API /health Vectorize bound', health.vectorizeBinding === true, JSON.stringify(health));
  for (const b of ['et', 'toi', 'health', 'marathon']) {
    check(`D1 ${b} ingested (>0 articles)`, (health.approvedPublicArticles?.[b] || 0) > 0, String(health.approvedPublicArticles?.[b]));
    check(`D1 ${b} semantic vectors reported`, Number.isFinite(Number(health.semanticVectors?.[b] || 0)), String(health.semanticVectors?.[b] || 0));
  }

  // Orchestration is deliberately not represented as active until the runtime is installed and verified.
  // The website must not claim Paperclip or AutoGPT is integrated merely because a unit manifest exists.

  // 2b. Floating /api/et-rag endpoint uses Workers AI LLM even with freeOnly:true
  const ragRes = await fetch(`${BASE}/api/et-rag`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ query: 'Compare ET Prime and TOI+ plans', domain: 'et', mode: 'customer', freeOnly: true, live: false }),
  });
  const ragData = await ragRes.json();
  check(
    'API /api/et-rag freeOnly uses grounded LLM engine (not rag-extractive)',
    ragRes.ok && Boolean(ragData.answer) && ragData.engine && ragData.engine !== 'rag-extractive' && ragData.engine !== 'no-evidence',
    `engine=${ragData.engine} citations=${ragData.citations?.length}`
  );

  // 3. Shortlist KV persistence
  const sRes = await fetch(`${BASE}/et-telecalling/api/shortlists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ plans: ['et', 'health'] }),
  });
  check('API /shortlists HTTP 200', sRes.ok, `status ${sRes.status}`);
  const sData = await sRes.json();
  check('API /shortlists returns customer ref URL', typeof sData.url === 'string' && sData.url.includes('view=customer&ref='), JSON.stringify(sData));

  // 4. Hybrid RAG + Grounded LLM + Conversational Memory across all 5 assistants
  const queries = [
    ['et', 'What is happening in the markets?'],
    ['toi', 'What are the major news developments?'],
    ['health', 'How do diet plans work?'],
    ['marathon', 'What are the upcoming events?'],
    ['membership', 'Compare ET Prime and TOI+ plans'],
  ];
  for (const [brand, question] of queries) {
    const sid = `qa_${brand}_${Date.now()}`;
    const qRes = await fetch(`${BASE}/et-telecalling/api/news/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ brand, question, sessionId: sid }),
    });
    const qData = await qRes.json();
    check(
      `RAG ${brand} answers "${question}"`,
      qRes.ok && ['grounded', 'extractive'].includes(qData.status) && qData.answer && (qData.sources || []).length > 0,
      `status=${qData.status} engine=${qData.engine} sources=${qData.sources?.length}`
    );

    // Follow-up conversational memory turn
    const followQ = brand === 'health' ? 'How do I check the current class timetable?' : brand === 'marathon' ? 'What event-specific registration requirements should I verify?' : 'How do I check the current price and renewal terms?';
    const fRes = await fetch(`${BASE}/et-telecalling/api/news/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ brand, question: followQ, sessionId: sid }),
    });
    const fData = await fRes.json();
    check(
      `Memory ${brand} recalls context (memoryTurns>=2)`,
      fRes.ok && fData.memoryTurns >= 2 && Boolean(fData.answer),
      `turns=${fData.memoryTurns} status=${fData.status}`
    );
  }

  // 5. Ambiguous query clarification & unrelated rejection
  const clarRes = await fetch(`${BASE}/et-telecalling/api/news/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ brand: 'toi', question: 'weather forecast' }),
  });
  const clarData = await clarRes.json();
  check('Ambiguous query requests clarification', clarData.status === 'clarify', JSON.stringify(clarData));

  return sData.url;
}

async function runBrowserQa(customerRefUrl) {
  const browser = await chromium.launch();
  try {
    for (const width of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      const failed = [];
      page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource:/.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400 && !r.url().includes('/api/')) failed.push(`${r.status()} ${r.url()}`);
      });

      await page.goto(`${BASE}/et-telecalling`, { waitUntil: 'networkidle' });

      const experienceStylesheetLoaded = await page.evaluate(() =>
        [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('et-telecalling-experience.css'))
      );
      check(`[${width}] professional workspace stylesheet loaded`, experienceStylesheetLoaded, 'et-telecalling-experience.css');
      const tabTargets = await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((button) => ({
        controls: button.getAttribute('aria-controls'),
        jump: button.dataset.jump,
        targetExists: Boolean(button.getAttribute('aria-controls') && document.getElementById(button.getAttribute('aria-controls')))
      })));
      const uniquePanelTargets = new Set(tabTargets.map((tab) => tab.controls)).size === tabTargets.length;
      check(`[${width}] every independent tab points to a unique existing panel`, tabTargets.every((tab) => tab.targetExists) && uniquePanelTargets, JSON.stringify(tabTargets));

      // Overview launch grid has all 5 assistants
      const launchCount = await page.$$eval('.agentlaunchgrid article', (els) => els.length);
      check(`[${width}] Overview shows 5 assistant launch cards`, launchCount === 5, `got ${launchCount}`);

      // Check every tab for zero horizontal overflow & no em dashes
      const tabIds = await page.$$eval('[role="tab"]', (bs) => bs.map((b) => b.id));
      for (const tabId of tabIds) {
        await page.click(`#${tabId}`);
        await page.waitForTimeout(80);
        if (tabId === 'tab-membership') {
          for (const brand of ['et', 'toi', 'health', 'marathon']) {
            await page.click(`[data-shop="${brand}"]`);
            await page.waitForTimeout(500);
            const geometry = await page.evaluate(() => ({
              overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              offenders: [...document.querySelectorAll('body *')].filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.right > innerWidth + 2 && !el.closest('.workspace-sidebar');
              }).slice(0, 8).map((el) => ({
                tag: el.tagName, id: el.id,
                className: typeof el.className === 'string' ? el.className : '',
                right: Math.round(el.getBoundingClientRect().right),
                width: Math.round(el.getBoundingClientRect().width)
              }))
            }));
            check(`[${width}] membership:${brand} no horizontal scroll`, geometry.overflow <= 0, `overflow ${geometry.overflow}px; offenders=${JSON.stringify(geometry.offenders)}`);

            if (width === 1440) {
              // These panels load their images lazily, so an image only starts
              // fetching once it comes near the viewport. Reading complete and
              // naturalWidth 500 ms after opening the tab therefore measured
              // images that had not been asked to load yet, and reported the four
              // marathon photographs as broken while their URLs answered 200.
              // Scroll each image into view, wait for it to settle, then read the
              // same assertion as before.
              await page.evaluate(async (b) => {
                const panel = document.querySelector(`[data-shop-panel="${b}"]`);
                if (!panel) return;
                for (const img of panel.querySelectorAll('img')) {
                  img.scrollIntoView({ block: 'center' });
                  await new Promise((resolve) => {
                    if (img.complete && img.naturalWidth > 0) return resolve();
                    img.addEventListener('load', resolve, { once: true });
                    img.addEventListener('error', resolve, { once: true });
                    setTimeout(resolve, 8000);
                  });
                }
              }, brand);
              const imgs = await page.evaluate((b) => {
                const panel = document.querySelector(`[data-shop-panel="${b}"]`);
                return [...panel.querySelectorAll('img')].map((i) => ({
                  src: i.src,
                  complete: i.complete,
                  nw: i.naturalWidth,
                }));
              }, brand);
              const broken = imgs.filter((i) => !i.complete || i.nw === 0);
              check(`[${width}] membership:${brand} all images load (${imgs.length})`, imgs.length > 0 && broken.length === 0, JSON.stringify(broken));
            }
          }
        } else {
          const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          check(`[${width}] ${tabId} no horizontal scroll`, over <= 0, `overflow ${over}px`);
        }
      }

      // Check no em-dashes in rendered body text
      const dashCount = await page.evaluate(() => (document.body.innerText.match(/—/g) || []).length);
      check(`[${width}] zero em-dash characters`, dashCount === 0, `found ${dashCount}`);
      check(`[${width}] zero console/page errors`, errors.length === 0, errors.join(' | '));
      check(`[${width}] zero failed static asset requests`, failed.length === 0, failed.join(' | '));

      await ctx.close();
    }

    // Functional UI flow check on desktop
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/et-telecalling?tab=membership`, { waitUntil: 'networkidle' });

    // Check brand-specific content in plan tabs
    await page.click('[data-shop="health"]');
    const healthTxt = await page.textContent('[data-shop-panel="health"]');
    check('Health+ tab shows yoga and nutrition with live pricing disclosure', healthTxt.includes('Daily Online Yoga') && healthTxt.includes('Personalised Diet Plan') && healthTxt.includes('Live pricing') && !healthTxt.includes('₹64'), '');
    await page.click('[data-batch-filter="morning"]');
    const batchStatus = await page.textContent('#healthBatchStatus');
    check('Health+ morning batch selector directs users to the current timetable', batchStatus.includes('Morning window selected') && batchStatus.includes('official timetable'), batchStatus);

    await page.click('[data-shop="marathon"]');
    const marathonTxt = await page.textContent('[data-shop-panel="marathon"]');
    check('Marathon tab shows edition-aware pass options without stale fees', marathonTxt.includes('Classic race entry') && marathonTxt.includes('Premium race entry') && marathonTxt.includes('edition-specific') && !marathonTxt.includes('₹2,118'), '');
    await page.click('[data-race-dist="10K"]');
    const distStatus = await page.textContent('#marathonDistStatus');
    check('Marathon 10K selector requests edition-specific eligibility and cut-off verification', distStatus.includes('10K selected') && distStatus.includes('event-specific cut-off'), distStatus);

    // Shortlist & owned entitlement exclusion
    await page.click('[data-shop="et"]');
    await page.click('[data-shop-panel="et"] [data-tier-shortlist="et"]');
    await page.click('[data-shop="health"]');
    await page.click('[data-shop-panel="health"] [data-plan="health"]');
    const selectedLabel = await page.textContent('#shopSelected');
    check('Shortlist updates count to 2 memberships (including per-tier button)', selectedLabel.includes('2 memberships'), selectedLabel);
    const shortlistCardsTxt = await page.textContent('#cards');
    check('Shortlist cards disclose live official pricing instead of archived figures', shortlistCardsTxt.includes('official ET checkout') && shortlistCardsTxt.includes('official Health+ checkout') && !shortlistCardsTxt.includes('2,999') && !shortlistCardsTxt.includes('64/day'), shortlistCardsTxt);

    await page.click('#bundle-builder summary');
    await page.check('#owned input[value="et"]');
    const afterOwned = await page.textContent('#shopSelected');
    check('Owned entitlement excludes ET from shortlist', afterOwned.includes('1 membership'), afterOwned);

    // Customer journeys: each property has its own branded journey, official CTA and guardrails.
    await page.click('#tab-growth-lab');
    const copilotHeading = await page.textContent('#growth-lab > .layout > .panel h3');
    check('Customer journeys uses a dedicated agent guidance workspace', copilotHeading.includes('AI-assisted agent guidance'), copilotHeading);
    const discoveryPrompt = await page.textContent('#context');
    check('Customer journey starts with a relevant discovery question', discoveryPrompt.includes('Start by asking:'), discoveryPrompt);
    const journeyOptions = await page.locator('#surface option').evaluateAll((els) => els.map((el) => el.value));
    check('Customer journey lab includes ET, TOI, Health+ and Marathon scenarios', ['article','toi','health','marathon'].every((x) => journeyOptions.includes(x)), journeyOptions.join(','));
    await page.selectOption('#surface', 'toi');
    check('TOI journey preview uses TOI branding and plans URL', (await page.textContent('#previewBrand')).includes('THE TIMES OF INDIA') && (await page.getAttribute('#previewCta','href')).includes('/TOI/plans'), '');
    await page.selectOption('#surface', 'health');
    check('Health+ journey preview uses Health+ branding and programme CTA', (await page.textContent('#previewBrand')).includes('TIMES HEALTH+') && (await page.getAttribute('#previewCta','href')).includes('timeshealthplus.com'), '');
    await page.selectOption('#surface', 'marathon');
    check('Marathon journey preview uses event-specific branding and official event CTA', (await page.textContent('#previewBrand')).includes('TIMES MARATHON') && (await page.getAttribute('#previewCta','href')).includes('/times-events/marathon'), '');
    await page.selectOption('#surface', 'article');
    await page.selectOption('#leadExisting', '');
    await page.click('#addRecommended');
    check('Cross-sell shortlist requires confirmed existing-membership status', (await page.textContent('#leadStatus')).includes('Confirm the customer'), await page.textContent('#leadStatus'));
    await page.selectOption('#leadExisting', 'et');
    await page.click('#addRecommended');
    check('Duplicate ET Prime recommendation is blocked', (await page.textContent('#leadStatus')).includes('duplicate purchase'), await page.textContent('#leadStatus'));
    await page.selectOption('#leadExisting', 'none');
    await page.selectOption('#objection', 'no-contact');
    await page.click('#addRecommended');
    check('Do-not-contact blocks the sales recommendation', (await page.textContent('#leadStatus')).includes('declined contact'), await page.textContent('#leadStatus'));

    // Membership Concierge has its own decision-support use cases.
    await page.click('#tab-memberconcierge');
    const conciergeText = await page.textContent('#memberconcierge');
    check('Membership Concierge exposes entitlement, comparison and support journeys', conciergeText.includes('Compare the real offer') && conciergeText.includes('Check what I already own') && conciergeText.includes('Resolve a purchase issue'), '');
    check('Membership Concierge has explicit two-way voice controls', await page.locator('#mcCallStart').count() === 1 && await page.locator('#mcCallEnd').count() === 1, '');
    check('Membership Concierge voice starts in a safe inactive state', await page.isDisabled('#mcCallEnd'), 'End call must be disabled until the user starts voice mode');

    // TeleSuite tab exposes a distinct operational execution path.
    await page.click('#tab-telesuite');
    const suiteText = await page.textContent('#telesuite');
    check('AI TeleSuite tab separates Customer 360, dialer, copilot and QA layers', ['CUSTOMER 360','NATIVE DIALER','AI COPILOT','QA & MIS'].every((x) => suiteText.includes(x)), '');
    check('AI TeleSuite tab links to the actual product workspace', (await page.getAttribute('#telesuite a.primarylink','href')).includes('ai-tele-suite.anchit-tandon.com'), '');

    // Telecaller workspace permission gate
    await page.click('#tab-salesdesk');
    const copyDisabledBefore = await page.isDisabled('#sdCopy');
    await page.check('#sdPermission');
    await page.click('#sdOptions [data-sd="toi"]');
    const copyDisabledAfter = await page.isDisabled('#sdCopy');
    check('Telecaller workspace gates handoff on customer permission', copyDisabledBefore && !copyDisabledAfter, `${copyDisabledBefore} -> ${copyDisabledAfter}`);

    // Revenue model calculator
    await page.click('#tab-economics');
    const beforeProfit = await page.textContent('#eProfit');
    await page.fill('#ev', '200000');
    const afterProfit = await page.textContent('#eProfit');
    check('Revenue model recalculates contribution dynamically', beforeProfit !== afterProfit && afterProfit.includes('₹'), `${beforeProfit} -> ${afterProfit}`);

    // Live UI assistant interaction if checking live host
    if (CHECK_LIVE_API) {
      await page.click('#tab-et-assistant');
      await page.click('[data-news="et-assistant"][data-question="What is happening in the markets?"]');
      await page.click('#et-assistant-ask');
      await page.waitForFunction(() => {
        const answer = document.getElementById('et-assistant-answer');
        return answer && !answer.hidden && answer.querySelector('.assistant-lead') && answer.querySelector('.assistant-meta-row');
      }, null, { timeout: 20000 });
      const topScrollOk = await page.evaluate(() => {
        const host = document.getElementById('et-assistant-answer');
        const card = host && host.querySelector('.assistant-answer-card');
        if (!card) return false;
        const hostRect = host.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        return cardRect.top >= hostRect.top - 16 && cardRect.top <= hostRect.bottom + 16;
      });
      check('Ask ET UI renders answer-first content and response metadata', topScrollOk, `topScrollOk=${topScrollOk}`);

      // Click suggestive follow-up topic chip to test conversation continuation
      const priorAnswer = await page.textContent('#et-assistant-answer');
      const follow = await page.$('#et-assistant-answer .followup-chip');
      if (follow) {
        await follow.click();
        await page.waitForFunction((prior) => document.getElementById('et-assistant-answer')?.textContent !== prior, priorAnswer, { timeout: 20000 });
        check('Clicking a follow-up continues the Ask ET conversation', true, '');
      } else {
        check('Ask ET exposes a relevant follow-up when the answer supports one', false, 'No follow-up chip rendered');
      }

      if (customerRefUrl) {
        await page.goto(`${BASE}${customerRefUrl}`, { waitUntil: 'networkidle' });
        const custTitle = await page.textContent('#plans');
        const custCards = await page.$$eval('#cards .card', (cs) => cs.length);
        check('Customer persisted shortlist ref URL renders saved plans', custTitle.includes('Your personalised plan shortlist') && custCards === 2, `${custTitle} cards=${custCards}`);
      }
    }

    await ctx.close();
  } finally {
    await browser.close();
  }
}

(async () => {
  let customerRefUrl = '';
  if (CHECK_LIVE_API) {
    customerRefUrl = await verifyBackendApis();
  }
  await runBrowserQa(customerRefUrl);

  const failed = results.filter((r) => !r.ok);
  console.log(`\n[et-telecalling-check] ${results.length - failed.length}/${results.length} passed (${BASE})`);
  assert.equal(failed.length, 0, `${failed.length} check(s) failed`);
})();
