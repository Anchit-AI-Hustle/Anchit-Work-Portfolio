import html from '../et-telecalling.html';
import { handleTelecallingRequest, runScheduledSync } from './telecalling-worker.mjs';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/et-telecalling/api/assistant' ||
        path === '/et-telecalling/api/agents' ||
        path.startsWith('/et-telecalling/api/agents/')) {
      if (!env.PERSONAL_AGENTS) {
        return new Response(JSON.stringify({ error: 'assistant_service_unavailable', message: 'The assistant service is not connected yet.' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      return env.PERSONAL_AGENTS.fetch(request);
    }
    const handled = await handleTelecallingRequest(request, env, html, ctx);
    if (handled) return handled;
    return fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduledSync(env));
  },
};
