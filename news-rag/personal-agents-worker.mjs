import assistantWidget from './assistant-widget.mjs';
const ORIGIN = 'https://anchit-tandon.com';
const COOKIE = '__Host-times-agent';
const FREE_AGENT_LIMIT = 1;
const MAX_DUE_PER_TICK = 12;
const BRANDS = new Set(['et', 'toi']);
function json(value, status = 200, extraHeaders = {}) {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extraHeaders });
  return new Response(JSON.stringify(value), { status, headers });
}
function readCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) { const i = part.indexOf('='); if (i >= 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim(); }
  return '';
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32)); let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function ownerFor(request, allowCreate = false) {
  let token = readCookie(request, COOKIE); let setCookie = '';
  if (!token && allowCreate) { token = randomToken(); setCookie = COOKIE + '=' + token + '; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax'; }
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return { ownerHash: '', setCookie };
  return { ownerHash: await digest(token), setCookie };
}
function originAllowed(request, url) { return request.headers.get('origin') === url.origin && url.origin === ORIGIN; }
function cleanText(value, max = 500) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function validTimezone(value) {
  const tz = cleanText(value, 80) || 'Asia/Kolkata';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date()); return tz; } catch { return 'Asia/Kolkata'; }
}
function zonedParts(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (key) => Number(parts.find((p) => p.type === key)?.value || 0);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') };
}
function localTimeToUtc(year, month, day, hour, minute, timezone) {
  const target = Date.UTC(year, month - 1, day, hour, minute, 0, 0); let guess = target;
  for (let i = 0; i < 4; i += 1) {
    const p = zonedParts(new Date(guess), timezone);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
    const delta = target - represented; if (!delta) break; guess += delta;
  }
  return guess;
}
function nextScheduledAt(timezone, deliveryTime, frequency, from = new Date()) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(deliveryTime || '08:00');
  const hour = match ? Number(match[1]) : 8; const minute = match ? Number(match[2]) : 0;
  const p = zonedParts(from, timezone); let day = Date.UTC(p.year, p.month - 1, p.day);
  let candidate = localTimeToUtc(p.year, p.month, p.day, hour, minute, timezone);
  if (candidate <= from.getTime()) {
    day += frequency === 'Weekly' ? 7 * 86400000 : 86400000;
    const d = new Date(day); candidate = localTimeToUtc(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hour, minute, timezone);
  }
  return new Date(candidate).toISOString();
}
function classifyIntent(question) {
  const q = String(question || '').toLowerCase();
  if (/\b(create|set up|setup|build|make)\b.{0,55}\b(agent|assistant|tracker|briefing)\b|\b(track|follow|monitor|watch|keep me updated|keep me informed)\b.{0,90}\b(topic|company|industry|market|news|developments|about|on|ai|technology|stocks)\b/.test(q)) return 'agent_creation';
  if (/\b(compare|versus|vs\.?|difference between)\b/.test(q)) return 'comparison';
  if (/\b(why|cause|reason|what caused|how did .* happen)\b/.test(q)) return 'cause_analysis';
  if (/\b(impact|implications|affect|effect|consequences)\b/.test(q)) return 'impact_analysis';
  if (/\b(latest|today|this week|recent|breaking|what happened|what's happening|what is happening|catch me up|briefing)\b/.test(q)) return 'latest_briefing';
  if (/\b(how to|how should i|prepare|plan|steps|routine)\b/.test(q)) return 'action_plan';
  if (/\b(explain|what is|what are|meaning of|how does)\b/.test(q)) return 'explanation';
  return 'direct_answer';
}
function responseType(intent) {
  return ({ agent_creation: 'personal_agent_setup', comparison: 'comparison', cause_analysis: 'cause_and_effect', impact_analysis: 'impact_analysis', latest_briefing: 'latest_developments', action_plan: 'step_by_step_guidance', explanation: 'concept_explanation', direct_answer: 'direct_answer' })[intent] || 'direct_answer';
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
  if (keyPoints.length) sections.push({ type: 'key_points', title: intent === 'comparison' ? 'Key differences' : intent === 'action_plan' ? 'What to do' : 'Key details', items: keyPoints });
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
    visualComponents: Array.isArray(data?.envelope?.visualComponents) ? data.envelope.visualComponents : [],
    followUpSuggestions: followUps,
    recommendedActions: proposal ? [{ id: 'create_agent', label: 'Create this agent', type: 'agent' }] : (['et','toi'].includes(brand) ? [{ id: 'track_topic', label: 'Track this topic', type: 'agent' }] : []),
    personalAgentProposal: proposal, uncertainty,
  };
}
async function proxyAssistant(request, url, path) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!originAllowed(request, url)) return json({ error: 'Invalid origin' }, 403);
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return json({ error: 'Expected JSON' }, 415);
  let body;
  try { const raw = await request.text(); if (raw.length > 8192) return json({ error: 'Request too large' }, 413); body = JSON.parse(raw); }
  catch { return json({ error: 'Invalid JSON' }, 400); }
  const legacy = path.startsWith('/et-telecalling/');
  const question = cleanText(legacy ? body.question : (body.query || body.question), 500);
  let brand = cleanText(legacy ? body.brand : (body.domain || body.brand), 20).toLowerCase();
  if (!question) return json({ error: 'A question is required' }, 400);
  if (!['et','toi','health','marathon','membership','all'].includes(brand)) brand = legacy ? 'toi' : 'all';
  const intent = classifyIntent(question);
  if (intent === 'agent_creation' && ['et','toi'].includes(brand)) {
    const proposal = makeAgentProposal(question, brand);
    const answer = 'I can create ' + proposal.agentName + ' to follow ' + proposal.topics.join(', ') + ' and prepare a ' + proposal.frequency.toLowerCase() + ' briefing. Review the settings and confirm to save it.';
    const data = { status: 'agent_proposal', answer, keyPoints: ['The agent will focus on your chosen topic.', 'Briefings are saved in your personal agent inbox.', 'You can pause, edit or delete the agent at any time.'], infoTiles: [], followUps: [], sources: [] };
    return json({ ...data, envelope: buildEnvelope(question, brand, data), agentProposal: proposal });
  }
  const membership = legacy && brand === 'membership';
  const target = legacy && !membership ? ORIGIN + '/et-telecalling/api/news/query' : ORIGIN + '/api/et-rag';
  const depth = body.depth || (/\b(short|brief|quick|tl;dr|in two lines)\b/i.test(question) ? 'quick' : /\b(deep|detailed|comprehensive|in depth|everything important)\b/i.test(question) ? 'deep' : 'standard');
  const language = body.language || (/[\u0900-\u097F]/.test(question) ? 'Hindi' : /\b(kya|kaise|kyun|hai|hain|batao|samjhao|mujhe)\b/i.test(question) ? 'Hinglish' : 'English');
  const coverage = body.coverage || (/\b(delhi|ncr|mumbai|bengaluru|bangalore|chennai|hyderabad|india)\b/i.test(question) ? 'India' : 'India and Global');
  const responsePreferences = { intent: intent === 'explanation' ? 'concept_explanation' : intent, depth, language, coverage };
  const payload = legacy && !membership
    ? { brand, question, sessionId: cleanText(body.sessionId, 80), history: Array.isArray(body.history) ? body.history.slice(-8) : [], responsePreferences }
    : { domain: membership ? 'all' : brand, query: question, mode: body.mode === 'agent' ? 'agent' : 'customer', history: Array.isArray(body.history) ? body.history.slice(-8) : [], topK: 8, live: true, depth, language, coverage };
  try {
    const upstream = await fetch(target, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(payload), signal: AbortSignal.timeout(25000) });
    let data; try { data = await upstream.json(); } catch { return json({ error: 'Assistant response could not be read' }, 502); }
    if (!upstream.ok && !data?.answer) return json({ error: 'Assistant service unavailable', upstreamStatus: upstream.status }, 502);
    const envelope = buildEnvelope(question, brand, data);
    return json({
      ...data,
      citations: envelope.citations,
      envelope,
      answer: envelope.directAnswer || data.answer || '',
    }, upstream.status);
  } catch { return json({ error: 'Assistant service temporarily unavailable. Please try again.' }, 503); }
}
async function listAgents(ownerHash, db, brand) {
  const filtered = BRANDS.has(brand);
  const sql = 'SELECT agent_id,brand,name,objective,topics_json,config_json,frequency,delivery_time,timezone,status,created_at,updated_at,last_run_at,next_run_at FROM personal_agents WHERE owner_hash=? AND status!=\'deleted\'' +
    (filtered ? ' AND brand=?' : '') + ' ORDER BY created_at DESC';
  const result = filtered ? await db.prepare(sql).bind(ownerHash, brand).all() : await db.prepare(sql).bind(ownerHash).all();
  const agents = [];
  for (const row of result.results || []) {
    const latest = await db.prepare('SELECT briefing_id,generated_at,content_json,sources_json,freshness_status FROM agent_briefings WHERE owner_hash=? AND agent_id=? ORDER BY generated_at DESC LIMIT 1').bind(ownerHash, row.agent_id).first();
    agents.push({
      id: row.agent_id, brand: row.brand, name: row.name, objective: row.objective,
      topics: JSON.parse(row.topics_json || '[]'), config: JSON.parse(row.config_json || '{}'),
      frequency: row.frequency, deliveryTime: row.delivery_time, timezone: row.timezone,
      status: row.status, createdAt: row.created_at, lastRunAt: row.last_run_at, nextRunAt: row.next_run_at,
      latestBriefing: latest ? { id: latest.briefing_id, generatedAt: latest.generated_at, content: JSON.parse(latest.content_json || '{}'), sources: JSON.parse(latest.sources_json || '[]'), freshnessStatus: latest.freshness_status } : null,
    });
  }
  return agents;
}
async function runAgent(agent, env) {
  const topicList = JSON.parse(agent.topics_json || '[]');
  const question = 'What are the latest verified developments about ' + topicList.join(', ') +
    ' that are relevant to this objective: ' + cleanText(agent.objective, 600) +
    '? Explain the important details and why they matter when supported by evidence. Use the existing agent conversation history to avoid repeating unchanged stories. If there is no significant new information, say so clearly.';
  let agentConfig = {};
  try { agentConfig = JSON.parse(agent.config_json || '{}'); } catch {}
  const depthMap = { 'Quick summary': 'quick', 'Detailed analysis': 'detailed', 'Deep research': 'deep' };
  const responsePreferences = {
    intent: 'latest_briefing',
    depth: depthMap[agentConfig.depth] || 'detailed',
    language: ['English','Hindi','Hinglish'].includes(agentConfig.language) ? agentConfig.language : 'English',
    coverage: cleanText(agentConfig.coverage || 'India and Global', 80),
  };
  const response = await fetch(ORIGIN + '/et-telecalling/api/news/query', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN },
    body: JSON.stringify({ brand: agent.brand, question, sessionId: ('agent_' + agent.agent_id.replace(/[^A-Za-z0-9_-]/g, '')).slice(0, 70), history: [], responsePreferences }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await response.json();
  if (!response.ok || !data?.answer || !Array.isArray(data.sources) || !data.sources.length || data.status === 'insufficient_evidence' || data.status === 'unavailable') return { saved: false, reason: 'insufficient_evidence' };
  if (/no (significant )?(new )?(developments|information|updates)|nothing significant has changed|no material change/i.test(data.answer)) {
    await env.ET_NEWS.prepare('UPDATE personal_agents SET last_run_at=?,updated_at=? WHERE agent_id=? AND owner_hash=?')
      .bind(new Date().toISOString(), new Date().toISOString(), agent.agent_id, agent.owner_hash).run();
    return { saved: false, reason: 'no_significant_change' };
  }
  const briefingId = 'br_' + crypto.randomUUID().replace(/-/g, '');
  const generatedAt = new Date().toISOString();
  const content = {
    title: agent.name + ' · ' + new Date(generatedAt).toLocaleDateString('en-IN', { timeZone: agent.timezone || 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }),
    summary: data.answer, keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints.slice(0, 5) : [],
    followUps: Array.isArray(data.followUps) ? data.followUps.slice(0, 4) : [],
  };
  const sources = data.sources.slice(0, 6).map((s) => ({ title: cleanText(s.title, 240), url: cleanText(s.url, 1000), publishedAt: cleanText(s.published_at, 60) }));
  await env.ET_NEWS.prepare('INSERT INTO agent_briefings(briefing_id,agent_id,owner_hash,brand,generated_at,content_json,sources_json,freshness_status) VALUES(?,?,?,?,?,?,?,?)')
    .bind(briefingId, agent.agent_id, agent.owner_hash, agent.brand, generatedAt, JSON.stringify(content), JSON.stringify(sources), data.status === 'grounded' ? 'grounded' : 'reference_only').run();
  await env.ET_NEWS.prepare('UPDATE personal_agents SET last_run_at=?,updated_at=? WHERE agent_id=? AND owner_hash=?').bind(generatedAt, generatedAt, agent.agent_id, agent.owner_hash).run();
  await env.ET_NEWS.prepare('DELETE FROM agent_briefings WHERE agent_id=? AND briefing_id NOT IN (SELECT briefing_id FROM agent_briefings WHERE agent_id=? ORDER BY generated_at DESC LIMIT 90)').bind(agent.agent_id, agent.agent_id).run();
  return { saved: true, briefingId };
}
async function handleAgents(request, env, url, path) {
  if (!env.ET_NEWS) return json({ error: 'Agent storage is unavailable' }, 503);
  if (request.method !== 'GET' && !originAllowed(request, url)) return json({ error: 'Invalid origin' }, 403);
  const owner = await ownerFor(request, true);
  if (!owner.ownerHash) return json({ error: 'A secure browser session could not be established' }, 503);
  const headers = owner.setCookie ? { 'set-cookie': owner.setCookie } : {};
  const base = path.startsWith('/et-telecalling/') ? '/et-telecalling/api/agents' : '/api/personal-agents';
  const parts = path.slice(base.length).replace(/^\/+/, '').split('/').filter(Boolean);
  if (request.method === 'GET' && !parts.length) {
    const brand = cleanText(url.searchParams.get('brand'), 10).toLowerCase();
    const agents = await listAgents(owner.ownerHash, env.ET_NEWS, brand);
    return json({ agents, entitlement: { tier: 'free', activeAgentLimit: FREE_AGENT_LIMIT, premiumEntitlementVerified: false }, delivery: 'in_app_inbox', notice: 'One active free agent is currently available per browser. Prime entitlement checks, cross-device account sync and email/push delivery are not yet connected.' }, 200, headers);
  }
  if (request.method === 'POST' && !parts.length) {
    let body;
    try { const raw = await request.text(); if (raw.length > 4096) return json({ error: 'Request too large' }, 413, headers); body = JSON.parse(raw); }
    catch { return json({ error: 'Invalid JSON' }, 400, headers); }
    const brand = cleanText(body.brand, 10).toLowerCase();
    const name = cleanText(body.name || body.agentName, 80);
    const objective = cleanText(body.objective, 600);
    const topics = Array.isArray(body.topics) ? [...new Set(body.topics.map((x) => cleanText(x, 80)).filter(Boolean))].slice(0, 8) : [];
    const frequency = body.frequency === 'Weekly' ? 'Weekly' : 'Daily';
    const deliveryTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(body.deliveryTime || '') ? body.deliveryTime : '08:00';
    const timezone = validTimezone(body.timezone);
    if (!BRANDS.has(brand) || !name || !objective || !topics.length) return json({ error: 'Invalid agent configuration' }, 400, headers);
    const existing = await env.ET_NEWS.prepare("SELECT count(*) AS n FROM personal_agents WHERE owner_hash=? AND status='active'").bind(owner.ownerHash).first();
    if (Number(existing?.n || 0) >= FREE_AGENT_LIMIT) return json({ error: 'free_agent_limit', message: 'Your free personal-agent allowance is in use. Pause or delete your current agent. Premium limits require verified subscription access.', limit: FREE_AGENT_LIMIT, upgradeUrl: brand === 'et' ? 'https://buy.indiatimes.com/ET/plans' : 'https://buy.indiatimes.com/TOI/plans' }, 409, headers);
    const id = 'ag_' + crypto.randomUUID().replace(/-/g, '');
    const now = new Date().toISOString();
    const next = nextScheduledAt(timezone, deliveryTime, frequency, new Date());
    const config = { coverage: cleanText(body.coverage, 80) || 'India and Global', language: cleanText(body.language, 40) || 'English', depth: cleanText(body.depth, 80) || 'Important developments + analysis', significantUpdateCriteria: cleanText(body.significantUpdateCriteria, 240) || 'Material developments and verified changes' };
    try {
      await env.ET_NEWS.prepare('INSERT INTO personal_agents(agent_id,owner_hash,brand,name,objective,topics_json,config_json,frequency,delivery_time,timezone,status,created_at,updated_at,next_run_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id, owner.ownerHash, brand, name, objective, JSON.stringify(topics), JSON.stringify(config), frequency, deliveryTime, timezone, 'active', now, now, next).run();
    } catch (error) {
      if (String(error).includes('UNIQUE constraint failed')) return json({ error: 'free_agent_limit', message: 'Only one active free agent is available per browser. Pause your existing agent or review the premium plan.', limit: FREE_AGENT_LIMIT, upgradeUrl: brand === 'et' ? 'https://buy.indiatimes.com/ET/plans' : 'https://buy.indiatimes.com/TOI/plans' }, 409, headers);
      return json({ error: 'Agent storage is temporarily unavailable' }, 503, headers);
    }
    return json({ ok: true, agent: { id, brand, name, objective, topics, config, frequency, deliveryTime, timezone, status: 'active', nextRunAt: next }, entitlement: { tier: 'free', activeAgentLimit: FREE_AGENT_LIMIT, premiumEntitlementVerified: false } }, 201, headers);
  }
  if (parts.length >= 1) {
    const id = parts[0];
    const existing = await env.ET_NEWS.prepare("SELECT * FROM personal_agents WHERE agent_id=? AND owner_hash=? AND status!='deleted'").bind(id, owner.ownerHash).first();
    if (!existing) return json({ error: 'Agent not found' }, 404, headers);
    if (request.method === 'GET' && parts[1] === 'briefings') {
      const result = await env.ET_NEWS.prepare('SELECT briefing_id,generated_at,content_json,sources_json,freshness_status FROM agent_briefings WHERE agent_id=? AND owner_hash=? ORDER BY generated_at DESC LIMIT 20').bind(id, owner.ownerHash).all();
      return json({ briefings: (result.results || []).map((b) => ({ id: b.briefing_id, generatedAt: b.generated_at, content: JSON.parse(b.content_json || '{}'), sources: JSON.parse(b.sources_json || '[]'), freshnessStatus: b.freshness_status })) }, 200, headers);
    }
    if (request.method === 'PATCH') {
      let body; try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400, headers); }
      const status = ['active','paused'].includes(body.status) ? body.status : existing.status;
      const name = body.name ? cleanText(body.name, 80) : existing.name;
      const objective = body.objective ? cleanText(body.objective, 600) : existing.objective;
      const frequency = body.frequency === 'Weekly' ? 'Weekly' : body.frequency === 'Daily' ? 'Daily' : existing.frequency;
      const deliveryTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(body.deliveryTime || '') ? body.deliveryTime : existing.delivery_time;
      const timezone = body.timezone ? validTimezone(body.timezone) : existing.timezone;
      let topics = [];
      let config = {};
      try { topics = JSON.parse(existing.topics_json || '[]'); } catch { topics = []; }
      try { config = JSON.parse(existing.config_json || '{}'); } catch { config = {}; }
      if (Array.isArray(body.topics)) {
        topics = [...new Set(body.topics.map((x) => cleanText(x, 80)).filter(Boolean))].slice(0, 8);
        if (!topics.length) return json({ error: 'At least one topic is required' }, 400, headers);
      }
      const incomingConfig = body.config && typeof body.config === 'object' && !Array.isArray(body.config) ? body.config : body;
      for (const key of ['coverage', 'language', 'depth', 'significantUpdateCriteria']) {
        if (typeof incomingConfig[key] === 'string') {
          const max = key === 'significantUpdateCriteria' ? 240 : 80;
          config[key] = cleanText(incomingConfig[key], max) || config[key];
        }
      }
      const next = status === 'active' ? nextScheduledAt(timezone, deliveryTime, frequency, new Date()) : null;
      try {
        await env.ET_NEWS.prepare('UPDATE personal_agents SET name=?,objective=?,topics_json=?,config_json=?,frequency=?,delivery_time=?,timezone=?,status=?,next_run_at=?,updated_at=? WHERE agent_id=? AND owner_hash=?').bind(name, objective, JSON.stringify(topics), JSON.stringify(config), frequency, deliveryTime, timezone, status, next, new Date().toISOString(), id, owner.ownerHash).run();
      } catch (error) {
        if (String(error).includes('UNIQUE constraint failed')) return json({ error: 'free_agent_limit', message: 'Another active agent is already using your free allowance. Pause it before resuming this one.', limit: FREE_AGENT_LIMIT, upgradeUrl: existing.brand === 'et' ? 'https://buy.indiatimes.com/ET/plans' : 'https://buy.indiatimes.com/TOI/plans' }, 409, headers);
        return json({ error: 'Agent update is temporarily unavailable' }, 503, headers);
      }
      return json({ ok: true, id, status, nextRunAt: next }, 200, headers);
    }
    if (request.method === 'DELETE') {
      await env.ET_NEWS.prepare('DELETE FROM agent_briefings WHERE agent_id=? AND owner_hash=?').bind(id, owner.ownerHash).run();
      await env.ET_NEWS.prepare('DELETE FROM personal_agents WHERE agent_id=? AND owner_hash=?').bind(id, owner.ownerHash).run();
      return json({ ok: true, deleted: true, briefingsDeleted: true }, 200, headers);
    }
    if (request.method === 'POST' && parts[1] === 'run') {
      const next = nextScheduledAt(existing.timezone, existing.delivery_time, existing.frequency, new Date());
      await env.ET_NEWS.prepare('UPDATE personal_agents SET next_run_at=? WHERE agent_id=? AND owner_hash=?').bind(next, id, owner.ownerHash).run();
      const result = await runAgent(existing, env);
      return json({ ok: result.saved, result }, result.saved ? 200 : 422, headers);
    }
  }
  return json({ error: 'Not found' }, 404, headers);
}
async function runDueAgents(env) {
  if (!env.ET_NEWS) return { processed: 0 };
  const now = new Date().toISOString();
  const due = await env.ET_NEWS.prepare("SELECT * FROM personal_agents WHERE status='active' AND next_run_at IS NOT NULL AND next_run_at<=? ORDER BY next_run_at LIMIT ?").bind(now, MAX_DUE_PER_TICK).all();
  let processed = 0;
  let skipped = 0;
  for (const agent of due.results || []) {
    const next = nextScheduledAt(agent.timezone, agent.delivery_time, agent.frequency, new Date());
    const claim = await env.ET_NEWS.prepare('UPDATE personal_agents SET next_run_at=?,updated_at=? WHERE agent_id=? AND owner_hash=? AND next_run_at=? AND status=?').bind(next, now, agent.agent_id, agent.owner_hash, agent.next_run_at, 'active').run();
    if (Number(claim?.meta?.changes || 0) !== 1) continue;
    try {
      const result = await runAgent(agent, env);
      if (result.saved) processed += 1; else skipped += 1;
    } catch { skipped += 1; /* next run remains scheduled */ }
  }
  return { processed, skipped };
}
function agentsPath(path) {
  return path === '/api/personal-agents' || path.startsWith('/api/personal-agents/') || path === '/et-telecalling/api/agents' || path.startsWith('/et-telecalling/api/agents/');
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url); const path = url.pathname;
    if (path === '/assets/adaptive-assistant.js') return new Response(assistantWidget, { status: 200, headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
    if (path === '/api/assistant' || path === '/et-telecalling/api/assistant') return proxyAssistant(request, url, path);
    if (path === '/internal/run-due' && request.method === 'POST') {
      const result = await runDueAgents(env);
      return json({ ok: true, ...result });
    }
    if (path === '/api/personal-agents/health' || path === '/et-telecalling/api/agents/health') return json({ ok: true, storage: Boolean(env.ET_NEWS), persistence: 'd1', freeAgentLimit: FREE_AGENT_LIMIT, scheduling: 'hourly-cron', delivery: 'in_app_inbox' });
    if (agentsPath(path)) return handleAgents(request, env, url, path);
    return json({ error: 'Not found' }, 404);
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(runDueAgents(env)); },
};

export { buildEnvelope };
