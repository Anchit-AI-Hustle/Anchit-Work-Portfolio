const BRANDS = new Set(['et', 'toi']);

function cleanText(value, max = 500) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function classifyIntent(question) {
  const q = String(question || '').toLowerCase();
  if (/\b(create|set up|setup|build|make)\b.{0,55}\b(agent|assistant|tracker|briefing)\b|\b(track|follow|monitor|watch|keep me updated|keep me informed)\b.{0,90}\b(topic|company|industry|market|news|developments|about|on|ai|technology|stocks)\b/.test(q)) return 'agent_creation';
  if (/\b(historical|history of|timeline of|over the years|in \d{4}|before \d{4})\b/.test(q)) return /\b(timeline|chronology)\b/.test(q) ? 'timeline' : 'historical_research';
  if (/\b(timeline|chronology|sequence of events)\b/.test(q)) return 'timeline';
  if (/\b(membership|subscription|renew|renewal|plan|price|pricing|benefit|entitlement|checkout|cost|fee|billed)\b/.test(q) && !/\b(marathon|race|run|running|bib|event)\b/.test(q)) return 'membership_guidance';
  if (/\b(compare|versus|vs\.?|difference between)\b/.test(q)) return 'comparison';
  if (/\b(calculate|how many|how much|percentage|growth rate|trend|numbers|metrics|data analysis|chart|graph)\b/.test(q)) return 'numerical_analysis';
  if (/\b(why|cause|reason|what caused|how did .* happen)\b/.test(q)) return 'cause_analysis';
  if (/\b(impact|implications|affect|effect|consequences)\b/.test(q)) return 'impact_analysis';
  if (/\b(latest|today|this week|recent|breaking|what happened|what's happening|what is happening|catch me up|briefing|updates)\b/.test(q)) return 'latest_briefing';
  if (/\b(choose|should i|which .* (best|right)|recommend|worth it|decision|decide)\b/.test(q)) return 'decision_support';
  if (/\b(yoga|wellness|nutrition|meditation|diet|programme|program|class|instructor|routine)\b/.test(q)) return 'programme_discovery';
  if (/\b(marathon|race|run|running|bib|registration|event|race day|cut.off)\b/.test(q)) return 'event_discovery';
  if (/\b(remind|complete|submit|book|register|save|share|schedule)\b/.test(q)) return 'task_completion';
  if (/\b(how to|how should i|prepare|training plan|steps|routine|checklist)\b/.test(q)) return 'action_plan';
  if (/\b(explain|what is|what are|meaning of|how does)\b/.test(q)) return 'explanation';
  return 'direct_answer';
}
function responseType(intent) {
  return ({
    agent_creation: 'personal_agent_setup', comparison: 'comparison', cause_analysis: 'cause_and_effect',
    impact_analysis: 'impact_analysis', latest_briefing: 'latest_developments', action_plan: 'step_by_step_guidance',
    explanation: 'concept_explanation', historical_research: 'historical_research', timeline: 'timeline',
    numerical_analysis: 'numerical_analysis', decision_support: 'decision_support',
    programme_discovery: 'programme_discovery', event_discovery: 'event_discovery',
    membership_guidance: 'membership_guidance', task_completion: 'task_completion', direct_answer: 'direct_answer'
  })[intent] || 'direct_answer';
}
function spoken(text) {
  return String(text || '').replace(/\[\d+\]/g, '').replace(/https?:\/\/\S+/g, '').replace(/[*_#>|]/g, ' ').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 3).join(' ').slice(0, 420);
}
function makeAgentProposal(question, brand) {
  const raw = String(question || '').trim();
  const cleaned = raw.replace(/^(please\s+)?(create|set up|setup|build|make)\s+(me\s+)?/i, '')
    .replace(/^(a|an|my|personal)\s+/i, '')
    .replace(/^(personal\s+)?(news\s+)?(intelligence\s+)?(agent|assistant|tracker)\s*/i, '')
    .replace(/^(that\s+)?(to\s+)?(track|tracks|tracking|follow|follows|following|monitor|monitors|watch|watches)\s+/i, '')
    .replace(/^(about|on)\s+/i, '')
    .replace(/\b(please|for me|every morning|daily|weekly|keep me updated|keep me informed)\b/ig, '')
    .replace(/^\s*(about|on|for|to)\s+/i, '')
    .replace(/\s+/g, ' ').trim();
  const topic = (cleaned || raw)
    .replace(/\b(agent|assistant|tracker|briefing)\b$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '')
    .trim()
    .slice(0, 100);
  const nameTopic = topic.length > 44 ? topic.slice(0, 41).trim() + '...' : topic;
  return {
    agentName: 'My ' + (nameTopic || 'News') + ' Agent', brand: BRANDS.has(brand) ? brand : 'toi',
    objective: raw.slice(0, 600), topics: [topic || 'India and global news'],
    coverage: 'India and Global', language: 'English', depth: 'Important developments + analysis',
    frequency: /\bweekly|every week\b/i.test(raw) ? 'Weekly' : 'Daily',
    deliveryTime: '08:00', timezone: 'Asia/Kolkata',
    significantUpdateCriteria: 'Material developments, official announcements and verified changes since the previous briefing.',
  };
}
function safeSources(data) {
  const list = Array.isArray(data?.sources) ? data.sources : Array.isArray(data?.citations) ? data.citations : [];
  return list.filter((s) => { try { const u = new URL(s.url); return u.protocol === 'https:' && !u.username && !u.password && !u.port; } catch { return false; } }).slice(0, 6);
}
function buildEnvelope(question, brand, data) {
  const intent = classifyIntent(question);
  const answer = cleanText(data?.answer || data?.envelope?.directAnswer || '', 8000);
  const keyPoints = (Array.isArray(data?.keyPoints) ? data.keyPoints : data?.envelope?.keyFacts || []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 5);
  const infoTiles = (Array.isArray(data?.infoTiles) ? data.infoTiles : []).slice(0, 5);
  const sources = safeSources(data);
  const live = sources.some((s) => /live|rss|news/i.test(String(s.section || s.sourceType || '')));
  const freshness = data?.freshnessStatus || (!sources.length ? 'unavailable' : live ? 'live_and_reference' : 'indexed_reference');
  const citations = sources.map((s) => ({
    title: cleanText(s.title, 240),
    url: cleanText(s.url, 1000),
    domain: cleanText(s.domain || s.brand || brand.toUpperCase(), 40),
    sourceType: cleanText(s.sourceType || s.section || 'reference', 60),
    publishedAt: cleanText(s.published_at || s.publishedAt, 80),
    snippet: cleanText(s.evidence || s.snippet || s.text, 420),
  }));
  const sections = [];
  if (answer) sections.push({ type: 'answer', title: 'Answer', content: answer });
  if (intent === 'latest_briefing' && infoTiles.length) sections.push({ type: 'developments', title: 'Relevant developments', items: infoTiles });
  if (keyPoints.length) sections.push({ type: intent === 'action_plan' ? 'checklist' : 'key_points', title: intent === 'comparison' ? 'Key differences' : intent === 'action_plan' ? 'What to do' : 'Key details', items: keyPoints });
  if (data?.detailedExplanation) sections.push({ type: 'detailed_explanation', title: 'More detail', content: cleanText(data.detailedExplanation, 5000) });
  if (data?.implications) sections.push({ type: 'implications', title: 'Why it matters', content: cleanText(data.implications, 3000) });
  if (data?.background) sections.push({ type: 'background', title: 'Background', content: cleanText(data.background, 3000) });
  if (infoTiles.length && intent !== 'latest_briefing') sections.push({ type: 'evidence', title: 'Supporting information', items: infoTiles });
  if (sources.length) sections.push({ type: 'sources', title: 'Sources', items: sources });
  const proposal = intent === 'agent_creation' ? makeAgentProposal(question, brand) : null;
  const followUps = (Array.isArray(data?.followUps) ? data.followUps : data?.envelope?.followUpSuggestions || []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 4);
  const uncertainty = data?.status === 'insufficient_evidence' || !sources.length
    ? 'I could not verify enough relevant source material to give a complete current answer.'
    : freshness === 'indexed_reference' ? 'This answer is based on indexed reference material. Time-sensitive details may need a current official check.' : '';
  return {
    schemaVersion: 2, intent, responseType: responseType(intent), answerType: responseType(intent),
    businessUnit: brand === 'et' ? 'ask_et' : brand === 'toi' ? 'ask_toi' : brand === 'health' ? 'times_health' : brand === 'marathon' ? 'times_marathon' : brand === 'all' ? 'telesuite_copilot' : 'membership_concierge',
    directAnswer: answer, spokenAnswer: cleanText(data?.spokenAnswer || data?.envelope?.spokenAnswer || spoken(answer), 420),
    depth: cleanText(data?.responsePreferences?.depth || data?.depth || 'standard', 20),
    freshnessStatus: freshness, generatedAt: new Date().toISOString(), sections, citations,
    keyFacts: keyPoints,
    detailedExplanation: data?.envelope?.detailedExplanation || data?.detailedExplanation || null,
    implications: data?.envelope?.implications || data?.implications || null,
    background: data?.envelope?.background || data?.background || null,
    comparisons: data?.envelope?.comparisons || data?.comparisons || null,
    visualComponents: (() => {
      const supplied = Array.isArray(data?.envelope?.visualComponents) ? data.envelope.visualComponents : Array.isArray(data?.visualComponents) ? data.visualComponents : [];
      const safe = supplied.filter((item) => item && ['checklist','timeline','comparison_table','bar_chart','line_chart'].includes(item.type)).slice(0, 3);
      if (!safe.length && intent === 'action_plan' && keyPoints.length) return [{ type: 'checklist', title: 'Action checklist', items: keyPoints.slice(0, 8) }];
      return safe;
    })(),
    followUpSuggestions: followUps,
    eventDates: (Array.isArray(data?.eventDates) ? data.eventDates : []).filter((item) => item && typeof item.date === 'string' && typeof item.context === 'string' && Number.isInteger(item.sourceIndex) && item.sourceIndex >= 1 && item.sourceIndex <= citations.length).slice(0, 6),
    temporalContext: {
      generatedAt: new Date().toISOString(),
      publicationDates: citations.filter((item) => item.publishedAt).map((item) => ({ title: item.title, publishedAt: item.publishedAt, url: item.url })).slice(0, 6),
    },
    recommendedActions: proposal ? [{ id: 'create_agent', label: 'Create this agent', type: 'agent' }] : (['et','toi'].includes(brand) ? [{ id: 'track_topic', label: 'Track this topic', type: 'agent' }] : []),
    personalAgentProposal: proposal, uncertainty,
  };
}

export function buildPreviousBriefingContext(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => {
    let content = {};
    let sources = [];
    try { content = JSON.parse(row.content_json || '{}'); } catch {}
    try { sources = JSON.parse(row.sources_json || '[]'); } catch {}
    return {
      generatedAt: cleanText(row.generated_at, 40),
      summary: cleanText(content.summary || content.answer || '', 900),
      sourceTitles: (Array.isArray(sources) ? sources : [])
        .map((source) => cleanText(source.title, 120))
        .filter(Boolean)
        .slice(0, 6),
    };
  }).filter((item) => item.summary || item.sourceTitles.length).slice(0, 3);
}

export { classifyIntent, responseType, spoken, makeAgentProposal, safeSources, buildEnvelope };
