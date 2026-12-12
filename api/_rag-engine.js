// Hybrid BM25 + Synonym/Domain-Boosted RAG Retriever & Grounded Fallback Engine.
// Combines static platform/topic DB (_times-rag-corpus.js) with live RSS/article & interlinked URL chunks (_live-rag.js).

const { CHUNKS, CORPUS_META } = require('./_times-rag-corpus.js');

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'can', 'could', 'of', 'in', 'to', 'for', 'with',
  'on', 'at', 'from', 'by', 'about', 'as', 'into', 'like', 'through', 'after',
  'over', 'between', 'out', 'against', 'during', 'without', 'before', 'under',
  'around', 'among', 'and', 'but', 'or', 'if', 'because', 'until', 'while',
  'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'i', 'me',
  'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'they', 'them', 'how',
  'much', 'many', 'tell', 'give', 'show', 'need', 'want', 'get', 'please',
]);

const SYNONYMS = {
  et: ['economic', 'times', 'etprime', 'prime', 'b2b'],
  etprime: ['et', 'prime', 'economic'],
  toi: ['times', 'india', 'toip', 'plus', 'etimes'],
  too: ['toi', 'plus', 'times', 'india'],
  toip: ['toi', 'plus'],
  health: ['timeshealth', 'wellness', 'yoga', 'diet', 'nutrition'],
  yoga: ['timeshealth', 'health', 'asana', 'pranayama', 'meditation'],
  diet: ['nutrition', 'dietitian', 'weight', 'pcos', 'diabetes', 'thyroid'],
  marathon: ['run', 'running', 'race', 'half', '21k', '10k', '5k', '3k', '2k', 'bib'],
  run: ['marathon', 'race', 'running', 'half'],
  price: ['pricing', 'cost', 'fee', 'billed', 'rs', 'plan', 'plans', 'offer', 'discount'],
  cost: ['price', 'pricing', 'fee', 'billed', 'rs'],
  refund: ['cancel', 'cancellation', 'non-refundable'],
  bundle: ['complimentary', 'cross-sell', 'included', 'free'],
  article: ['articles', 'news', 'story', 'stories', 'latest', 'headlines'],
  articles: ['article', 'news', 'story', 'stories', 'latest', 'headlines'],
  b2b: ['etauto', 'etcio', 'etbrandequity', 'etretail', 'etbfsi', 'ethealthworld'],
};

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && t.length > 1 && !STOPWORDS.has(t));
}

function expandTokens(tokens) {
  const out = new Set(tokens);
  for (const t of tokens) {
    const syns = SYNONYMS[t];
    if (syns) syns.forEach((s) => out.add(s));
  }
  return [...out];
}

function buildIndex(chunks) {
  const docs = chunks.map((c) => {
    const base = tokenize([c.title, c.domain, (c.keywords || []).join(' '), c.content].join(' '));
    const freq = new Map();
    for (const t of base) freq.set(t, (freq.get(t) || 0) + 1);
    return { chunk: c, tokens: base, freq, len: base.length || 1 };
  });

  const avgLen = docs.reduce((s, d) => s + d.len, 0) / (docs.length || 1);
  const dfMap = new Map();
  for (const d of docs) {
    for (const t of new Set(d.tokens)) dfMap.set(t, (dfMap.get(t) || 0) + 1);
  }
  return { docs, avgLen, dfMap };
}

const STATIC_INDEX = buildIndex(CHUNKS);

function inferDomain(query, explicitDomain) {
  if (explicitDomain && explicitDomain !== 'all') return explicitDomain;
  const q = String(query || '').toLowerCase();
  if (/\b(marathon|half marathon|21k|21\.1k|10k|5k|3k|2k|bib|kanteerava|dhyan chand|bengaluru|hyderabad|delhi|pacer|cut-off)\b/.test(q)) {
    return 'marathon';
  }
  if (/\b(yoga|diet|dietitian|pcos|thyroid|pranayama|asana|timeshealth|times health|wellness|bmi)\b/.test(q)) {
    return 'health';
  }
  if (/\b(toi\+|toi plus|times of india|toi epaper|etimes|cricket|ipl|bollywood|city news)\b/.test(q)) {
    return 'toi';
  }
  if (/\b(et prime|etprime|economic times|stock reports|alpha trades|bigbull|et wealth|b2b|sensex|nifty|rbi|mutual fund|hbr|docubay)\b/.test(q)) {
    return 'et';
  }
  return 'all';
}

