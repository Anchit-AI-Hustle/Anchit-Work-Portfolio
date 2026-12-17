import * as corpus from './corpus.mjs';
import * as liveRag from './live.mjs';

const { CHUNKS: STATIC_CHUNKS } = corpus;
const { OFFICIAL_FEEDS, PUBLIC_PAGES, parseRssItems, extractHtmlAndLinks } = liveRag;

export const BRAND_DB_CONFIG = {
  et: { binding: 'ET_NEWS', dbId: '76339fbb-7714-448f-99f1-6909ba5a7e52', dbName: 'et-news-knowledge' },
  toi: { binding: 'TOI_NEWS', dbId: 'c350bb4f-79ff-4ea2-934b-70e945376a98', dbName: 'toi-news-knowledge' },
  health: { binding: 'HEALTH_NEWS', dbId: 'a839d333-b3da-47b5-bcfe-535230428f90', dbName: 'times-health-knowledge' },
  marathon: { binding: 'MARATHON_NEWS', dbId: '8e026494-cbae-4683-b0e3-07d533779d12', dbName: 'times-marathon-knowledge' },
};

export const EMBEDDING_MODEL = '@cf/baai/bge-small-en-v1.5';
export const EMBEDDING_DIMS = 384;

export function sourceOK(url, brand) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    const host = u.hostname.toLowerCase();
    if (brand === 'et') {
      return (
        host === 'economictimes.indiatimes.com' ||
        host.endsWith('.economictimes.indiatimes.com') ||
        host === 'm.economictimes.com' ||
        (host === 'buy.indiatimes.com' && u.pathname.startsWith('/ET/'))
      );
    }
    if (brand === 'toi') {
      return host === 'timesofindia.indiatimes.com' || (host === 'buy.indiatimes.com' && u.pathname.startsWith('/TOI/'));
    }
    if (brand === 'health') {
      return (host === 'timeshealthplus.com' || host === 'www.timeshealthplus.com') && !u.pathname.startsWith('/times-events/');
    }
    if (brand === 'marathon') {
      return (host === 'timeshealthplus.com' || host === 'www.timeshealthplus.com') && u.pathname.startsWith('/times-events/');
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeIsoDate(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const value = String(raw).trim().replace(/,/g, ' ').replace(/\bIST\b/gi, '+05:30');
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  const clamped = Math.min(parsed, Date.now());
  return new Date(clamped).toISOString();
}

export function articleContentUnchanged(existingArticle, existingChunks, record, chunks) {
  if (!existingArticle || !Array.isArray(existingChunks) || existingChunks.length !== chunks.length) return false;
  if (existingArticle.title !== String(record.title || '').slice(0, 300) || existingArticle.section !== record.section) return false;
  return existingChunks.every((row, index) => Number(row.ordinal) === index && row.text === chunks[index]);
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function chunkText(text, maxWords = 180, stepWords = 150, maxChunks = 10) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const chunks = [];
  for (let i = 0; i < words.length && chunks.length < maxChunks; i += stepWords) {
    chunks.push(words.slice(i, i + maxWords).join(' '));
    if (i + maxWords >= words.length) break;
  }
  return chunks;
}

const PAGE_TITLE_OVERRIDES = {
  'et-plans-live': 'ET Prime Official Subscription Plans & Pricing',
  'toi-plans-live': 'TOI+ Official Subscription Plans & Offers',
  'health-yoga-live': 'Times Health+ Live Online Yoga Classes',
  'health-diet-live': 'Times Health+ Personalised Diet Plans & Nutrition',
  'health-corp-live': 'Times Health+ Corporate Wellness Programmes',
  'marathon-hub-live': 'Times Marathon 4-City Running Series Hub',
  'marathon-blr-live': 'Times Marathon Bengaluru 2026 Registration & Passes',
  'marathon-del-live': 'Times Marathon Delhi Cut-offs, Bib Expo & Prizes',
};

function cleanPublicPageText(html, url, pageId) {
  const extracted = extractHtmlAndLinks(html, url);
  // Also extract JSON-LD structured data when available (common on Times Health+ & Marathon)
  const ldTexts = [];
  const ldRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = ldRe.exec(html)) !== null && ldTexts.length < 4) {
    try {
      const obj = JSON.parse(m[1].trim());
      if (obj && typeof obj === 'object') {
        const flat = [obj.name, obj.description, obj.startDate, obj.location?.name]
          .filter(Boolean)
          .map(String)
          .join('. ');
        if (flat.length > 20) ldTexts.push(flat);
      }
    } catch {
      // ignore invalid JSON-LD
    }
  }
  const combined = [...ldTexts, extracted.text].filter(Boolean).join('. ').replace(/\s+/g, ' ').trim();
  return {
    title: PAGE_TITLE_OVERRIDES[pageId] || extracted.title || url,
    text: combined.slice(0, 6000),
  };
}

