import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { retrieveChunks, buildExtractiveAnswer } = require('../api/_rag-engine.js');
const { fetchLiveContext } = require('../api/_live-rag.js');

const domains = { et: 'economictimes.indiatimes.com', toi: 'timesofindia.indiatimes.com' };
const allowedHostSuffixes = ['.indiatimes.com', 'timeshealthplus.com'];
const stop = new Set(
  'the a an of to in on for is are was were what how why when where which who and or about from with it this that does do did tell me can you article articles say says please hey latest ongoing current today news'.split(
    ' '
  )
);

function tokens(s) {
  return [...new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((t) => t.length > 1 && !stop.has(t)))].slice(0, 12);
}

function sourceOK(url, brand) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    if (brand === 'et') return u.hostname === domains.et || u.hostname.endsWith('.economictimes.indiatimes.com') || u.hostname === 'buy.indiatimes.com';
    if (brand === 'toi') return u.hostname === domains.toi || u.hostname === 'buy.indiatimes.com' || u.hostname === 'epaper.indiatimes.com';
    return allowedHostSuffixes.some((s) => u.hostname === s || u.hostname.endsWith(s));
  } catch {
    return false;
  }
}

async function liveRagFallback(brand, question) {
  let live = { chunks: [] };
  try {
    live = await fetchLiveContext(question, brand);
  } catch {
    live = { chunks: [] };
  }
  const retrieved = retrieveChunks(question, {
    domain: brand,
    topK: 5,
    extraChunks: live.chunks,
  });
  const answer = buildExtractiveAnswer(question, retrieved, 'customer');
  const sources = retrieved.chunks.slice(0, 4).map((c) => ({
    title: c.title,
    url: c.url,
    published_at: c.publishedAt || '',
    evidence: c.content.slice(0, 450),
  }));
  return {
    status: 'extractive',
    answer,
    sources,
  };
}

export async function newsQuery(req, env, json) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (req.headers.get('Origin') !== new URL(req.url).origin) return json({ error: 'Invalid origin' }, 403);
  if (!(req.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'Expected JSON' }, 415);
  try {
    const raw = await req.text();
    if (raw.length > 4096) return json({ error: 'Request too large' }, 413);
    const v = JSON.parse(raw);
    if (!v || !Object.hasOwn(domains, v.brand) || typeof v.question !== 'string' || !v.question.trim() || v.question.length > 500) {
      return json({ error: 'Invalid question or publication' }, 400);
    }

    const db = env && (v.brand === 'et' ? env.ET_NEWS : env.TOI_NEWS);
    if (db) {
      try {
        const count = await db.prepare("SELECT count(*) AS n FROM articles WHERE access='public' AND approved_for_answers=1").first();
        if (count && count.n > 0) {
          const q = tokens(v.question);
          if (!q.length) return json({ status: 'clarify', answer: 'Which topic or event would you like me to explain?', sources: [] });
          const expression = q.map((t) => '"' + t + '"').join(' OR ');
          const result = await db
            .prepare(
              "SELECT a.url,a.title,a.published_at,c.text FROM chunk_search JOIN chunks c ON c.id=chunk_search.chunk_id JOIN articles a ON a.id=c.article_id WHERE chunk_search MATCH ? AND a.access='public' AND a.approved_for_answers=1 ORDER BY bm25(chunk_search),a.updated_at DESC LIMIT 20"
            )
            .bind(expression)
            .all();
          const ranked = (result.results || [])
            .filter((x) => sourceOK(x.url, v.brand))
            .map((x) => {
              const all = new Set((x.title + ' ' + x.text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
              return { ...x, score: q.filter((t) => all.has(t)).length / q.length };
            })
            .filter((x) => x.score >= 0.5)
            .sort((a, b) => b.score - a.score);
          const seen = new Set();
          const sources = [];
          for (const x of ranked) {
            if (seen.has(x.url)) continue;
            seen.add(x.url);
            sources.push({ title: x.title, url: x.url, published_at: x.published_at, evidence: x.text.slice(0, 450) });
            if (sources.length === 3) break;
          }
          if (sources.length) {
            return json({
              status: 'extractive',
              answer: 'Here is the most relevant verified-source context I found. These are retrieved passages, not a complete synthesized answer.',
              sources,
            });
          }
        }
      } catch {
        // Fall through to live RSS + platform RAG
      }
    }

    const fallback = await liveRagFallback(v.brand, v.question);
    return json(fallback);
  } catch {
    return json({ status: 'unavailable', answer: 'The news retrieval service is temporarily unavailable. Please try again.', sources: [] }, 503);
  }
}
