import { newsQuery } from './query.mjs';
import { syncAllBrands } from './ingestor.mjs';

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/internal/refresh' && request.method === 'POST') {
      ctx.waitUntil(syncAllBrands(env, {
        maxFeeds: 6,
        itemsPerFeed: 10,
        maxEmbeddingChunks: 80,
      }).then((results) => console.log('scheduled_news_rag_refresh', JSON.stringify(results)))
        .catch((error) => console.error('scheduled_news_rag_refresh_failed', String(error?.message || error))));
      return json({ ok: true, accepted: true, refresh: 'scheduled' }, 202);
    }
    if (url.pathname === '/et-telecalling/api/news/query') return newsQuery(request, env, json);
    if (url.pathname === '/et-telecalling/api/news/health' && request.method === 'GET') {
      try {
        const brands = ['et', 'toi', 'health', 'marathon'];
        const bindings = { et: 'ET_NEWS', toi: 'TOI_NEWS', health: 'HEALTH_NEWS', marathon: 'MARATHON_NEWS' };
        const counts = await Promise.all(brands.map(async (brand) => {
          const db = env[bindings[brand]];
          const row = await db.prepare("SELECT count(*) AS total, sum(CASE WHEN approved_for_answers=1 AND access='public' THEN 1 ELSE 0 END) AS approved FROM articles").first();
          return [brand, { total: Number(row?.total || 0), approvedPublic: Number(row?.approved || 0) }];
        }));
        return json({ ok: true, engine: 'hybrid-fts-vector-live-rss', bindings: brands, articles: Object.fromEntries(counts), ai: Boolean(env.AI), vectorize: Boolean(env.VECTORIZE) });
      } catch {
        return json({ ok: false, error: 'News retrieval database unavailable' }, 503);
      }
    }
    return json({ error: 'Not found' }, 404);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(syncAllBrands(env, {
      maxFeeds: 6,
      itemsPerFeed: 10,
      maxEmbeddingChunks: 80,
    }));
  },
};
