// Live Article & Interlinked URL RAG Indexer for ET, TOI, Times Health+, and Times Marathon.
// Strictly allowlisted to official Times/Indiatimes domains with 5-min in-memory TTL cache.

const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 2500;
const feedCache = new Map();

const ALLOWED_HOSTS = new Set([
  'economictimes.indiatimes.com',
  'm.economictimes.com',
  'b2b.economictimes.indiatimes.com',
  'government.economictimes.indiatimes.com',
  'retail.economictimes.indiatimes.com',
  'timesofindia.indiatimes.com',
  'buy.indiatimes.com',
  'epaper.indiatimes.com',
  'timeshealthplus.com',
  'www.timeshealthplus.com',
]);

const OFFICIAL_FEEDS = [
  // ET Consumer Feeds
  { id: 'et-top', domain: 'et', topics: ['top', 'latest', 'news', 'et', 'economic times', 'prime'], url: 'https://economictimes.indiatimes.com/rssfeedstopstories.cms' },
  { id: 'et-markets', domain: 'et', topics: ['market', 'markets', 'sensex', 'nifty', 'stock', 'stocks', 'ipo', 'equity', 'shares', 'trading'], url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms' },
  { id: 'et-stocks', domain: 'et', topics: ['stock', 'stocks', 'earnings', 'results', 'dividend', 'bse', 'nse', 'alpha', 'bigbull'], url: 'https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms' },
  { id: 'et-economy', domain: 'et', topics: ['economy', 'rbi', 'gdp', 'inflation', 'budget', 'gst', 'policy', 'macro', 'fiscal', 'trade'], url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms' },
  { id: 'et-tech', domain: 'et', topics: ['tech', 'ai', 'startup', 'startups', 'software', 'it', 'funding', 'saas', 'fintech', 'semiconductor'], url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms' },
  { id: 'et-wealth', domain: 'et', topics: ['wealth', 'tax', 'itr', 'insurance', 'nps', 'pf', 'retirement', 'personal finance', 'loan', 'credit'], url: 'https://economictimes.indiatimes.com/wealth/rssfeeds/837555174.cms' },
  { id: 'et-mf', domain: 'et', topics: ['mutual fund', 'mf', 'sip', 'etf', 'amc', 'nav'], url: 'https://economictimes.indiatimes.com/mf/rssfeeds/359241701.cms' },
  { id: 'et-industry', domain: 'et', topics: ['industry', 'auto', 'telecom', 'pharma', 'energy', 'banking', 'bfsi', 'real estate', 'infra', 'aviation'], url: 'https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms' },
  { id: 'et-india', domain: 'et', topics: ['india', 'politics', 'election', 'parliament', 'supreme court', 'government'], url: 'https://economictimes.indiatimes.com/news/india/rssfeeds/81582957.cms' },
  { id: 'et-b2b', domain: 'et', topics: ['b2b', 'cio', 'cfo', 'ciso', 'hr', 'retail', 'brandequity', 'enterprise', 'telecom', 'auto', 'realty'], url: 'https://b2b.economictimes.indiatimes.com/rss/topstories' },

  // TOI Consumer Feeds
  { id: 'toi-top', domain: 'toi', topics: ['top', 'latest', 'news', 'toi', 'times of india', 'headlines'], url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms' },
  { id: 'toi-recent', domain: 'toi', topics: ['recent', 'breaking', 'today', 'latest'], url: 'https://timesofindia.indiatimes.com/rssfeedmostrecent.cms' },
  { id: 'toi-india', domain: 'toi', topics: ['india', 'delhi', 'mumbai', 'bengaluru', 'bangalore', 'hyderabad', 'chennai', 'kolkata', 'city', 'cities', 'pune'], url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms' },
  { id: 'toi-world', domain: 'toi', topics: ['world', 'international', 'us', 'uk', 'europe', 'china', 'middle east', 'nri', 'global'], url: 'https://timesofindia.indiatimes.com/rssfeeds/296589292.cms' },
  { id: 'toi-business', domain: 'toi', topics: ['business', 'market', 'economy', 'company', 'finance', 'upi', 'bank'], url: 'https://timesofindia.indiatimes.com/rssfeeds/1898055.cms' },
  { id: 'toi-sports', domain: 'toi', topics: ['sport', 'sports', 'cricket', 'ipl', 'test', 'odi', 'football', 'tennis', 'olympics', 'badminton'], url: 'https://timesofindia.indiatimes.com/rssfeeds/4719148.cms' },
  { id: 'toi-cricket', domain: 'toi', topics: ['cricket', 'ipl', 'bcci', 'virat', 'rohit', 'world cup'], url: 'https://timesofindia.indiatimes.com/rssfeeds/54829575.cms' },
  { id: 'toi-etimes', domain: 'toi', topics: ['entertainment', 'etimes', 'movie', 'movies', 'bollywood', 'hollywood', 'ott', 'cinema', 'celebrity'], url: 'https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms' },
  { id: 'toi-lifestyle', domain: 'toi', topics: ['life', 'style', 'lifestyle', 'health', 'fitness', 'food', 'travel', 'fashion', 'relationships'], url: 'https://timesofindia.indiatimes.com/rssfeeds/2886704.cms' },
  { id: 'toi-science', domain: 'toi', topics: ['science', 'space', 'isro', 'nasa', 'environment', 'climate'], url: 'https://timesofindia.indiatimes.com/rssfeeds/65857041.cms' },
  { id: 'toi-voices', domain: 'toi', topics: ['opinion', 'editorial', 'blog', 'blogs', 'voices', 'column'], url: 'https://timesofindia.indiatimes.com/blogs/feed/defaultrss' },
];

const PUBLIC_PAGES = [
  { id: 'et-plans-live', domain: 'et', section: 'plans', topics: ['plan', 'plans', 'price', 'pricing', 'et prime', 'ai edge', 'economist', 'subscribe'], url: 'https://buy.indiatimes.com/ET/plans' },
  { id: 'toi-plans-live', domain: 'toi', section: 'plans', topics: ['plan', 'plans', 'price', 'pricing', 'toi+', 'epaper', 'subscribe'], url: 'https://buy.indiatimes.com/TOI/plans' },
  { id: 'health-yoga-live', domain: 'health', section: 'yoga', topics: ['yoga', 'class', 'schedule', 'batch', 'morning', 'evening', 'instructor', 'plan', 'wellness'], url: 'https://timeshealthplus.com/TH/plans' },
  { id: 'health-diet-live', domain: 'health', section: 'diet', topics: ['diet', 'nutrition', 'dietitian', 'weight', 'pcos', 'diabetes', 'thyroid', 'emi', '64'], url: 'https://timeshealthplus.com/TH/diet-plans' },
  { id: 'health-corp-live', domain: 'health', section: 'corporate', topics: ['corporate', 'workforce', 'wellness', 'roi', 'employees'], url: 'https://timeshealthplus.com/TH/corporate-wellness' },
  { id: 'marathon-hub-live', domain: 'marathon', section: 'events', topics: ['marathon', 'event', 'events', 'race', '3k', '5k', '10k', '21k', 'upcoming', 'cities'], url: 'https://timeshealthplus.com/times-events/marathon' },
  { id: 'marathon-blr-live', domain: 'marathon', section: 'bengaluru', topics: ['bengaluru', 'bangalore', '2026', 'kanteerava', 'classic', 'premium', 'price', 'bib', 'registration'], url: 'https://timeshealthplus.com/times-events/marathon/bengaluru/2026' },
  { id: 'marathon-del-live', domain: 'marathon', section: 'delhi', topics: ['delhi', 'cutoff', 'cut-off', 'prize', 'bib', 'expo', 'rules', 'refund'], url: 'https://timeshealthplus.com/times-events/marathon/delhi/2026' },
];

function isOfficialTimesUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'https:') return false;
    return ALLOWED_HOSTS.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, feed) {
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < 18) {
    const block = match[1];
    const getTag = (tag) => {
      const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(block);
      return m ? decodeXmlEntities(m[1]) : '';
    };
    const title = getTag('title');
    const link = getTag('link');
    const desc = getTag('description');
    const pubDate = getTag('pubDate');
    const category = getTag('category');
    if (!title || !link || !isOfficialTimesUrl(link)) continue;
    const text = [title, category ? `Topic: ${category}` : '', desc, pubDate ? `Published: ${pubDate}` : '']
      .filter(Boolean)
      .join('. ');
    items.push({
      id: `live-${feed.id}-${items.length + 1}`,
      domain: feed.domain,
      title,
      url: link,
      keywords: [feed.domain, ...(feed.topics || []).slice(0, 4)],
      content: text.slice(0, 700),
      sourceType: 'live-article',
      publishedAt: pubDate || '',
    });
  }
  return items;
}

function selectFeeds(query, domain) {
  const q = String(query || '').toLowerCase();
  const candidates = OFFICIAL_FEEDS.filter((f) => domain === 'all' || f.domain === domain);
  const scored = candidates.map((f) => {
    let score = 0;
    for (const t of f.topics) {
      if (q.includes(t)) score += 3;
    }
    if (f.id === 'et-top' || f.id === 'toi-top') score += 1;
    return { feed: f, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((s) => s.feed);
}

async function fetchWithCache(url, parser) {
  const now = Date.now();
  const cached = feedCache.get(url);
  if (cached && now - cached.ts < CACHE_TTL_MS) return cached.data;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'TimesRAGBot/1.0 (+https://anchit-tandon.com/et-telecalling)' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  const parsed = parser(text);
  feedCache.set(url, { ts: now, data: parsed });
  return parsed;
}

function extractHtmlAndLinks(html, baseUrl) {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : baseUrl;

  const links = [];
  const hrefRe = /href=["'](https?:\/\/[^"'#\s]+|\/[^"'#\s]+)["']/gi;
  let m;
  while ((m = hrefRe.exec(html)) !== null && links.length < 40) {
    try {
      const resolved = new URL(m[1], baseUrl).href;
      if (isOfficialTimesUrl(resolved) && !/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?)(\?|$)/i.test(resolved)) {
        if (!links.includes(resolved) && resolved !== baseUrl) links.push(resolved);
      }
    } catch {
      // ignore malformed URLs
    }
  }

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');
  const text = decodeXmlEntities(stripped).slice(0, 2000);
  return { title, text, links };
}

function inferUrlDomain(url) {
  const u = url.toLowerCase();
  if (u.includes('timeshealthplus.com/times-events/marathon')) return 'marathon';
  if (u.includes('timeshealthplus.com')) return 'health';
  if (u.includes('timesofindia.indiatimes.com') || u.includes('/toi/')) return 'toi';
  return 'et';
}

async function fetchLiveUrlWithInterlinks(targetUrl) {
  if (!isOfficialTimesUrl(targetUrl)) return [];
  try {
    const main = await fetchWithCache(targetUrl, (html) => extractHtmlAndLinks(html, targetUrl));
    const chunks = [
      {
        id: 'url-primary',
        domain: inferUrlDomain(targetUrl),
        title: main.title || targetUrl,
        url: targetUrl,
        keywords: ['official', 'live'],
        content: main.text,
        sourceType: 'interlinked-url',
        publishedAt: '',
      },
    ];

    const interlinks = (main.links || []).slice(0, 2);
    const settled = await Promise.allSettled(
      interlinks.map((link) => fetchWithCache(link, (html) => extractHtmlAndLinks(html, link)).then((d) => ({ link, d })))
    );
    settled.forEach((r, idx) => {
      if (r.status === 'fulfilled' && r.value.d.text) {
        chunks.push({
          id: `url-interlink-${idx + 1}`,
          domain: inferUrlDomain(r.value.link),
          title: r.value.d.title || r.value.link,
          url: r.value.link,
          keywords: ['interlinked', 'official'],
          content: r.value.d.text.slice(0, 900),
          sourceType: 'interlinked-url',
          publishedAt: '',
        });
      }
    });
    return chunks;
  } catch {
    return [];
  }
}

async function fetchLiveContext(query, domain = 'all') {
  const feeds = selectFeeds(query, domain);
  const urlMatches = String(query || '').match(/https?:\/\/[^\s"'<>]+/g) || [];
  const officialUrls = urlMatches.filter(isOfficialTimesUrl).slice(0, 2);

  const qLower = String(query || '').toLowerCase();
  const pageCandidates = PUBLIC_PAGES.filter((p) => domain === 'all' || p.domain === domain);
  const matchedPages = pageCandidates
    .map((p) => ({
      p,
      score: p.topics.reduce((s, t) => s + (qLower.includes(t) ? 2 : 0), p.domain === domain ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, domain === 'health' || domain === 'marathon' ? 3 : 1)
    .map((x) => x.p);

  const feedTasks = feeds.map((feed) =>
    fetchWithCache(feed.url, (xml) => parseRssItems(xml, feed)).then((items) => ({ feedUrl: feed.url, items }))
  );
  const pageTasks = matchedPages.map((pg) =>
    fetchWithCache(pg.url, (html) => extractHtmlAndLinks(html, pg.url)).then((d) => ({
      feedUrl: pg.url,
      items: d.text
        ? [
            {
              id: `live-page-${pg.id}`,
              domain: pg.domain,
              title: d.title || pg.url,
              url: pg.url,
              keywords: [pg.domain, ...pg.topics.slice(0, 5)],
              content: d.text.slice(0, 1400),
              sourceType: 'live-page',
              publishedAt: new Date().toISOString(),
            },
          ]
        : [],
    }))
  );
  const urlTasks = officialUrls.map((u) => fetchLiveUrlWithInterlinks(u));

  const [feedResults, pageResults, urlResults] = await Promise.all([
    Promise.allSettled(feedTasks),
    Promise.allSettled(pageTasks),
    Promise.allSettled(urlTasks),
  ]);

  const chunks = [];
  const feedsQueried = [];
  for (const r of [...feedResults, ...pageResults]) {
    if (r.status === 'fulfilled') {
      feedsQueried.push(r.value.feedUrl);
      chunks.push(...r.value.items);
    }
  }
  for (const r of urlResults) {
    if (r.status === 'fulfilled') {
      chunks.push(...r.value);
    }
  }

  return { chunks, feedsQueried };
}

module.exports = {
  OFFICIAL_FEEDS,
  PUBLIC_PAGES,
  isOfficialTimesUrl,
  fetchLiveContext,
  selectFeeds,
  parseRssItems,
  extractHtmlAndLinks,
};
