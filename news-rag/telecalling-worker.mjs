import { newsQuery } from './query.mjs';
import { syncAllBrands } from './ingestor.mjs';
import { handleOrchestrationRequest } from './orchestration/runtime.mjs';

const ALLOWED_PLANS = ['et', 'toi', 'health', 'marathon'];
const BASE_PATH = '/et-telecalling';
const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export const jsonResponse = (value, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: JSON_HEADERS });

async function handleShortlists(req, env, url) {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);
  if (req.headers.get('Origin') !== url.origin) return jsonResponse({ error: 'Invalid origin' }, 403);
  if (!(req.headers.get('Content-Type') || '').startsWith('application/json')) {
    return jsonResponse({ error: 'Expected JSON' }, 415);
  }
  try {
    const raw = await req.text();
    if (raw.length > 512) return jsonResponse({ error: 'Payload too large' }, 413);
    const body = JSON.parse(raw);
    if (
      !body ||
      !Array.isArray(body.plans) ||
      body.plans.length < 1 ||
      body.plans.length > 4 ||
      body.plans.some((x) => !ALLOWED_PLANS.includes(x))
    ) {
      return jsonResponse({ error: 'Invalid plans' }, 400);
    }
    const plans = ALLOWED_PLANS.filter((x) => body.plans.includes(x));
    const key = 'v1-' + plans.join('-');
    if (!env.SHORTLISTS) return jsonResponse({ error: 'Shortlist storage unavailable' }, 503);
    const existing = await env.SHORTLISTS.get(key);
    if (!existing) {
      await env.SHORTLISTS.put(key, JSON.stringify({ plans, version: 1 }), { expirationTtl: 2592000 });
    }
    return jsonResponse({
      url: BASE_PATH + '?view=customer&ref=' + encodeURIComponent(key),
      plans,
    });
  } catch {
    return jsonResponse({ error: 'Unable to save shortlist' }, 503);
  }
}

async function handleHealth(env) {
  const bindings = ['ET_NEWS', 'TOI_NEWS', 'HEALTH_NEWS', 'MARATHON_NEWS'];
  try {
    const stats = await Promise.all(
      bindings.map(async (name) => {
        const db = env?.[name];
        if (!db) return { articles: 0, chunks: 0, vectors: 0 };
        const row = await db
          .prepare(
            "SELECT (SELECT count(*) FROM articles WHERE approved_for_answers=1 AND access='public') AS articles, (SELECT count(*) FROM chunks) AS chunks, (SELECT count(*) FROM chunk_vectors) AS vectors"
          )
          .first()
          .catch(() => ({ articles: 0, chunks: 0, vectors: 0 }));
        return {
          articles: Number(row?.articles || 0),
          chunks: Number(row?.chunks || 0),
          vectors: Number(row?.vectors || 0),
        };
      })
    );

    return jsonResponse({
      ok: true,
      shortlistBinding: Boolean(env?.SHORTLISTS),
      workersAiBinding: Boolean(env?.AI),
      vectorizeBinding: Boolean(env?.VECTORIZE),
      assistants: ['membership', ...ALLOWED_PLANS],
      retrieval: 'hybrid-d1-fts5-vectorize-plus-live',
      generation: env?.AI ? 'workers-ai-grounded-llm' : 'extractive-fallback',
      conversationalMemory: true,
      orchestration: {
        status: 'disabled',
        paperclip: 'configuration-only',
        autogpt: 'configuration-only',
        endpoint: '/et-telecalling/api/orchestration',
        note: 'Runtime execution is not enabled; no agent work is represented as active.',
      },
      approvedPublicArticles: Object.fromEntries(ALLOWED_PLANS.map((k, i) => [k, stats[i].articles])),
      indexedChunks: Object.fromEntries(ALLOWED_PLANS.map((k, i) => [k, stats[i].chunks])),
      semanticVectors: Object.fromEntries(ALLOWED_PLANS.map((k, i) => [k, stats[i].vectors])),
      newsModes: ['chat', 'voice', 'call'],
    });
  } catch {
    return jsonResponse({ ok: false, error: 'Knowledge database unavailable' }, 503);
  }
}

const SYNC_TTL_MS = 6 * 60 * 60 * 1000;

async function maybeTriggerIncrementalSync(env, ctx) {
  if (!ctx || !env?.SHORTLISTS) return;
  try {
    const key = 'sync:ts:all';
    const last = Number(await env.SHORTLISTS.get(key));
    if (Number.isFinite(last) && Date.now() - last < SYNC_TTL_MS) return;
    await env.SHORTLISTS.put(key, String(Date.now()), { expirationTtl: 86400 });
    ctx.waitUntil(syncAllBrands(env, { maxFeeds: 4, itemsPerFeed: 8 }));
  } catch {
    // ignore background sync scheduling failure
  }
}

export async function handleTelecallingRequest(req, env, htmlContent, ctx = null) {
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === BASE_PATH + '/api/news/query' || path === BASE_PATH + '/api/news/query/') {
    const res = await newsQuery(req, env, jsonResponse);
    if (ctx && req.method === 'POST') {
      maybeTriggerIncrementalSync(env, ctx).catch(() => {});
    }
    return res;
  }
  if (path === BASE_PATH + '/api/shortlists' || path === BASE_PATH + '/api/shortlists/') {
    return handleShortlists(req, env, url);
  }
  if (path === BASE_PATH + '/api/health' || path === BASE_PATH + '/api/health/') {
    return handleHealth(env);
  }
  if (path === BASE_PATH + '/api/orchestration' || path === BASE_PATH + '/api/orchestration/') {
    return handleOrchestrationRequest(req, env, jsonResponse);
  }

  if ([BASE_PATH, BASE_PATH + '/', BASE_PATH + '.html'].includes(path) && htmlContent) {
    if (!['GET', 'HEAD'].includes(req.method)) return jsonResponse({ error: 'Method not allowed' }, 405);
    let page = htmlContent;
    if (url.searchParams.get('view') === 'customer' && url.searchParams.has('ref')) {
      const ref = url.searchParams.get('ref');
      if (!/^v1-(et|toi|health|marathon)(-(et|toi|health|marathon)){0,3}$/.test(ref)) {
        return new Response('Invalid shortlist link', { status: 400 });
      }
      let saved;
      try {
        saved = await env.SHORTLISTS.get(ref, 'json');
      } catch {
        return new Response('Shortlist service unavailable. Please retry.', { status: 503 });
      }
      if (!saved || !Array.isArray(saved.plans)) {
        return new Response('Shortlist unavailable or expired.', { status: 404 });
      }
      const plans = ALLOWED_PLANS.filter((x) => saved.plans.includes(x));
      page = page.replace("(params.get('plans')||'')", '(' + JSON.stringify(plans.join(',')) + ')');
    }
    return new Response(req.method === 'HEAD' ? null : page, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return null;
}

export async function runScheduledSync(env) {
  return syncAllBrands(env, { maxFeeds: 6, itemsPerFeed: 10 });
}
