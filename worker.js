// Cloudflare host for anchit-tandon.com. Static pages come from www/ (the same
// build Vercel serves). Only the paths listed in wrangler.jsonc `run_worker_first`
// reach this script; everything else is served straight from the assets.
//
// The serverless functions in api/ only run on Vercel, so /api/* is passed to
// the Vercel production alias, which keeps answering even when Vercel cannot
// take a new deployment. If Vercel is unreachable the API returns a 503 and the
// site's chat falls back to its offline answers.
//
// /net/* is the games' online layer (live rooms, lobbies, global boards), run
// here on Durable Objects; see net/index.js. The classes are exported below so
// the runtime can find them.
import { handleEpochDemo } from './epoch-demo/handler.mjs';
import { handleNet, GameRoom, Lobby, Board } from './net/index.js';
import { handleChat, handleEtRag } from './chat-cf.mjs';
import { handleCascade, handleAnalysis, handleTts, handleChatStream, handleJobhunt } from './api-cf.mjs';
import { handleTelecallingRequest, runScheduledSync } from './news-rag/telecalling-worker.mjs';

import { handleMyra, MyraTrip } from './myra/worker.mjs';
import { handleBusinessDeck } from './d2c-business-deck/handler.mjs';
import { handleStorefrontApi } from './d2c-storefront-api/handler.mjs';
export { GameRoom, Lobby, Board, MyraTrip };

const VERCEL = 'https://anchit-work-portfolio-anchit-ai-hustle.vercel.app';

// Mirrors the external rewrites in vercel.json.
const EXTERNAL = [
  ['/linkedin-auto-pilot', 'https://linkedin-auto-pilot.anchit-tandon.workers.dev/linkedin-auto-pilot'],
  ['/money-minter', 'https://money-minter.anchit-tandon.workers.dev/money-minter'],
  ['/markets-pro', 'https://markets-pro.anchit-tandon.workers.dev/markets-pro'],
];

function unavailable(isApi) {
  return isApi
    ? new Response(JSON.stringify({ error: 'upstream_unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      })
    : new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Temporarily unavailable</title><body style="font-family:system-ui;max-width:32rem;margin:15vh auto;padding:0 1rem"><h1>Temporarily unavailable</h1><p>This app is being moved to a new host. Please check back soon.</p><p><a href="/">Back to the portfolio</a></p></body>',
        { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }
      );
}

async function pass(request, target, isApi) {
  try {
    const res = await fetch(new Request(target, request), { redirect: 'manual' });
    // 402 / 5xx from Vercel means the project is paused or down: answer with a clean 503
    // so the site falls back to its offline answers instead of showing a Vercel error.
    if (res.status === 402 || res.status >= 500) return unavailable(isApi);
    return res;
  } catch (err) {
    return unavailable(isApi);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    let path = url.pathname;

    if (path.startsWith('/net/')) return handleNet(request, env, ctx);

    // NOOKMORPH storefront orders and Razorpay callbacks. This is the only
    // place an order is priced, created or marked paid.
    if (path === '/d2c-storefront/api' || path.startsWith('/d2c-storefront/api/')) {
      return handleStorefrontApi(request, env, ctx);
    }

    // NOOKMORPH business workspace: authenticated, served only from here, and
    // deliberately absent from www/ so no business figure is a public asset.
    // The old public concept deck is retired. Its URLs are shared, so they
    // redirect to the storefront rather than 404ing.
    if (path === '/d2c-idea' || path.startsWith('/d2c-idea/')) {
      return Response.redirect('https://anchit-tandon.com/d2c-storefront/', 301);
    }

    if (path === '/d2c-business-deck' || path.startsWith('/d2c-business-deck/')) {
      return handleBusinessDeck(request, env);
    }

    const APP_DOWNLOADS = {
      '/downloads/anchit-games.apk': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/games-app-latest/anchit-games.apk',
      '/downloads/anchit-games.ipa': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/games-app-latest/anchit-games.ipa',
      '/downloads/anchit-games-simulator.zip': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/games-app-latest/anchit-games-simulator.zip',
      '/downloads/anchit-movies.apk': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/movies-app-latest/anchit-movies.apk',
      '/downloads/anchit-movies.ipa': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/movies-app-latest/anchit-movies.ipa',
      '/downloads/anchit-movies-simulator.zip': 'https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/releases/download/movies-app-latest/anchit-movies-simulator.zip',
    };
    if (APP_DOWNLOADS[path]) {
      return Response.redirect(APP_DOWNLOADS[path], 302);
    }

    if (path === '/teleprompter' || path === '/teleprompter/') {
      return Response.redirect('https://teleprompter.anchit-tandon.com/', 308);
    }
    if (path.startsWith('/how-to/api/')) path = path.slice('/how-to'.length);
    if (path === '/api/myra-autopilot' || path === '/api/myra-autopilot/') return handleMyra(request, env);
    if (path === '/api/epoch-demo' || path === '/api/epoch-demo/') return handleEpochDemo(request);
    if (path === '/api/chat') return handleChat(request);
    if (path === '/api/et-rag' || path === '/api/et-rag/') return handleEtRag(request, env);
    // The rest of what the pages call, run here instead of on Vercel: the same
    // api/ handlers behind a small shim (api-cf.mjs). /how-to/api/cascade is
    // the same route, because the /how-to prefix is stripped above. /api/chat
    // is not touched: it keeps running through chat-cf.mjs on Groq.
    if (path === '/api/cascade' || path === '/api/cascade/') return handleCascade(request);
    if (path === '/api/analysis' || path === '/api/analysis/') return handleAnalysis(request);
    if (path === '/api/tts' || path === '/api/tts/') return handleTts(request);
    if (path === '/api/chat-stream' || path === '/api/chat-stream/') return handleChatStream(request);
    if (path === '/api/jobhunt' || path === '/api/jobhunt/') return handleJobhunt(request);
    if (path.startsWith('/et-telecalling/api/')) {
      const handled = await handleTelecallingRequest(request, env, null, ctx);
      if (handled) return handled;
    }
    if (path.startsWith('/api/')) return pass(request, VERCEL + path + url.search, true);

    for (const [prefix, dest] of EXTERNAL) {
      if (path === prefix || path.startsWith(prefix + '/')) {
        return pass(request, dest + path.slice(prefix.length) + url.search, false);
      }
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduledSync(env));
  },
};