function retrieveChunks(query, opts = {}) {
  const rawTokens = tokenize(query);
  const expanded = expandTokens(rawTokens);
  const qLower = String(query || '').toLowerCase();
  const explicitDomain = opts.domain || 'all';
  const inferred = inferDomain(query, explicitDomain);
  const topK = Math.max(1, Math.min(10, Number(opts.topK) || 5));

  const extraChunks = Array.isArray(opts.extraChunks) ? opts.extraChunks : [];
  const strict = opts.strictDomain === true && explicitDomain !== 'all';
  const allowed = (c) => {
    if (!strict) return true;
    if (c.domain !== explicitDomain) return false;
    try {
      const u = new URL(c.url);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
      if (explicitDomain === 'et') return u.hostname === 'economictimes.indiatimes.com' || u.hostname === 'm.economictimes.com' || (u.hostname === 'buy.indiatimes.com' && /^\/ET(?:\/|$)/i.test(u.pathname));
      if (explicitDomain === 'toi') return u.hostname === 'timesofindia.indiatimes.com' || (u.hostname === 'buy.indiatimes.com' && /^\/TOI(?:\/|$)/i.test(u.pathname));
      return true;
    } catch { return false; }
  };
  const generic = new Set(['et','toi','economic','times','india','news','article','articles','story','stories','latest','today','recent','current','update','updates','headline','headlines','live','top','breaking','report','reporting','new','happening','explain','summarize','summarise','say','says','why','mean','meaning','detail','details','information','topic','topics','according']);
  const terms = rawTokens.filter(t => !generic.has(t));
  const freshRequest = /\b(latest|today|recent|current|breaking|this week)\b/i.test(qLower);
  const genericNews = strict && terms.length === 0 && /\b(news|headlines?|latest|today|breaking|updates?)\b/i.test(qLower);
  const norm = t => t.length > 4 ? t.replace(/(?:ies|es|s)$/, m => m === 'ies' ? 'y' : '') : t;
  const sourceUrl = typeof opts.sourceUrl === 'string' ? opts.sourceUrl : '';
  const now = Date.now();
  const eligible = [...CHUNKS, ...extraChunks].filter(allowed);
  const index = strict ? buildIndex(eligible) : extraChunks.length ? buildIndex([...CHUNKS, ...extraChunks]) : STATIC_INDEX;

  const k1 = 1.5;
  const b = 0.75;
  const nDocs = index.docs.length;
  const idf = (term) => {
    const df = index.dfMap.get(term) || 0;
    return Math.log(1 + (nDocs - df + 0.5) / (df + 0.5));
  };

  const wantsLive = /\b(latest|today|live|recent|news|article|articles|headlines|trending|update)\b/.test(qLower) || /https?:\/\//.test(qLower);

  const scored = index.docs.map((doc) => {
    const c = doc.chunk;
    let score = 0;
    const date = Date.parse(c.publishedAt || '');
    const isRecent = Number.isFinite(date) && date <= now + 3600000 && now-date <= 7*86400000;
    const exactSource = sourceUrl && c.url === sourceUrl;
    if (strict) {
      if (freshRequest && (!isRecent || c.sourceType !== 'live-article')) return null;
      const words = new Set(tokenize(c.title + ' ' + c.content).map(norm));
      const matched = terms.filter(t => words.has(norm(t))).length;
      if (!exactSource && !genericNews && (!terms.length || matched < Math.max(1,Math.ceil(terms.length*0.67)))) return null;
      if (genericNews && (!isRecent || c.sourceType !== 'live-article')) return null;
      if (exactSource && terms.length && !matched) return null;
      score += matched*3 + (exactSource ? 8 : 0);
      if (isRecent && c.sourceType === 'live-article') score += 2 * (1 - Math.max(0,now-date)/(7*86400000));
    }

    for (const term of expanded) {
      const tf = doc.freq.get(term) || 0;
      if (!tf) continue;
      const isDirect = rawTokens.includes(term);
      const weight = isDirect ? 1.0 : 0.45;
      const num = tf * (k1 + 1);
      const den = tf + k1 * (1 - b + b * (doc.len / index.avgLen));
      score += weight * idf(term) * (num / den);
    }

    for (const kw of c.keywords || []) {
      if (qLower.includes(String(kw).toLowerCase())) score += 2.2;
    }

    if (c.sourceType === 'interlinked-url') score += 3.0;
    else if (c.sourceType === 'live-article' && wantsLive) score += 1.6;

    if (explicitDomain !== 'all') {
      if (c.domain === explicitDomain) score += 2.5;
      else if (c.domain !== 'all') score *= 0.25;
    } else if (inferred !== 'all' && c.domain === inferred) {
      score += 1.4;
    }

    return {
      id: c.id,
      domain: c.domain,
      title: c.title,
      url: c.url,
      content: c.content,
      sourceType: c.sourceType || 'platform-db',
      publishedAt: c.publishedAt || '',
      score: Number(score.toFixed(3)),
    };
  });

  const ranked = scored.filter(Boolean).sort((a,b) => genericNews ? (Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0) || b.score-a.score : b.score-a.score);
  const nonZero = ranked.filter(s => s.score > 0);
  const seen = new Set();
  const picked = (strict ? ranked : (nonZero.length ? nonZero : ranked)).filter(c => { if (!strict) return true; if(seen.has(c.url)) return false; seen.add(c.url); return true; }).slice(0,topK);

  return {
    inferredDomain: inferred,
    corpusSize: nDocs,
    chunks: picked,
  };
}

function buildExtractiveAnswer(query, retrieved, mode = 'customer') {
  const chunks = (retrieved && retrieved.chunks) || [];
  if (!chunks.length) {
    return 'I could not find a matching record in the indexed Times offerings or live feeds. Please specify whether you are asking about ET / ET Prime, TOI / TOI+, Times Health+ (Yoga/Diet), or Times Marathon.';
  }
  const top = chunks.slice(0, 4);
  const prefix = mode === 'agent'
    ? 'Agent brief (grounded in Times platform DB & live articles): '
    : 'Based on official Times platform sources & live coverage: ';
  const body = top.map((c, idx) => `[${idx + 1}] ${c.title}: ${c.content}`).join('\n\n');
  return prefix + '\n\n' + body;
}

module.exports = {
  CORPUS_META,
  CHUNKS,
  retrieveChunks,
  buildExtractiveAnswer,
  inferDomain,
};
