import * as ragEngine from './engine.mjs';
import * as liveRag from './live.mjs';
import { EMBEDDING_MODEL, sourceOK as brandSourceOK } from './ingestor.mjs';

const { retrieveChunks } = ragEngine;
const { fetchLiveContext } = liveRag;

const BRANDS = ['et', 'toi', 'health', 'marathon'];
const DB_BINDINGS = {
  et: 'ET_NEWS',
  toi: 'TOI_NEWS',
  health: 'HEALTH_NEWS',
  marathon: 'MARATHON_NEWS',
};

const STOP = new Set(
  (
    'a an the is are was were be been being have has had do does did will would shall should may might must can could ' +
    'of in to for with on at from by about as into like through after over between out against during without before under ' +
    'around among and but or if because until while what which who whom this that these those i me my we our you your he she it they them ' +
    'how much many tell give show need want get please hey explain understand find know ' +
    'latest ongoing current today recent news article articles story stories say says ' +
    'happening development developments major update updates information details background ' +
    'available option options upcoming work right compare two more'
  ).split(' ')
);

const DISASTER_RE = /\b(earthquakes?|floods?|cyclones?|landslides?|tsunamis?|wildfires?|hurricanes?|typhoons?|natural disasters?)\b/i;

function tokens(s) {
  return [...new Set((String(s || '').toLowerCase().match(/[\p{L}\p{N}+]+/gu) || []).filter((t) => t.length > 1 && !STOP.has(t)))].slice(0, 12);
}

function timestamp(c) {
  const t = Date.parse(c.publishedAt || c.published_at || '');
  return Number.isFinite(t) && t <= Date.now() + 300000 ? t : 0;
}

function cleanNoDash(s) {
  return String(s || '').replace(/[—–]/g, ' - ').replace(/\s{2,}/g, ' ').trim();
}

function displayUrl(raw) {
  try {
    const u = new URL(raw);
    u.hash = '';
    return u.href;
  } catch {
    return String(raw || '');
  }
}

function allowedForBrand(url, brand) {
  if (brand === 'membership') {
    if (url.startsWith('https://anchit-tandon.com/et-telecalling')) return true;
    return BRANDS.some((b) => brandSourceOK(url, b));
  }
  return brandSourceOK(url, brand);
}

function clarify(question, brand) {
  const q = question.trim().toLowerCase().replace(/[?.!]+$/, '');
  if (/^(weather|weather forecast|forecast|temperature|rain forecast)( today| tomorrow| this week)?$/.test(q)) {
    return 'Which city or location would you like the weather forecast for, and for which day?';
  }
  if (/^(war|war situation|war situation these days|ongoing war|tell me about the ongoing war)$/.test(q)) {
    return 'Which conflict do you mean? Please name the country or region so I can find the relevant reporting.';
  }
  if (brand === 'marathon' && /^(price|registration fee|race date|when is the marathon)$/.test(q)) {
    return 'Which city or edition of Times Marathon are you interested in (for example Bengaluru 2026 or Delhi)?';
  }
  return null;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    na += va * va;
    nb += vb * vb;
  }
  const den = Math.sqrt(na) * Math.sqrt(nb);
  return den > 0 ? dot / den : 0;
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-8)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 700).trim(),
    }))
    .filter((m) => m.content.length > 0);
}

function contextualizeQuery(question, history) {
  if (!history.length) return question;
  const qLower = question.toLowerCase();
  const isFollowUp =
    question.split(/\s+/).length <= 8 ||
    /\b(it|that|this|they|them|their|those|these|same|above|price|cost|how much|when|where|schedule|batches|compare|more|details|also|next)\b/.test(qLower);
  if (!isFollowUp) return question;
  const userTurns = history.filter((m) => m.role === 'user').slice(-2);
  const assistantLast = history.filter((m) => m.role === 'assistant').slice(-1);
  const userTopics = userTurns.map((m) => tokens(m.content).slice(0, 6).join(' ')).filter(Boolean);
  const assistantCue = userTopics.length
    ? []
    : assistantLast.map((m) => tokens(m.content).slice(0, 4).join(' ')).filter(Boolean);
  const recentTopics = [...userTopics, ...assistantCue].join(' ');
  return recentTopics ? `${question} ${recentTopics}` : question;
}

async function loadMemory(env, brand, sessionId, clientHistory) {
  let stored = [];
  if (sessionId) {
    const memDb = env?.[DB_BINDINGS[brand] || 'ET_NEWS'];
    if (memDb) {
      try {
        const row = await memDb
          .prepare('SELECT messages_json FROM conversations WHERE session_id=? AND brand=?')
          .bind(sessionId, brand)
          .first();
        if (row?.messages_json) {
          stored = sanitizeHistory(JSON.parse(row.messages_json));
        }
      } catch {
        // ignore D1 read miss
      }
    }
    if (!stored.length && env?.SHORTLISTS) {
      try {
        const kvVal = await env.SHORTLISTS.get(`mem:${brand}:${sessionId}`, 'json');
        if (Array.isArray(kvVal)) stored = sanitizeHistory(kvVal);
      } catch {
        // ignore KV read miss
      }
    }
  }
  const merged = stored.length ? stored : sanitizeHistory(clientHistory);
  return merged.slice(-8);
}

