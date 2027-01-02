// Cloudflare adapter for the api/ handlers the site calls but the Worker did
// not serve yet: /api/cascade, /api/analysis, /api/tts and /api/chat-stream.
//
// Same idea as chat-cf.mjs: run the Vercel handler itself behind a small
// Node-style req/res shim, so there is one implementation of each route and a
// fix lands in one place. /api/chat is untouched and keeps running through
// chat-cf.mjs on Groq.
//
// Two shims, because these handlers answer differently:
//   buffered()  waits for the handler to finish and returns its body and status
//               (cascade, analysis, tts, including tts's audio bytes).
//   streaming() returns the Response immediately and lets the handler write SSE
//               frames into it (chat-stream).
import cascadeHandler from './api/cascade.js';
import analysisHandler from './api/analysis.js';
import ttsHandler from './api/tts.js';
import chatStreamHandler from './api/chat-stream.js';
import jobhuntHandler from './api/jobhunt.js';

function makeReq(request, body, url) {
  const headers = {};
  request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
  headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') || headers['x-forwarded-for'] || '';
  return {
    method: request.method,
    headers,
    body,
    url: url.pathname + url.search,
    query: Object.fromEntries(url.searchParams),
    socket: {},
  };
}

async function readBody(request) {
  if (request.method !== 'POST') return {};
  try { return await request.json(); } catch { return {}; }
}

function buffered(fn) {
  return async function handle(request) {
    const url = new URL(request.url);
    const body = await readBody(request);
    const req = makeReq(request, body, url);
    return new Promise((resolve) => {
      const out = new Headers();
      let code = 200;
      let settled = false;
      const finish = (payload, type) => {
        if (settled) return;
        settled = true;
        if (type && !out.has('content-type')) out.set('content-type', type);
        if (!out.has('cache-control')) out.set('cache-control', 'no-store');
        resolve(new Response(payload === undefined ? null : payload, { status: code, headers: out }));
      };
      const res = {
        setHeader(k, v) { out.set(k, String(v)); return res; },
        getHeader(k) { return out.get(k); },
        status(c) { code = c; return res; },
        json(o) { finish(JSON.stringify(o), 'application/json'); return res; },
        send(s) { finish(s, typeof s === 'string' ? 'text/plain; charset=utf-8' : undefined); return res; },
        end(s) { finish(s || null); return res; },
      };
      Promise.resolve(fn(req, res)).then(() => {
        // A handler that never answered still gets an answer.
        if (!settled) finish(JSON.stringify({ ok: false, error: 'empty_response' }), 'application/json');
      }).catch((e) => {
        code = 502;
        finish(JSON.stringify({ ok: false, error: 'upstream', message: String((e && e.message) || e) }), 'application/json');
      });
    });
  };
}

function streaming(fn) {
  return async function handle(request) {
    const url = new URL(request.url);
    const body = await readBody(request);
    const req = makeReq(request, body, url);
    const enc = new TextEncoder();
    let controller = null;
    const stream = new ReadableStream({ start(c) { controller = c; } });
    const headers = {};
    let code = 200;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      try { controller.close(); } catch (_) { /* already closed */ }
    };
    const res = {
      setHeader(k, v) { headers[k] = String(v); return res; },
      getHeader(k) { return headers[k]; },
      writeHead(c, obj) { code = c || 200; Object.assign(headers, obj || {}); return res; },
      status(c) { code = c; return res; },
      write(s) { if (!closed) { try { controller.enqueue(enc.encode(String(s))); } catch (_) { /* gone */ } } return true; },
      // A handler that answers with JSON instead of an event stream (for
      // example chat-stream saying it is not configured) must not be labelled
      // text/event-stream, or the client tries to parse JSON as SSE.
      json(o) {
        if (!headers['content-type']) headers['content-type'] = 'application/json; charset=utf-8';
        res.write(JSON.stringify(o)); close(); return res;
      },
      send(s) {
        if (!headers['content-type']) headers['content-type'] = 'text/plain; charset=utf-8';
        res.write(s); close(); return res;
      },
      end(s) { if (s) res.write(s); close(); return res; },
    };
    Promise.resolve(fn(req, res)).catch(() => {
      try { res.write('event: error\ndata: {"error":"upstream"}\n\n'); } catch (_) { /* gone */ }
      close();
    });
    // Give the handler its first turn so a handler that writes its headers
    // before its first await (chat-stream does) is honoured.
    await new Promise((r) => setTimeout(r, 0));
    const h = new Headers(headers);
    if (!h.has('content-type')) h.set('content-type', 'text/event-stream; charset=utf-8');
    if (!h.has('cache-control')) h.set('cache-control', 'no-store');
    return new Response(stream, { status: code, headers: h });
  };
}

export const handleCascade = buffered(cascadeHandler);
export const handleAnalysis = buffered(analysisHandler);
export const handleTts = buffered(ttsHandler);
export const handleChatStream = streaming(chatStreamHandler);
// JobHunt answered 503 for every call because worker.js passed /api/jobhunt to
// the Vercel alias, and that deployment is paused. The handler itself is fine;
// it just has to run here, the way cascade and analysis already do.
export const handleJobhunt = buffered(jobhuntHandler);