export async function collectApprovedRecords(brand, options = {}) {
  const records = [];
  const nowIso = new Date().toISOString();
  const maxFeeds = options.maxFeeds || (brand === 'et' || brand === 'toi' ? 8 : 0);

  // 1. Structured approved platform corpus entries for this brand
  for (const c of STATIC_CHUNKS) {
    if (c.domain !== brand) continue;
    if (!sourceOK(c.url, brand)) continue;
    const staticDate = c.publishedAt || '2026-12-11T00:00:00.000Z';
    records.push({
      url: c.url + '#corpus-' + c.id,
      canonicalUrl: c.url,
      title: c.title,
      section: 'platform-catalogue',
      published_at: staticDate,
      updated_at: staticDate,
      text: `${c.title}. ${c.content} Keywords: ${(c.keywords || []).join(', ')}.`,
    });
  }

  // 2. Public official pages for this brand
  const pages = PUBLIC_PAGES.filter((p) => p.domain === brand);
  const pageResults = await Promise.allSettled(
    pages.map(async (pg) => {
      const res = await fetch(pg.url, {
        headers: { 'User-Agent': 'TimesRAGBot/1.0 (+https://anchit-tandon.com/et-telecalling)' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const parsed = cleanPublicPageText(html, pg.url, pg.id);
      if (!parsed.text || parsed.text.length < 40) return null;
      return {
        url: pg.url,
        canonicalUrl: pg.url,
        title: parsed.title,
        section: pg.section || 'official-page',
        published_at: nowIso,
        updated_at: nowIso,
        text: parsed.text,
      };
    })
  );
  for (const r of pageResults) {
    if (r.status === 'fulfilled' && r.value && sourceOK(r.value.url, brand)) {
      records.push(r.value);
    }
  }

  // 3. Public official RSS feeds (ET consumer/B2B & TOI consumer)
  const feeds = OFFICIAL_FEEDS.filter((f) => f.domain === brand).slice(0, maxFeeds);
  const feedResults = await Promise.allSettled(
    feeds.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'TimesRAGBot/1.0 (+https://anchit-tandon.com/et-telecalling)' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      return parseRssItems(xml, feed).slice(0, options.itemsPerFeed || 12);
    })
  );
  for (const r of feedResults) {
    if (r.status !== 'fulfilled') continue;
    for (const item of r.value) {
      if (!sourceOK(item.url, brand)) continue;
      const iso = normalizeIsoDate(item.publishedAt);
      records.push({
        url: item.url,
        canonicalUrl: item.url,
        title: item.title,
        section: 'live-rss',
        published_at: iso,
        updated_at: nowIso,
        text: item.content,
      });
    }
  }

  // Deduplicate by URL, keeping richer text
  const byUrl = new Map();
  for (const rec of records) {
    try {
      const u = new URL(rec.url);
      const key = u.href;
      const prev = byUrl.get(key);
      if (!prev || rec.text.length > prev.text.length) {
        byUrl.set(key, { ...rec, url: key });
      }
    } catch {
      // skip invalid URLs
    }
  }
  return [...byUrl.values()];
}

export async function embedTextsWithAi(aiBinding, texts) {
  if (!aiBinding || !texts.length) return null;
  const out = [];
  for (let i = 0; i < texts.length; i += 20) {
    const batch = texts.slice(i, i + 20);
    const res = await aiBinding.run(EMBEDDING_MODEL, { text: batch });
    const vectors = res?.data || [];
    if (vectors.length !== batch.length) return null;
    for (const v of vectors) out.push(v.map((n) => Number(n.toFixed(5))));
  }
  return out;
}

export async function ingestBrandIntoWorkerEnv(env, brand, options = {}) {
  const cfg = BRAND_DB_CONFIG[brand];
  const db = cfg && env?.[cfg.binding];
  if (!db) return { brand, skipped: true, reason: 'missing_db_binding' };

  const records = await collectApprovedRecords(brand, options);
  let processed = 0;
  let unchanged = 0;
  let chunksWritten = 0;
  let vectorsWritten = 0;
  let embeddingSkipped = 0;
  let embeddingBudget = Number.isFinite(Number(options.maxEmbeddingChunks))
    ? Math.max(0, Math.floor(Number(options.maxEmbeddingChunks)))
    : Infinity;
  const vectorizeBatch = [];

  for (const rec of records) {
    const articleId = await sha256Hex(rec.url);
    const displayUrl = rec.canonicalUrl || rec.url.split('#')[0];
    const chunks = chunkText(rec.text);
    if (!chunks.length) continue;

    const [existingArticle, existingChunkRows] = await Promise.all([
      db.prepare('SELECT title,section FROM articles WHERE id=?').bind(articleId).first(),
      db.prepare('SELECT ordinal,text FROM chunks WHERE article_id=? ORDER BY ordinal').bind(articleId).all(),
    ]);
    const existingChunks = existingChunkRows?.results || [];
    if (articleContentUnchanged(existingArticle, existingChunks, rec, chunks)) {
      await db.prepare("UPDATE articles SET url=?,published_at=?,updated_at=?,access='public',approved_for_answers=1 WHERE id=?")
        .bind(rec.url, rec.published_at, rec.updated_at, articleId).run();
      processed++;
      unchanged++;
      continue;
    }

    let vectors = null;
    if (env.AI && embeddingBudget > 0) {
      const count = Math.min(chunks.length, embeddingBudget);
      embeddingBudget -= count;
      try {
        vectors = await embedTextsWithAi(env.AI, chunks.slice(0, count).map((t) => `${rec.title}. ${t}`));
      } catch {
        vectors = null;
      }
    }
    embeddingSkipped += Math.max(0, chunks.length - (vectors?.length || 0));

    const statements = [
      db.prepare('DELETE FROM chunk_vectors WHERE chunk_id IN (SELECT id FROM chunks WHERE article_id=?)').bind(articleId),
      db.prepare('DELETE FROM chunk_search WHERE chunk_id IN (SELECT id FROM chunks WHERE article_id=?)').bind(articleId),
      db.prepare('DELETE FROM chunks WHERE article_id=?').bind(articleId),
      db
        .prepare(
          "INSERT INTO articles(id,url,title,section,published_at,updated_at,access,approved_for_answers) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET url=excluded.url,title=excluded.title,section=excluded.section,published_at=excluded.published_at,updated_at=excluded.updated_at,access='public',approved_for_answers=1"
        )
        .bind(articleId, rec.url, rec.title.slice(0, 300), rec.section, rec.published_at, rec.updated_at, 'public'),
    ];

    for (let i = 0; i < chunks.length; i++) {
      const chunkId = `${articleId}:${i}`;
      const text = chunks[i];
      statements.push(
        db.prepare('INSERT INTO chunks(id,article_id,ordinal,text) VALUES(?,?,?,?)').bind(chunkId, articleId, i, text),
        db.prepare('INSERT INTO chunk_search(chunk_id,text) VALUES(?,?)').bind(chunkId, `${rec.title}. ${text}`)
      );
      if (vectors && vectors[i]) {
        vectorsWritten++;
        statements.push(
          db
            .prepare(
              'INSERT INTO chunk_vectors(chunk_id,model,dims,vector_json,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(chunk_id) DO UPDATE SET model=excluded.model,dims=excluded.dims,vector_json=excluded.vector_json,updated_at=excluded.updated_at'
            )
            .bind(chunkId, EMBEDDING_MODEL, vectors[i].length, JSON.stringify(vectors[i]), rec.updated_at)
        );
        if (env.VECTORIZE) {
          vectorizeBatch.push({
            id: `${brand}:${chunkId.slice(0, 48)}`,
            values: vectors[i],
            metadata: {
              brand,
              chunk_id: chunkId,
              url: displayUrl.slice(0, 300),
              title: rec.title.slice(0, 180),
              published_at: rec.published_at,
            },
          });
        }
      }
      chunksWritten++;
    }

    await db.batch(statements);
    processed++;
  }

  if (env.VECTORIZE && vectorizeBatch.length) {
    for (let i = 0; i < vectorizeBatch.length; i += 50) {
      await env.VECTORIZE.upsert(vectorizeBatch.slice(i, i + 50));
    }
  }

  const runId = await sha256Hex(`${brand}:${Date.now()}:${processed}`);
  await db
    .prepare('INSERT INTO ingest_runs(id,brand,source,items_processed,status,details,created_at) VALUES(?,?,?,?,?,?,?)')
    .bind(
      runId.slice(0, 32),
      brand,
      'worker-incremental-sync',
      processed,
      'ok',
      JSON.stringify({ chunksWritten, vectorsWritten }),
      new Date().toISOString()
    )
    .run()
    .catch(() => {});

  return { brand, processed, unchanged, chunksWritten, vectorsWritten, embeddingSkipped };
}

export async function syncAllBrands(env, options = {}) {
  const brands = options.brands || ['et', 'toi', 'health', 'marathon'];
  const out = {};
  for (const b of brands) {
    try {
      out[b] = await ingestBrandIntoWorkerEnv(env, b, options);
    } catch (e) {
      out[b] = { brand: b, error: String(e?.message || e) };
    }
  }
  return out;
}