async function saveMemory(env, brand, sessionId, history, question, answer) {
  if (!sessionId) return;
  const next = sanitizeHistory([
    ...history,
    { role: 'user', content: question },
    { role: 'assistant', content: answer },
  ]).slice(-8);
  const payload = JSON.stringify(next);
  const memDb = env?.[DB_BINDINGS[brand] || 'ET_NEWS'];
  if (memDb) {
    try {
      await memDb
        .prepare(
          'INSERT INTO conversations(session_id,brand,messages_json,updated_at) VALUES(?,?,?,?) ON CONFLICT(session_id,brand) DO UPDATE SET messages_json=excluded.messages_json,updated_at=excluded.updated_at'
        )
        .bind(sessionId, brand, payload, new Date().toISOString())
        .run();
    } catch {
      // ignore D1 write error
    }
  }
  if (env?.SHORTLISTS) {
    try {
      await env.SHORTLISTS.put(`mem:${brand}:${sessionId}`, payload, { expirationTtl: 86400 });
    } catch {
      // ignore KV write error
    }
  }
}

async function embedQuery(env, text) {
  if (env?.AI) {
    try {
      const res = await env.AI.run(EMBEDDING_MODEL, { text: [text] });
      const vec = res?.data?.[0];
      if (Array.isArray(vec) && vec.length) return vec;
    } catch {
      // fall through
    }
  }
  return null;
}

