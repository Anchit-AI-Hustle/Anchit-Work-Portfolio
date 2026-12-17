// Adaptive Assistant Response Engine for Ask TOI, Ask ET, Times Health+,
// Times Marathon, Membership Concierge, Personal Intelligence Agents, and AI TeleSuite Copilots.

const INTENT_RULES = [
  { intent: 'agent_creation', re: /\b((create|build|set up)\s+(?:an?\s+)?(?:[\w-]+\s+){0,4}agent|keep me updated|keep me informed|track this|monitor|follow (?:the )?(?:topic|news|company|industry)|watch (?:the )?(?:topic|news|company|industry)|daily briefing|every morning|set up (an? )?alert|news agent)\b/i, answerType: 'Personal intelligence agent' },
  { intent: 'catch_up', re: /\b(catch( me)? up|what did i miss|haven'?t followed|missed this week|past week)\b/i, answerType: 'Personalised catch-up briefing' },
  { intent: 'comparison', re: /\b(compare|vs\.?|versus|difference between|better than|which one)\b/i, answerType: 'Comparison table' },
  { intent: 'cause_effect', re: /\b(why did|why is|why are|reason behind|what caused|fell today|falling|rising)\b/i, answerType: 'Cause-and-effect analysis' },
  { intent: 'impact_analysis', re: /\b(impact|consequence|affect|implication|what does .* mean for|how will .* affect)\b/i, answerType: 'Impact analysis' },
  { intent: 'historical_timeline', re: /\b(timeline|history|historical|over time|since when|evolution)\b/i, answerType: 'Timeline' },
  { intent: 'numerical_analysis', re: /\b(how much|price|pricing|cost|fee|emi|rate|score|prize|cut-?off|bmi|revenue|profit|sensex|nifty|vix)\b/i, answerType: 'Charts and data cards' },
  { intent: 'preparation_plan', re: /\b(prepare|preparation|training plan|routine|10k|half marathon|21k|start yoga|consistency)\b/i, answerType: 'Personalised action plan' },
  { intent: 'event_discovery', re: /\b(find .* event|upcoming marathon|race near|bengaluru|delhi|hyderabad|mumbai|registration)\b/i, answerType: 'Curated recommendations' },
  { intent: 'programme_discovery', re: /\b(which .* (plan|programme|program|class|membership)|suitable for me|should i buy|recommend)\b/i, answerType: 'Decision-support response' },
  { intent: 'step_by_step', re: /\b(how to|how do i|steps|checklist|race-?day|claim complimentary|restore access)\b/i, answerType: 'Step-by-step guidance' },
  { intent: 'news_briefing', re: /\b(what('?s| is) happening|daily briefing|morning briefing|news today|headlines|near me|city)\b/i, answerType: 'Latest developments briefing' },
  { intent: 'latest_info', re: /\b(latest|breaking|today|current|recent|update|live)\b/i, answerType: 'Latest developments briefing' },
  { intent: 'topic_explanation', re: /\b(explain|what is|what are|like i'?m a beginner|simple language|how does .* work)\b/i, answerType: 'Concept explanation' },
];

const DEPTH_LEVELS = new Set(['instant', 'quick', 'standard', 'detailed', 'deep']);

function resolveDepth(query, requestedDepth) {
  if (requestedDepth && DEPTH_LEVELS.has(String(requestedDepth).toLowerCase())) {
    return String(requestedDepth).toLowerCase();
  }
  const q = String(query || '').toLowerCase();
  if (/\b(short|shorter|brief|quick|60-second|one line|tldr)\b/.test(q)) return 'quick';
  if (/\b(deep dive|everything important|comprehensive|full research|detailed analysis)\b/.test(q)) return 'deep';
  if (/\b(more detail|details|elaborate|explain with examples|thorough)\b/.test(q)) return 'detailed';
  return 'standard';
}

function classifyIntent(query, domain = 'all', mode = 'customer') {
  const q = String(query || '').trim();
  let matched = { intent: 'direct_factual', answerType: 'Direct answer' };
  for (const rule of INTENT_RULES) {
    if (rule.re.test(q)) {
      matched = { intent: rule.intent, answerType: rule.answerType };
      break;
    }
  }

  let businessUnit = 'ask_toi';
  if (mode === 'agent') businessUnit = 'telesuite_copilot';
  else if (matched.intent === 'agent_creation') businessUnit = domain === 'et' ? 'ask_et' : domain === 'toi' ? 'ask_toi' : 'personal_agent';
  else if (/\b(membership|subscribe|subscription|buy|concierge|complimentary|already have access|cheaper option)\b/i.test(q)) businessUnit = 'membership_concierge';
  else if (domain === 'et') businessUnit = 'ask_et';
  else if (domain === 'toi') businessUnit = 'ask_toi';
  else if (domain === 'health') businessUnit = 'times_health';
  else if (domain === 'marathon') businessUnit = 'times_marathon';

  return {
    intent: matched.intent,
    answerType: matched.answerType,
    businessUnit,
  };
}

function cleanNoEmDash(text) {
  return String(text || '').replace(/\u2014/g, ', ').replace(/\s+,/g, ',').trim();
}

function buildSpokenAnswer(directAnswer, followUp) {
  const plain = String(directAnswer || '')
    .replace(/\[\d+\]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = plain.split(/(?<=[.!?])\s+/).filter(Boolean);
  const core = sentences.slice(0, 3).join(' ');
  const tail = followUp ? ` ${followUp}` : '';
  return cleanNoEmDash((core + tail).slice(0, 420));
}

function deriveAgentProposal(query, businessUnit) {
  const q = String(query || '').trim();
  const topics = [];
  if (/\b(ai|artificial intelligence|agent|llm|tech)\b/i.test(q)) topics.push('AI & Technology');
  if (/\b(market|sensex|nifty|stock|rbi|economy|company|finance)\b/i.test(q)) topics.push('Markets & Business');
  if (/\b(yoga|wellness|diet|health|sleep)\b/i.test(q)) topics.push('Health & Wellness');
  if (/\b(marathon|run|running|10k|21k)\b/i.test(q)) topics.push('Running & Marathons');
  if (!topics.length) topics.push('India & Global News');

  const frequency = /\b(weekly|week|weekend)\b/i.test(q) ? 'Weekly' : 'Daily';
  const coverage = /\b(global|world|us|europe)\b/i.test(q) ? 'India and Global' : 'India';

  return {
    agentName: `My ${topics[0]} Intelligence Agent`,
    objective: q || `Track key developments in ${topics.join(', ')}`,
    topics,
    coverage,
    language: 'English (supports Hindi & Hinglish follow-ups)',
    depth: 'Important developments + analysis',
    frequency,
    deliveryTime: '08:00 IST (suggested)',
    significantUpdateCriteria: 'Material developments, official announcements, or verified changes since the last briefing',
    briefingLayers: [
      'Executive summary',
      'New developments',
      'Why they matter',
      'Changes since last briefing',
      'Deeper insights',
      'What to watch next',
      'Ask your agent',
    ],
    requiresConfirmation: true,
  };
}

function buildVisualComponents(intent, businessUnit, chunks, query) {
  const components = [];
  if (intent === 'agent_creation' && ['ask_et', 'ask_toi'].includes(businessUnit)) {
    components.push({
      type: 'agent_card',
      title: 'Proposed Personal Intelligence Agent',
      data: deriveAgentProposal(query, businessUnit),
    });
  }

  if (intent === 'preparation_plan' && businessUnit === 'times_marathon') {
    components.push({
      type: 'checklist',
      title: 'Race-day & preparation readiness',
      items: [
        'Confirm registration, category (3K/5K/10K/21.1K), and bib details',
        'Check bib expo collection dates and reporting time',
        'Review official route, cut-off times, and hydration points',
        'Build gradual walk-run mileage with rest and recovery days',
        'Confirm non-refundable and non-transferable event terms',
      ],
    });
  }

  if (chunks.length >= 2 && (intent === 'comparison' || intent === 'programme_discovery' || businessUnit === 'membership_concierge')) {
    components.push({
      type: 'comparison_table',
      title: 'Verified options from retrieved sources',
      columns: ['Source', 'Platform', 'Key details'],
      rows: chunks.slice(0, 4).map((c) => [
        c.title.slice(0, 60),
        c.domain.toUpperCase(),
        c.content.slice(0, 140) + (c.content.length > 140 ? '...' : ''),
      ]),
    });
  }

  if (chunks.length && (intent === 'news_briefing' || intent === 'latest_info' || intent === 'catch_up')) {
    components.push({
      type: 'briefing_cards',
      title: 'Grounded briefing items',
      cards: chunks.slice(0, 4).map((c) => ({
        title: c.title,
        domain: c.domain.toUpperCase(),
        sourceType: c.sourceType || 'platform-db',
        publishedAt: c.publishedAt || '',
        summary: c.content.slice(0, 180) + (c.content.length > 180 ? '...' : ''),
        url: c.url,
      })),
    });
  }

  return components;
}

function buildFollowUps(intent, businessUnit) {
  if (businessUnit === 'ask_et') {
    return [
      'Explain why this matters for Indian markets',
      'Make it shorter',
      'Create a daily intelligence agent for this topic',
    ];
  }
  if (businessUnit === 'ask_toi') {
    return [
      'Give me a 60-second briefing',
      'What happens next?',
      'Keep me updated on this story',
    ];
  }
  if (businessUnit === 'times_health') {
    return [
      'Which Times Health+ batch or plan suits a beginner?',
      'Compare Yoga and Diet Plans',
      'Explain safety boundaries',
    ];
  }
  if (businessUnit === 'times_marathon') {
    return [
      'Check Bengaluru and Delhi cut-offs',
      'What should I prepare for race day?',
      'Compare Classic vs Premium pass',
    ];
  }
  if (businessUnit === 'membership_concierge') {
    return [
      'Check complimentary bundles I may already have',
      'Compare 6+6M vs 1+1Y plans',
      'What is the refund policy?',
    ];
  }
  return [
    'Make it shorter',
    'Explain with more details',
    'Create a personal agent for this topic',
  ];
}

function buildAdaptiveInstructions(classification, depth, mode) {
  const depthGuide = {
    instant: 'Keep the answer to 1 to 2 direct sentences.',
    quick: 'Keep the answer to a crisp 60-second summary (under 80 words).',
    standard: 'Provide a clear direct answer first, followed by 3 to 4 concise key points and why it matters.',
    detailed: 'Provide a direct answer first, then structured key details, implications, and background.',
    deep: 'Provide an executive direct answer first, followed by comprehensive structured analysis, comparisons, implications, and what to watch next.',
  }[depth] || 'Provide a direct answer first, then concise supporting details.';

  const unitGuide = {
    ask_et: 'Distinguish verified facts, reported analyst views, and general education. Never give personalised investment advice or invent live market quotes.',
    ask_toi: 'Focus on what happened, why it happened, why it matters, and what happens next. Distinguish verified reporting from preliminary or unconfirmed reports.',
    times_health: 'Provide general educational wellness guidance and safety boundaries. Never fabricate medical claims or substitute for qualified clinical care.',
    times_marathon: 'Use only verified event dates, cut-offs, categories, and pricing from retrieved context. Do not invent race schedules.',
    membership_concierge: 'Act as an impartial buying guide. Check complimentary overlaps (e.g. 1-yr ET Prime includes 1-yr TOI+ and 3 months Times Health+ Yoga) and recommend no extra purchase when existing access suffices.',
    personal_agent: 'Propose a structured personal intelligence agent configuration (topics, frequency, coverage, depth) and explain the 7-layer briefing format.',
    telesuite_copilot: 'Provide concise, accurate agent copilot guidance with official URLs, bundle checks, and transparent non-refundable/policy notes. Never ask for OTPs or payment credentials.',
  }[classification.businessUnit] || '';

  return [
    `Detected intent: ${classification.intent} (${classification.answerType}).`,
    `Target depth: ${depth}. ${depthGuide}`,
    unitGuide,
    'Lead directly with the answer in the first sentence. Do not open with generic filler or mention internal RAG mechanics.',
    'Do not use the em dash character anywhere in your response.',
  ].filter(Boolean).join(' ');
}

function buildResponseEnvelope({
  query,
  answer,
  engine,
  domain,
  mode,
  depth,
  classification,
  retrieved,
  entitlementTier = 'free',
}) {
  const chunks = (retrieved && retrieved.chunks) || [];
  const followUps = buildFollowUps(classification.intent, classification.businessUnit);
  const directAnswer = cleanNoEmDash(answer);
  const keyFacts = chunks.slice(0, 4).map((c) => cleanNoEmDash(`${c.title}: ${c.content.slice(0, 160)}${c.content.length > 160 ? '...' : ''}`));
  const hasLive = chunks.some((c) => c.sourceType === 'live-article' || c.sourceType === 'interlinked-url');
  const freshnessStatus = !chunks.length ? 'unavailable' : hasLive ? 'live-and-reference' : 'reference-snapshot';
  const uncertainty = !chunks.length
    ? 'No matching verified evidence was retrieved for this query.'
    : hasLive
      ? 'Includes live official RSS/web items alongside platform reference records; verify time-sensitive figures on the linked official pages.'
      : 'Grounded in indexed platform reference records; live market quotes or unpublished schedules require checking the official linked page.';

  const visualComponents = buildVisualComponents(classification.intent, classification.businessUnit, chunks, query);
  const personalAgentProposal = (classification.intent === 'agent_creation' || classification.intent === 'topic_monitoring')
    ? deriveAgentProposal(query, classification.businessUnit)
    : null;

  const recommendedActions = [
    { id: 'listen', label: 'Listen to brief', type: 'voice' },
    { id: 'save', label: 'Save answer', type: 'local' },
    { id: 'create_agent', label: 'Track this topic', type: 'agent' },
  ];
  if (chunks[0] && chunks[0].url) {
    recommendedActions.push({ id: 'open_source', label: 'Open official source', type: 'link', url: chunks[0].url });
  }

  return {
    responseId: `resp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    intent: classification.intent,
    businessUnit: classification.businessUnit,
    answerType: classification.answerType,
    depth,
    directAnswer,
    spokenAnswer: buildSpokenAnswer(directAnswer, followUps[0]),
    informationTimestamp: new Date().toISOString(),
    freshnessStatus,
    keyFacts,
    detailedExplanation: depth === 'detailed' || depth === 'deep' ? directAnswer : null,
    implications: classification.businessUnit === 'ask_et' || classification.businessUnit === 'ask_toi'
      ? 'Verify time-sensitive decisions against the cited official reporting.'
      : null,
    background: null,
    visualComponents,
    comparisons: visualComponents.find((v) => v.type === 'comparison_table') || null,
    recommendedActions,
    followUpSuggestions: followUps,
    sources: chunks.map((c, idx) => ({
      index: idx + 1,
      title: c.title,
      url: c.url,
      domain: c.domain,
      sourceType: c.sourceType || 'platform-db',
      publishedAt: c.publishedAt || '',
    })),
    evidenceReferences: chunks.map((c) => c.id),
    uncertainty,
    contextUpdate: {
      domain: retrieved?.inferredDomain || domain,
      mode,
      depth,
      businessUnit: classification.businessUnit,
      intent: classification.intent,
    },
    entitlementState: {
      tier: entitlementTier === 'prime' ? 'prime' : 'free',
      limits: entitlementTier === 'prime'
        ? { personalAgents: 10, deepResearch: 'monthly-allocation', scheduledBriefings: true }
        : { personalAgents: 1, deepResearch: 'trial', scheduledBriefings: 'trial' },
    },
    personalAgentProposal,
    engine,
  };
}

module.exports = {
  classifyIntent,
  resolveDepth,
  buildAdaptiveInstructions,
  buildResponseEnvelope,
  deriveAgentProposal,
  cleanNoEmDash,
};
