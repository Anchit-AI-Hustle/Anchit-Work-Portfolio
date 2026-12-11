import ragEngine from '../api/_rag-engine.js';
import liveRag from '../api/_live-rag.js';

const { retrieveChunks, buildExtractiveAnswer } = ragEngine;
<<<<<<< HEAD
=======
const generic=new Set(['situation','days','day','forecast','update','updates','developments','major','recent','information','details']);
function timestamp(c){const t=Date.parse(c.publishedAt||c.published_at||'');return Number.isFinite(t)&&t<=Date.now()+300000?t:0;}
function newest(a,b){return timestamp(b)-timestamp(a)||(b.score||0)-(a.score||0);}
function relevant(question,c){const terms=tokens(question).filter(t=>!generic.has(t));const hay=(c.title+' '+(c.content||c.text||'')).toLowerCase();if(/\bnatural disasters?\b/i.test(question)||/^disasters?[?! ]*$/i.test(question))return /\b(earthquakes?|floods?|cyclones?|landslides?|tsunamis?|wildfires?|hurricanes?|typhoons?|natural disasters?)\b/i.test(hay);if(!terms.length)return c.sourceType==='live-article';return terms.every(t=>hay.split(/[^\p{L}\p{N}]+/u).some(w=>w===t||w===t+'s'||w+'s'===t));}
function clarify(question,brand){const q=question.trim().toLowerCase().replace(/[?.!]+$/,'');if(/^(weather|weather forecast|forecast|temperature|rain forecast)( today| tomorrow| this week)?$/.test(q))return 'Which city or location would you like the weather forecast for, and for which day?';if(/^(war|war situation|war situation these days|ongoing war|tell me about the ongoing war)$/.test(q))return 'Which conflict do you mean? Please name the country or region so I can find the relevant reporting.';if(brand==='marathon'&&/^(price|registration fee|race date|when is the marathon)$/.test(q))return 'Which city or edition of Times Marathon are you interested in?';return null;}
>>>>>>> 29dbfa33bf92e076108709b5f8a6d007d266c79f
const { fetchLiveContext } = liveRag;

const domains = { et: 'economictimes.indiatimes.com', toi: 'timesofindia.indiatimes.com', health: 'timeshealthplus.com', marathon: 'timeshealthplus.com' };
const bindings={et:'ET_NEWS',toi:'TOI_NEWS',health:'HEALTH_NEWS',marathon:'MARATHON_NEWS'};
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
    if (brand === 'et') return u.hostname === domains.et || u.hostname.endsWith('.economictimes.indiatimes.com') || (u.hostname === 'buy.indiatimes.com' && u.pathname.startsWith('/ET/'));
    if (brand === 'toi') return u.hostname === domains.toi || (u.hostname === 'buy.indiatimes.com' && u.pathname.startsWith('/TOI/'));
    return u.hostname==='timeshealthplus.com' && (brand==='marathon'?u.pathname.startsWith('/times-events/'):brand==='health'&&!u.pathname.startsWith('/times-events/'));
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
    topK: 10,
    extraChunks: live.chunks,
  });
  retrieved.chunks=retrieved.chunks.filter(c=>c.domain===brand && sourceOK(c.url,brand) && relevant(question,c)).sort(newest).slice(0,4);
  const answer = retrieved.chunks.length?buildExtractiveAnswer(question, retrieved, 'customer'):'No verified matching information is available for this business unit.';
  const sources = retrieved.chunks.slice(0, 4).map((c) => ({
    title: c.title,
    url: c.url,
    published_at: c.publishedAt || '',
    evidence: c.content.slice(0, 450),
  }));
  return {
    status: retrieved.chunks.length?'extractive':'insufficient_evidence',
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

    const followup=clarify(v.question,v.brand);if(followup)return json({status:'clarify',answer:followup,sources:[]});
    const db = env && env[bindings[v.brand]];
    if (db) {
      try {
        const count = await db.prepare("SELECT count(*) AS n FROM articles WHERE access='public' AND approved_for_answers=1").first();
        if (count && count.n > 0) {
          const q = tokens(v.question);
          if (!q.length) return json({ status: 'clarify', answer: 'Which topic or event would you like me to explain?', sources: [] });
          const expression = q.map((t) => '"' + t + '"').join(' OR ');
          const result = await db
            .prepare(
              "SELECT a.url,a.title,a.published_at,c.text FROM chunk_search JOIN chunks c ON c.id=chunk_search.chunk_id JOIN articles a ON a.id=c.article_id WHERE chunk_search MATCH ? AND a.access='public' AND a.approved_for_answers=1 ORDER BY a.published_at DESC,bm25(chunk_search) LIMIT 100"
            )
            .bind(expression)
            .all();
          const ranked = (result.results || [])
            .filter((x) => sourceOK(x.url, v.brand))
            .map((x) => {
              const all = new Set((x.title + ' ' + x.text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
              return { ...x, score: q.filter((t) => all.has(t)).length / q.length };
            })
            .filter((x) => relevant(v.question,x))
            .sort(newest);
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
              answer: 'Here is the latest matching reporting available in the archive, followed by earlier context where available. These are source extracts, not a complete news summary.',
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
