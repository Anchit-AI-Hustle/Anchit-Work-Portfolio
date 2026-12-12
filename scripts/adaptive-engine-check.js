// Verification suite for the Universal Adaptive AI Assistant Response Engine.
const assert = require('assert');
const {
  classifyIntent,
  resolveDepth,
  buildResponseEnvelope,
} = require('../api/_adaptive-engine.js');
const etRagHandler = require('../api/_et-rag.js');

function mockRes() {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    setHeader(k, v) { headers[k.toLowerCase()] = v; return this; },
    getHeader(k) { return headers[k.toLowerCase()]; },
    status(c) { statusCode = c; return this; },
    json(o) { body = o; return this; },
    send(s) { body = s; return this; },
    end() { return this; },
    get result() { return { statusCode, headers, body }; },
  };
}

async function run() {
  // 1. Intent & business unit classification
  const cases = [
    ['What is happening today in India?', 'toi', 'customer', 'news_briefing', 'ask_toi'],
    ['Why did the market fall today?', 'et', 'customer', 'cause_effect', 'ask_et'],
    ['Compare ET Prime and TOI+ plans', 'all', 'customer', 'comparison', 'all'],
    ['Which membership should I buy?', 'all', 'customer', 'programme_discovery', 'membership_concierge'],
    ['I want to run my first 10K. How should I prepare?', 'marathon', 'customer', 'preparation_plan', 'times_marathon'],
    ['I want to start yoga as a beginner', 'health', 'customer', 'preparation_plan', 'times_health'],
    ['Create an agent that keeps me updated about AI every morning', 'all', 'customer', 'agent_creation', 'personal_agent'],
    ['Customer says ET Prime is too expensive', 'et', 'agent', 'direct_factual', 'telesuite_copilot'],
  ];

  for (const [q, domain, mode, expectedIntent, expectedUnit] of cases) {
    const c = classifyIntent(q, domain, mode);
    assert.strictEqual(c.intent, expectedIntent, `Intent mismatch for "${q}": got ${c.intent}`);
    if (expectedUnit !== 'all') {
      assert.strictEqual(c.businessUnit, expectedUnit, `BusinessUnit mismatch for "${q}": got ${c.businessUnit}`);
    }
  }

  // 2. Depth resolution
  assert.strictEqual(resolveDepth('Make it shorter', null), 'quick');
  assert.strictEqual(resolveDepth('Give me a deep dive on RBI rates', null), 'deep');
  assert.strictEqual(resolveDepth('Explain with examples', null), 'detailed');
  assert.strictEqual(resolveDepth('What is inflation?', 'instant'), 'instant');
  assert.strictEqual(resolveDepth('What is inflation?', null), 'standard');

  // 3. Response envelope contract + no-em-dash + spokenAnswer hygiene
  const env = buildResponseEnvelope({
    query: 'Create a daily AI intelligence agent',
    answer: 'Here is your proposed AI agent [1] — see https://economictimes.indiatimes.com/tech for details.',
    engine: 'rag-extractive',
    domain: 'et',
    mode: 'customer',
    depth: 'standard',
    classification: classifyIntent('Create a daily AI intelligence agent', 'et', 'customer'),
    retrieved: {
      inferredDomain: 'et',
      chunks: [{
        id: 'et-tech-1',
        domain: 'et',
        title: 'ET Tech & AI Coverage',
        url: 'https://economictimes.indiatimes.com/tech',
        content: 'Coverage of AI, startups, and enterprise technology.',
        sourceType: 'platform-db',
        publishedAt: '',
      }],
    },
    entitlementTier: 'free',
  });

  const requiredFields = [
    'responseId', 'intent', 'businessUnit', 'answerType', 'depth',
    'directAnswer', 'spokenAnswer', 'informationTimestamp', 'freshnessStatus',
    'keyFacts', 'visualComponents', 'recommendedActions', 'followUpSuggestions',
    'sources', 'evidenceReferences', 'uncertainty', 'contextUpdate',
    'entitlementState', 'personalAgentProposal',
  ];
  for (const field of requiredFields) {
    assert.ok(field in env, `Missing envelope field: ${field}`);
  }
  assert.ok(!env.directAnswer.includes('\u2014'), 'directAnswer must not contain em dash');
  assert.ok(!env.spokenAnswer.includes('\u2014'), 'spokenAnswer must not contain em dash');
  assert.ok(!/\[\d+\]/.test(env.spokenAnswer), 'spokenAnswer must not contain citation brackets');
  assert.ok(!/https?:\/\//.test(env.spokenAnswer), 'spokenAnswer must not contain raw URLs');
  assert.ok(env.personalAgentProposal && env.personalAgentProposal.briefingLayers.length === 7, 'Agent proposal must include 7 briefing layers');

  // 4. End-to-end handler GET + POST (offline deterministic)
  const getRes = mockRes();
  await etRagHandler({ method: 'GET', headers: {}, socket: {} }, getRes);
  assert.strictEqual(getRes.result.statusCode, 200);
  assert.strictEqual(getRes.result.body.adaptiveEngine, true);
  assert.strictEqual(getRes.result.body.structuredEnvelope, true);

  const postRes = mockRes();
  await etRagHandler({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    socket: {},
    body: {
      query: 'Compare ET Prime and TOI+ plans',
      domain: 'all',
      mode: 'customer',
      live: false,
      freeOnly: true,
    },
  }, postRes);
  assert.strictEqual(postRes.result.statusCode, 200);
  assert.ok(postRes.result.body.envelope, 'POST response must include envelope');
  assert.strictEqual(postRes.result.body.envelope.intent, 'comparison');

  const strictMiss = mockRes();
  await etRagHandler({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    socket: {},
    body: {
      query: 'zxqv non existent topic 998877',
      domain: 'et',
      strictDomain: true,
      live: false,
      freeOnly: true,
    },
  }, strictMiss);
  assert.strictEqual(strictMiss.result.statusCode, 200);
  assert.strictEqual(strictMiss.result.body.engine, 'no-evidence');
  assert.strictEqual(strictMiss.result.body.envelope.freshnessStatus, 'unavailable');

  console.log('PASS: Adaptive Assistant Response Engine verified across all checks.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