async function queryBrandDbHybrid(db, brand, retrievalQuery, queryVec) {
  if (!db) return { candidates: [], ftsMatches: 0, vectorMatches: 0 };
  const candidates = new Map();
  let ftsMatches = 0;
  let vectorMatches = 0;

  // 1. FTS5 BM25 retrieval
  const qTokens = tokens(retrievalQuery);
  if (qTokens.length) {
    const ftsExpr = qTokens.map((t) => '"' + t.replace(/"/g, '') + '"').join(' OR ');
    try {
      const ftsRes = await db
        .prepare(
          "SELECT c.id AS chunk_id, a.url, a.title, a.section, a.published_at, c.text, bm25(chunk_search) AS rank FROM chunk_search JOIN chunks c ON c.id=chunk_search.chunk_id JOIN articles a ON a.id=c.article_id WHERE chunk_search MATCH ? AND a.access='public' AND a.approved_for_answers=1 ORDER BY a.published_at DESC, bm25(chunk_search) LIMIT 40"
        )
        .bind(ftsExpr)
        .all();
      const rows = ftsRes.results || [];
      ftsMatches = rows.length;
      rows.forEach((r, idx) => {
        if (!allowedForBrand(r.url, brand)) return;
        const cleanUrl = displayUrl(r.url);
        candidates.set(r.chunk_id, {
          chunkId: r.chunk_id,
          brand,
          url: cleanUrl,
          title: r.title,
          section: r.section || '',
          publishedAt: r.published_at || '',
          text: r.text,
          ftsScore: 1 / (idx + 1),
          vecScore: 0,
        });
      });
    } catch {
      // ignore FTS syntax edge cases
    }
  }

  // 2. Semantic Vector Cosine retrieval from D1 chunk_vectors
  if (queryVec) {
    try {
      const vecRows = await db
        .prepare(
          "SELECT v.chunk_id, v.vector_json, a.url, a.title, a.section, a.published_at, c.text FROM chunk_vectors v JOIN chunks c ON c.id=v.chunk_id JOIN articles a ON a.id=c.article_id WHERE a.access='public' AND a.approved_for_answers=1 ORDER BY a.published_at DESC LIMIT 220"
        )
        .all();
      const scored = [];
      for (const row of vecRows.results || []) {
        if (!allowedForBrand(row.url, brand)) continue;
        let vec = null;
        try {
          vec = JSON.parse(row.vector_json);
        } catch {
          continue;
        }
        const sim = cosineSimilarity(queryVec, vec);
        if (sim > 0.28) {
          scored.push({ row, sim });
        }
      }
      scored.sort((a, b) => b.sim - a.sim);
      vectorMatches = scored.length;
      for (const { row, sim } of scored.slice(0, 20)) {
        const cleanUrl = displayUrl(row.url);
        const existing = candidates.get(row.chunk_id);
        if (existing) {
          existing.vecScore = sim;
        } else {
          candidates.set(row.chunk_id, {
            chunkId: row.chunk_id,
            brand,
            url: cleanUrl,
            title: row.title,
            section: row.section || '',
            publishedAt: row.published_at || '',
            text: row.text,
            ftsScore: 0,
            vecScore: sim,
          });
        }
      }
    } catch {
      // ignore vector read failure
    }
  }

  return { candidates: [...candidates.values()], ftsMatches, vectorMatches };
}

function isRelevantCandidate(question, candidate, queryTokens) {
  const hay = `${candidate.title || ''} ${candidate.text || ''}`.toLowerCase();
  if (/\bnatural disasters?\b/i.test(question) || /^disasters?[?! ]*$/i.test(question)) {
    return DISASTER_RE.test(hay);
  }
  if ((candidate.vecScore || 0) >= 0.44) return true;
  if (!queryTokens.length) return true;
  const words = new Set(hay.split(/[^\p{L}\p{N}+]+/u).filter(Boolean));
  const matched = queryTokens.filter((t) => words.has(t) || words.has(t + 's') || (t.endsWith('s') && words.has(t.slice(0, -1))));
  if (queryTokens.length <= 2) return matched.length >= 1 || (candidate.vecScore || 0) >= 0.36;
  return matched.length >= 1 && (matched.length / queryTokens.length >= 0.33 || (candidate.vecScore || 0) >= 0.38);
}

const CITY_RE = /\b(delhi|mumbai|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|ahmedabad|chandigarh|lucknow|jaipur|kochi|patna|bhopal|nagpur|surat|indore|noida|gurgaon|gurugram)\b/i;

function inferQueryBrands(question) {
  const q = String(question || '').toLowerCase();
  const matched = [];
  if (/\b(et prime|etprime|economic times|ai edge|economist|stock reports|alpha trades)\b/.test(q)) matched.push('et');
  if (/\b(toi\+?|times of india|epaper)\b/.test(q)) matched.push('toi');
  if (/\b(health\+?|yoga|diet|dietitian|wellness|pranayama|meditation)\b/.test(q)) matched.push('health');
  if (/\b(marathon|race|bib|running|21k|10k|5k|3k)\b/.test(q)) matched.push('marathon');
  return matched;
}

function rankCandidates(question, list, queryTokens, brand = 'all') {
  const now = Date.now();
  const qLower = String(question || '').toLowerCase();
  const asksCity = /\b(city|cities|local|near me)\b/.test(qLower);
  const asksBroadNews = /\b(major news|headlines|top stories|latest news|what is happening)\b/.test(qLower);
  const targetSubBrands = brand === 'membership' ? inferQueryBrands(question) : [];

  return list
    .filter((c) => isRelevantCandidate(question, c, queryTokens))
    .map((c) => {
      const hay = `${c.title || ''} ${c.text || ''}`.toLowerCase();
      const words = new Set(hay.split(/[^\p{L}\p{N}+]+/u).filter(Boolean));
      const lexOverlap = queryTokens.length
        ? queryTokens.filter((t) => words.has(t) || words.has(t + 's')).length / queryTokens.length
        : 0.4;
      const ts = timestamp(c);
      const ageDays = ts ? Math.max(0, (now - ts) / 86400000) : 30;
      const recency = ts ? Math.max(0, 1 - ageDays / 30) : 0.1;
      const isLiveRss = c.section === 'live-rss' || c.sourceType === 'live-article';
      const isCatalogue = c.section === 'platform-catalogue' || c.sourceType === 'platform-db';
      const cityBoost = asksCity && CITY_RE.test(hay) ? 0.35 : 0;
      const newsBoost = asksBroadNews && isLiveRss ? 0.28 : 0;
      const catalogueBoost = isCatalogue && (brand === 'health' || brand === 'marathon' || brand === 'membership') ? 0.24 : 0;
      const membershipFocusBoost =
        targetSubBrands.length > 0 ? (targetSubBrands.includes(c.brand) ? 0.35 : -0.25) : 0;

      const hybridScore =
        (c.vecScore || 0) * 0.46 +
        (c.ftsScore || 0) * 0.24 +
        lexOverlap * 0.22 +
        recency * 0.12 +
        (isLiveRss ? 0.08 : 0) +
        cityBoost +
        newsBoost +
        catalogueBoost +
        membershipFocusBoost;
      return { ...c, hybridScore };
    })
    .sort((a, b) => b.hybridScore - a.hybridScore || timestamp(b) - timestamp(a));
}

function cleanSnippet(raw, title = '') {
  let s = cleanNoDash(
    String(raw || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\bPublished:\s*[^.]+(?:\.|$)/gi, '')
      .replace(/\bTopic:\s*[^.]+\./gi, '')
      .replace(/\bKeywords:\s*[^.]+\.?/gi, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
  );
  const cleanTitle = cleanNoDash(title).trim();
  if (cleanTitle && s.toLowerCase().startsWith(cleanTitle.toLowerCase())) {
    s = s.slice(cleanTitle.length).replace(/^[\s.:-]+/, '').trim();
  }
  return s || cleanTitle;
}

function formatShortDate(raw) {
  const t = Date.parse(raw || '');
  if (!Number.isFinite(t)) return '';
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function buildFallbackFollowUps(brand, question, sources) {
  const q = String(question || '').toLowerCase();
  const topTitle = (sources[0]?.title || '').replace(/[^\p{L}\p{N}\s+-]/gu, '').trim().slice(0, 48);
  if (brand === 'et') {
    return [
      topTitle ? `Explain the impact of: ${topTitle}` : 'What are the key market takeaways today?',
      'Which stocks or sectors are affected most?',
      'How do ET Prime tools like Stock Reports Plus help track this?',
    ];
  }
  if (brand === 'toi') {
    return [
      topTitle ? `Give me the background on: ${topTitle}` : 'Summarise the top India developments today',
      'What are the key city or state updates?',
      'What happens next in this story?',
    ];
  }
  if (brand === 'health') {
    return q.includes('diet')
      ? ['Compare current nutrition programmes with Daily Online Yoga', 'What is included in the current dietitian support?', 'Which wellness programme fits my goal?']
      : ['What programmes are available on Times Health+?', 'How do I check the current class timetable?', 'Who teaches the current programmes?'];
  }
  if (brand === 'marathon') {
    return [
      'Which event editions are currently open for registration?',
      'Compare the distances available in my selected city',
      'What are the current bib collection and race-day instructions?',
    ];
  }
  return [
    'Which membership avoids duplicate TOI+ or Yoga payments?',
    'Compare ET Prime annual tiers vs TOI+ offers',
    'What is included with Times Health+ and Marathon?',
  ];
}

function buildInfoTiles(brand, sources) {
  return sources.slice(0, 4).map((s) => {
    const clean = cleanSnippet(s.evidence, s.title);
    return {
      tag:
        s.section === 'live-rss'
          ? 'Latest reporting'
          : s.section === 'official-page' || s.section === 'live-page'
          ? 'Official page'
          : `${brand.toUpperCase()} guide`,
      title: cleanNoDash(s.title),
      summary: clean.slice(0, 170) + (clean.length > 170 ? '...' : ''),
      date: formatShortDate(s.published_at),
      url: s.url,
    };
  });
}

function normalizeResponsePreferences(value) {
  const input = value && typeof value === 'object' ? value : {};
  const intents = new Set(['latest_briefing','concept_explanation','comparison','cause_analysis','impact_analysis','action_plan','direct_answer','historical_research','timeline','numerical_analysis','decision_support','programme_discovery','event_discovery','membership_guidance','task_completion']);
  const depths = new Set(['quick','standard','detailed','deep']);
  const languages = new Set(['English','Hindi','Hinglish']);
  const intent = intents.has(input.intent) ? input.intent : 'direct_answer';
  const depth = depths.has(input.depth) ? input.depth : 'standard';
  const language = languages.has(input.language) ? input.language : 'English';
  const coverage = cleanSnippet(String(input.coverage || 'India and Global'), 'India and Global').slice(0, 80);
  return { intent, depth, language, coverage };
}

function citationsAreGrounded(answer, sources) {
  const refs = [...String(answer || '').matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  return refs.length > 0 && refs.every((n) => Number.isInteger(n) && n >= 1 && n <= sources.length);
}

function classifyEvidenceFreshness(sourceType, publishedAt, now = Date.now()) {
  const published = Date.parse(publishedAt || '');
  if (!Number.isFinite(published) || published > now + 300000) return 'undated_reference';
  const ageHours = Math.max(0, (now - published) / 3600000);
  const live = /live-rss|live-article|live-page|vectorize/i.test(String(sourceType || ''));
  if (live && ageHours <= 24) return 'live_recent';
  if (live && ageHours <= 720) return 'live_older';
  if (ageHours <= 168) return 'recent_reference';
  return 'dated_reference';
}

function validatedEventDates(items, sources) {
  if (!Array.isArray(items)) return [];
  const allowedKinds = new Set(['event', 'effective', 'deadline', 'registration', 'race_day']);
  return items.map((item) => {
    if (!item || typeof item !== 'object') return null;
    const date = cleanNoDash(item.date || '').slice(0, 80);
    const context = cleanNoDash(item.context || '').slice(0, 180);
    const sourceIndex = Number(item.source);
    const source = Number.isInteger(sourceIndex) && sourceIndex >= 1 ? sources[sourceIndex - 1] : null;
    const evidence = String(source?.evidence || source?.title || '').toLowerCase();
    if (!source || !date || !context || !evidence.includes(date.toLowerCase())) return null;
    const kind = allowedKinds.has(item.kind) ? item.kind : 'event';
    return { date, kind, context, sourceIndex };
  }).filter(Boolean).slice(0, 6);
}

function validateVisualComponents(items, sources) {
  if (!Array.isArray(items) || !Array.isArray(sources)) return [];
  const output = [];
  for (const item of items.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'checklist' && Array.isArray(item.items)) {
      const steps = item.items.filter((x) => typeof x === 'string' && x.trim()).slice(0, 10);
      if (steps.length && steps.every((step) => citationsAreGrounded(step, sources))) {
        output.push({ type: 'checklist', title: cleanNoDash(item.title || 'Action checklist').slice(0, 100), items: steps.map(cleanNoDash) });
      }
    } else if (item.type === 'timeline' && Array.isArray(item.items)) {
      const dates = validatedEventDates(item.items.map((x) => ({
        date: x?.date, kind: x?.kind, context: x?.summary || x?.title || '', source: x?.source,
      })), sources);
      if (dates.length) {
        output.push({ type: 'timeline', title: cleanNoDash(item.title || 'Verified timeline').slice(0, 100), items: dates.map((x, index) => ({
          date: x.date, title: cleanNoDash(item.items[index]?.title || x.context).slice(0, 180),
          summary: cleanNoDash(item.items[index]?.summary || x.context).slice(0, 280), sourceIndex: x.sourceIndex,
        })) });
      }
    } else if (item.type === 'comparison_table' && Array.isArray(item.columns) && Array.isArray(item.rows)) {
      const columns = item.columns.filter((x) => typeof x === 'string' && x.trim()).slice(0, 5).map((x) => cleanNoDash(x).slice(0, 80));
      const rows = item.rows.filter((row) => Array.isArray(row) && row.length === columns.length)
        .slice(0, 8).map((row) => row.map((cell) => cleanNoDash(cell).slice(0, 220)));
      if (columns.length >= 2 && rows.length && rows.every((row) => citationsAreGrounded(row.join(' '), sources))) {
        output.push({ type: 'comparison_table', title: cleanNoDash(item.title || 'Evidence-based comparison').slice(0, 100), columns, rows });
      }
    } else if (item.type === 'bar_chart' && Array.isArray(item.items)) {
      const rows = item.items.slice(0, 8).filter((row) => {
        const index = Number(row?.source);
        const value = Number(row?.value);
        if (!Number.isInteger(index) || index < 1 || index > sources.length || !Number.isFinite(value)) return false;
        const evidence = String(sources[index - 1]?.evidence || '').replace(/,/g, '');
        return String(value).replace(/,/g, '') && evidence.includes(String(value).replace(/,/g, ''));
      }).map((row) => ({
        label: cleanNoDash(row.label || '').slice(0, 80),
        value: Number(row.value),
        unit: cleanNoDash(row.unit || '').slice(0, 20),
      })).filter((row) => row.label);
      if (rows.length >= 2) output.push({ type: 'bar_chart', title: cleanNoDash(item.title || 'Reported figures').slice(0, 100), items: rows });
    }
    } else if (item.type === 'line_chart' && Array.isArray(item.items)) {
      const rows = item.items.slice(0, 12).filter((row) => {
        const index = Number(row?.source);
        const value = Number(row?.value);
        if (!Number.isInteger(index) || index < 1 || index > sources.length || !Number.isFinite(value)) return false;
        const evidence = String(sources[index - 1]?.evidence || '').replace(/,/g, '');
        return evidence.includes(String(value).replace(/,/g, ''));
      }).map((row) => ({
        label: cleanNoDash(row.label || '').slice(0, 80),
        value: Number(row.value),
        unit: cleanNoDash(row.unit || '').slice(0, 20),
      })).filter((row) => row.label);
      if (rows.length >= 2) output.push({ type: 'line_chart', title: cleanNoDash(item.title || 'Reported trend').slice(0, 100), items: rows });
    }
    if (output.length === 3) break;
  }
  return output;
}

async function generateGroundedLlm(env, brand, question, sources, history, preferences = {}) {
  const evidenceBlock = sources
    .map(
      (s, i) =>
        `[${i + 1}] ${s.title}${s.published_at ? ` (${s.published_at.slice(0, 10)})` : ''}\nURL: ${s.url}\nExtract: ${cleanSnippet(s.evidence, s.title)}`
    )
    .join('\n\n');

  const brandRole = {
    et: 'Ask ET, an authoritative editorial business and markets companion for The Economic Times and ET Prime',
    toi: 'Ask TOI, an incisive news companion for The Times of India and TOI+',
    health: 'Ask Times Health+, a clear wellness programme guide for daily online yoga and personalised diet plans',
    marathon: 'Ask Times Marathon, an official guide to current Times Internet Marathon event editions, race preparation and registration',
    membership: 'Times Membership Concierge, an impartial subscription advisor for ET Prime, TOI+, Times Health+ and Times Marathon',
  }[brand] || 'Times Assistant';

  const intentGuidance = {
    latest_briefing: 'Lead with the newest relevant verified development. Separate what happened, what changed, why it matters, and what to watch next. Never present an old item as breaking news.',
    concept_explanation: 'Explain the concept in plain language first, then give a concrete example and the important nuance. Avoid unexplained jargon.',
    comparison: 'Compare the named options on the same relevant dimensions. State where evidence is missing. Do not declare a winner unless the evidence supports a clear conclusion.',
    cause_analysis: 'Separate confirmed causes, reported explanations and plausible contributing factors. Do not claim causation from correlation.',
    impact_analysis: 'Explain who or what is affected, the direction and scale of the impact when evidence supports it, and what remains uncertain.',
    action_plan: 'Give practical, ordered next steps. Include relevant eligibility, timing and safety constraints. Do not invent capabilities or availability.',
    historical_research: 'Respect the requested historical period. Build a concise chronology and distinguish event dates from publication dates.',
    timeline: 'Present a dated sequence only when the evidence explicitly supports the dates. Never treat publication dates as event dates.',
    numerical_analysis: 'Explain the metric, period, units and comparison basis. Show calculations only when inputs are present and distinguish reported numbers from derived values.',
    decision_support: 'Identify the decision criteria, trade-offs, eligibility and uncertainties. Recommend the option that best matches the stated need, including no purchase where appropriate.',
    programme_discovery: 'Explain the actual programme formats, instructors, schedules and access terms. Do not make medical claims or imply clinical treatment.',
    event_discovery: 'Verify the city, event edition, registration window, distance, eligibility, fees and race-day rules. If any are missing, say so explicitly.',
    membership_guidance: 'Compare the live billed amount, billing period, included benefits, renewal terms and existing entitlements. Avoid duplicate purchases and sales pressure.',
    task_completion: 'Explain the next authorised action and whether it is informational or requires confirmation. Never claim an external task is completed unless the service confirms it.',
    direct_answer: 'Answer the exact question immediately. Add only the context needed to make the answer useful.'
  }[preferences.intent] || 'Answer the exact question immediately.';
  const brandGuidance = {
    et: 'For business and markets, distinguish verified company disclosures, reported analysis, analyst opinion and inference. Do not give personalised buy/sell instructions. Explain financial metrics with period and units.',
    toi: 'For news, lead with verified facts, separate reported claims from confirmed developments, explain context and impact, and state what remains unknown.',
    health: 'For wellness, provide general educational and programme guidance only. Do not diagnose, prescribe, claim treatment outcomes or replace qualified clinical care. Encourage professional care for symptoms or medical concerns.',
    marathon: 'For running events, never assume an edition, date, fee, cut-off or eligibility. For training guidance, progress conservatively and include rest, injury caution and the need to adapt to individual fitness.',
    membership: 'Act as an impartial membership concierge. Verify live prices, billing duration, renewal terms, benefits and existing entitlements. Recommend no additional purchase when existing access already covers the need.'
  }[brand] || 'Be accurate, direct and explicit about uncertainty.';
  const depthGuidance = {
    quick: 'Keep the answer to 1-2 sentences and no more than 2 key points.',
    standard: 'Use 2-4 clear sentences and 3 specific key points.',
    detailed: 'Give a fuller explanation with up to 4 key points and include a deeper explanation when evidence supports it.',
    deep: 'Provide a structured, comprehensive explanation within the retrieved evidence. Include important context, implications and limitations.'
  }[preferences.depth] || 'Use 2-4 clear sentences and 3 specific key points.';
  const system =
    `You are ${brandRole}. Answer strictly from the RETRIEVED EVIDENCE and prior conversation turns. ` +
    `The user's preferred language is ${preferences.language}; answer in that language. Geographic coverage: ${preferences.coverage}. ` +
    `${intentGuidance} ${brandGuidance} ${depthGuidance} ` +
    `Write crisp, natural, editorial-grade prose with concrete details: include exact prices, batch timings, dates, cut-offs, or metrics whenever present in the evidence. ` +
    `Never write generic filler. If evidence is insufficient, say exactly what is missing rather than guessing. ` +
    `If the user asks a broad comparison without naming entities, compare only what the evidence supports and invite them to name specific ones next. ` +
    `Return ONLY valid JSON with this exact shape: ` +
    `{"explanation":"Direct answer with inline citations [1], [2] and no raw URLs","keyPoints":["specific factual takeaways or ordered steps"],"detailedExplanation":"additional explanation when useful, otherwise empty string","implications":"evidence-supported implications when relevant, otherwise empty string","background":"brief context when useful, otherwise empty string","spokenAnswer":"a concise natural spoken version of the direct answer","followUps":["specific follow-up questions ending with ?"],"eventDates":[{"date":"exact date wording copied from the cited evidence","kind":"event|effective|deadline|registration|race_day","context":"what the date refers to","source":1}],"visualComponents":[{"type":"comparison_table","title":"...","columns":["...","..."],"rows":[["... [1]","... [2]"]]},{"type":"timeline","title":"...","items":[{"date":"exact date in evidence","kind":"event","title":"...","summary":"...","source":1}]},{"type":"checklist","title":"...","items":["evidence-grounded step [1]"]},{"type":"bar_chart","title":"...","items":[{"label":"...","value":12.5,"unit":"%","source":1}]},{"type":"line_chart","title":"...","items":[{"label":"period","value":12.5,"unit":"%","source":1}]}]}. ` +
    `Every factual paragraph must cite one or more supplied evidence items using only [1] through [${sources.length}]. Never cite an item that is not in the evidence block. Never invent prices, dates, facts or URLs. Never use em-dash or en-dash characters.`;

  const messages = [
    { role: 'system', content: system },
    ...history.slice(-4),
    { role: 'user', content: `RETRIEVED EVIDENCE:\n${evidenceBlock}\n\nQUESTION: ${question}` },
  ];

  const tryParseStructured = (rawInput) => {
    if (rawInput && typeof rawInput === 'object') {
      if (typeof rawInput.explanation === 'string' && rawInput.explanation.trim().length > 10 && citationsAreGrounded(rawInput.explanation, sources)) {
        return {
          answer: cleanNoDash(rawInput.explanation),
          keyPoints: Array.isArray(rawInput.keyPoints)
            ? rawInput.keyPoints.map((x) => cleanNoDash(x)).filter(Boolean).slice(0, 4)
            : [],
          followUps: Array.isArray(rawInput.followUps)
            ? rawInput.followUps.map((x) => cleanNoDash(x)).filter(Boolean).slice(0, 3)
            : [],
          detailedExplanation: cleanNoDash(rawInput.detailedExplanation || ''),
          implications: cleanNoDash(rawInput.implications || ''),
          background: cleanNoDash(rawInput.background || ''),
          spokenAnswer: cleanNoDash(rawInput.spokenAnswer || rawInput.explanation).slice(0, 420),
          eventDates: validatedEventDates(rawInput.eventDates, sources),
          visualComponents: validateVisualComponents(rawInput.visualComponents, sources),
        };
      }
      rawInput = JSON.stringify(rawInput);
    }
    const cleaned = String(rawInput || '').trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const obj = JSON.parse(jsonMatch[0]);
        if (obj && typeof obj.explanation === 'string' && obj.explanation.trim().length > 10 && citationsAreGrounded(obj.explanation, sources)) {
          return {
            answer: cleanNoDash(obj.explanation),
            keyPoints: Array.isArray(obj.keyPoints)
              ? obj.keyPoints.map((x) => cleanNoDash(x)).filter(Boolean).slice(0, 4)
              : [],
            followUps: Array.isArray(obj.followUps)
              ? obj.followUps.map((x) => cleanNoDash(x)).filter(Boolean).slice(0, 3)
              : [],
            detailedExplanation: cleanNoDash(obj.detailedExplanation || ''),
            implications: cleanNoDash(obj.implications || ''),
            background: cleanNoDash(obj.background || ''),
            spokenAnswer: cleanNoDash(obj.spokenAnswer || obj.explanation).slice(0, 420),
            eventDates: validatedEventDates(obj.eventDates, sources),
            visualComponents: validateVisualComponents(obj.visualComponents, sources),
          };
        }
      } catch {
        // fall back to plain text
      }
    }
    const plain = cleanNoDash(cleaned);
    if (plain && plain.length > 15 && plain !== '[object Object]' && citationsAreGrounded(plain, sources)) {
      return { answer: plain, keyPoints: [], detailedExplanation: '', implications: '', background: '', spokenAnswer: plain.slice(0, 420), followUps: [], eventDates: [] };
    }
    return null;
  };

  // 1. Cloudflare Workers AI (primary edge LLM)
  if (env?.AI) {
    for (const model of ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast']) {
      try {
        const res = await env.AI.run(model, { messages, max_tokens: 520, temperature: 0.25 });
        const raw = res?.response ?? res?.choices?.[0]?.message?.content ?? res?.result?.response ?? '';
        const parsed = tryParseStructured(raw);
        if (parsed) {
          return {
            ...parsed,
            followUps: parsed.followUps.length ? parsed.followUps : buildFallbackFollowUps(brand, question, sources),
            engine: `workers-ai:${model.split('/').pop()}`,
            grounded: true,
          };
        }
      } catch (err) {
        console.error('Workers AI error:', model, err?.message || err);
      }
    }
  }

  // 2. Gemini free tier if secret is attached
  const geminiKey = env?.GEMINI_API_KEY || '';
  if (geminiKey) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: `RETRIEVED EVIDENCE:\n${evidenceBlock}\n\nQUESTION: ${question}` }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 520, responseMimeType: 'application/json' },
          }),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (r.ok) {
        const d = await r.json();
        const raw = (d?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        const parsed = tryParseStructured(raw);
        if (parsed) {
          return {
            ...parsed,
            followUps: parsed.followUps.length ? parsed.followUps : buildFallbackFollowUps(brand, question, sources),
            engine: 'gemini:gemini-2.5-flash',
            grounded: true,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  // 3. Deterministic explanatory extractive fallback
  const lead = sources
    .slice(0, 2)
    .map((s, i) => `${cleanNoDash(s.title)} [${i + 1}]: ${cleanSnippet(s.evidence).slice(0, 180)}`)
    .join(' ');
  return {
    answer: lead || 'Here are the closest verified details from official Times sources.',
    keyPoints: sources.slice(0, 3).map((s, i) => `[${i + 1}] ${cleanNoDash(s.title)}`),
    followUps: buildFallbackFollowUps(brand, question, sources),
    engine: 'hybrid-extractive',
    grounded: false,
  };
}

export async function newsQuery(req, env, json) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (req.headers.get('Origin') !== new URL(req.url).origin) return json({ error: 'Invalid origin' }, 403);
  if (!(req.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'Expected JSON' }, 415);

  try {
    const raw = await req.text();
    if (raw.length > 8192) return json({ error: 'Request too large' }, 413);
    const v = JSON.parse(raw);
    const validBrands = new Set([...BRANDS, 'membership']);
    if (!v || !validBrands.has(v.brand) || typeof v.question !== 'string' || !v.question.trim() || v.question.length > 500) {
      return json({ error: 'Invalid question or publication' }, 400);
    }

    const brand = v.brand;
    const question = v.question.trim();
    const sessionId = typeof v.sessionId === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(v.sessionId) ? v.sessionId : '';

    const followup = clarify(question, brand);
    if (followup) {
      return json({ status: 'clarify', answer: followup, sources: [], sessionId });
    }

    const history = await loadMemory(env, brand, sessionId, v.history);
    const retrievalQuery = contextualizeQuery(question, history);
    const queryTokens = tokens(retrievalQuery);
    const queryVec = await embedQuery(env, retrievalQuery);

    let allCandidates = [];
    let ftsMatches = 0;
    let vectorMatches = 0;

    // 1. Query Vectorize index if bound
    if (env?.VECTORIZE && queryVec) {
      try {
        const vecQueryOpts = { topK: 12, returnMetadata: 'all' };
        if (brand !== 'membership') vecQueryOpts.filter = { brand };
        const vRes = await env.VECTORIZE.query(queryVec, vecQueryOpts);
        for (const m of vRes?.matches || []) {
          const md = m.metadata || {};
          if (!md.url || !allowedForBrand(md.url, brand)) continue;
          allCandidates.push({
            chunkId: md.chunk_id || m.id,
            brand: md.brand || brand,
            url: displayUrl(md.url),
            title: md.title || md.url,
            section: 'vectorize',
            publishedAt: md.published_at || '',
            text: '',
            ftsScore: 0,
            vecScore: m.score || 0,
          });
        }
      } catch {
        // ignore Vectorize runtime hiccup
      }
    }

    // 2. Query isolated brand D1 database(s) (FTS5 BM25 + D1 chunk_vectors)
    const targetBrands = brand === 'membership' ? BRANDS : [brand];
    const dbResults = await Promise.all(
      targetBrands.map((b) => queryBrandDbHybrid(env?.[DB_BINDINGS[b]], b, retrievalQuery, queryVec))
    );
    for (const r of dbResults) {
      ftsMatches += r.ftsMatches;
      vectorMatches += r.vectorMatches;
      allCandidates.push(...r.candidates);
    }

    // Merge text onto any Vectorize-only matches if already retrieved from D1
    const byId = new Map();
    for (const c of allCandidates) {
      const prev = byId.get(c.chunkId);
      if (!prev) {
        byId.set(c.chunkId, c);
      } else {
        byId.set(c.chunkId, {
          ...prev,
          text: prev.text || c.text,
          ftsScore: Math.max(prev.ftsScore || 0, c.ftsScore || 0),
          vecScore: Math.max(prev.vecScore || 0, c.vecScore || 0),
        });
      }
    }

    let ranked = rankCandidates(
      question,
      [...byId.values()].filter((c) => c.text && c.text.length > 10),
      queryTokens,
      brand
    );

    // 3. Merge live RSS / official public page + structured corpus when needed or for fresh news
    const wantsFresh = /\b(latest|today|live|recent|news|markets|sensex|nifty|city|upcoming|events)\b/i.test(question);
    if (ranked.length < 3 || wantsFresh || brand === 'membership') {
      let live = { chunks: [] };
      try {
        live = await fetchLiveContext(retrievalQuery, brand === 'membership' ? 'all' : brand);
      } catch {
        live = { chunks: [] };
      }
      const fallbackRetrieved = retrieveChunks(retrievalQuery, {
        domain: brand === 'membership' ? 'all' : brand,
        topK: 10,
        extraChunks: live.chunks,
      });
      const extraCandidates = fallbackRetrieved.chunks
        .filter((c) => allowedForBrand(c.url, brand))
        .map((c) => ({
          chunkId: c.id,
          brand: c.domain,
          url: displayUrl(c.url),
          title: c.title,
          section: c.sourceType,
          sourceType: c.sourceType,
          publishedAt: c.publishedAt || '',
          text: c.content,
          ftsScore: Math.min(1, (c.score || 0) / 8),
          vecScore: 0,
        }));
      const extraRanked = rankCandidates(question, extraCandidates, queryTokens, brand);
      ranked = [...ranked, ...extraRanked].sort((a, b) => b.hybridScore - a.hybridScore || timestamp(b) - timestamp(a));
    }

    // Deduplicate by canonical URL AND normalized title so overlapping pages never repeat identical tiles
    const seenUrls = new Set();
    const seenTitles = new Set();
    const sources = [];
    for (const item of ranked) {
      const u = displayUrl(item.url);
      const normTitle = cleanNoDash(item.title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (seenUrls.has(u) || (normTitle && seenTitles.has(normTitle))) continue;
      seenUrls.add(u);
      if (normTitle) seenTitles.add(normTitle);
      const sourceType = item.section || item.sourceType || 'unknown';
      const publishedAt = item.publishedAt || '';
      const publishedTs = timestamp({ publishedAt });
      sources.push({
        title: cleanNoDash(item.title),
        url: u,
        section: sourceType,
        sourceType,
        published_at: publishedAt,
        freshnessStatus: classifyEvidenceFreshness(sourceType, publishedAt),
        ageHours: publishedTs ? Math.round((Date.now() - publishedTs) / 3600000) : null,
        evidence: cleanSnippet(item.text, item.title).slice(0, 420),
      });
      if (sources.length === 4) break;
    }

    if (!sources.length) {
      return json({
        status: 'insufficient_evidence',
        engine: 'hybrid-rag',
        retrievalMode: 'hybrid-fts-vector',
        vectorMatches,
        ftsMatches,
        sessionId,
        answer: 'I could not find enough verified reporting or plan documentation to answer this reliably. Could you specify the topic, city, or product?',
        keyPoints: [],
        infoTiles: [],
        followUps: buildFallbackFollowUps(brand, question, []),
        sources: [],
      });
    }

    const responsePreferences = normalizeResponsePreferences(v.responsePreferences);
    const generated = await generateGroundedLlm(env, brand, question, sources, history, responsePreferences);
    await saveMemory(env, brand, sessionId, history, question, generated.answer);

    const freshnessCounts = sources.reduce((acc, source) => {
      acc[source.freshnessStatus] = (acc[source.freshnessStatus] || 0) + 1;
      return acc;
    }, {});
    const freshnessOrder = ['live_recent', 'recent_reference', 'live_older', 'dated_reference', 'undated_reference'];
    const freshnessStatus = freshnessOrder.find((key) => freshnessCounts[key]) || 'undated_reference';
    return json({
      status: generated.grounded ? 'grounded' : 'extractive',
      generatedAt: new Date().toISOString(),
      freshnessStatus,
      freshnessCounts,
      engine: generated.engine,
      retrievalMode: 'hybrid-fts-vector',
      vectorMatches,
      ftsMatches,
      memoryTurns: history.length,
      sessionId,
      answer: generated.answer,
      keyPoints: generated.keyPoints || [],
      detailedExplanation: generated.detailedExplanation || null,
      implications: generated.implications || null,
      background: generated.background || null,
      spokenAnswer: generated.spokenAnswer || generated.answer,
      eventDates: Array.isArray(generated.eventDates) ? generated.eventDates : [],
      visualComponents: Array.isArray(generated.visualComponents) ? generated.visualComponents : [],
      responsePreferences,
      infoTiles: buildInfoTiles(brand, sources),
      followUps: generated.followUps || buildFallbackFollowUps(brand, question, sources),
      sources,
    });
  } catch {
    return json(
      {
        status: 'unavailable',
        answer: 'The retrieval service is temporarily unavailable. Please try again.',
        sources: [],
      },
      503
    );
  }
}

export { citationsAreGrounded, classifyEvidenceFreshness, validatedEventDates, validateVisualComponents, normalizeResponsePreferences };
