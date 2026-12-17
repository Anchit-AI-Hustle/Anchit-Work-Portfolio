// Cloudflare adapter for api/chat.js and api/_et-rag.js. Runs the same handlers
// the Vercel functions use behind a small Node-style req/res shim. Needs the
// nodejs_compat flag so process.env is filled from the Worker's variables and secrets.
import handler from './api/chat.js';
import etRagHandler from './api/_et-rag.js';

function shimNode(fn) {
  return async function handle(request, env) {
    const headers = {};
    request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
    headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') || headers['x-forwarded-for'] || '';
    let body = {};
    if (request.method === 'POST') {
      try { body = await request.json(); } catch { body = {}; }
    }
    const url = new URL(request.url);
    const req = { method: request.method, headers, body, url: url.pathname + url.search, query: Object.fromEntries(url.searchParams), socket: {}, cfEnv: env || null };
    return new Promise((resolve) => {
      const out = new Headers();
      let code = 200;
      const finish = (payload, type) => {
        if (type && !out.has('content-type')) out.set('content-type', type);
        resolve(new Response(payload, { status: code, headers: out }));
      };
      const res = {
        setHeader(k, v) { out.set(k, String(v)); return res; },
        getHeader(k) { return out.get(k); },
        status(c) { code = c; return res; },
        json(o) { finish(JSON.stringify(o), 'application/json'); return res; },
        send(s) { finish(typeof s === 'string' ? s : JSON.stringify(s), 'text/plain'); return res; },
        end(s) { finish(s || null); return res; },
      };
      Promise.resolve(fn(req, res)).catch(() => {
        code = 502;
        finish(JSON.stringify({ error: 'upstream' }), 'application/json');
      });
    });
  };
}

export const handleChat = shimNode(handler);
export const handleEtRag = shimNode(etRagHandler);
