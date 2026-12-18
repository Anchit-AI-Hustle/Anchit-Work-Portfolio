import html from '../et-telecalling.html';
import experienceCss from '../assets/et-telecalling-experience.css';
import adaptiveAssistantJs from '../assets/adaptive-assistant.js';
import { handleTelecallingRequest, runScheduledSync } from './telecalling-worker.mjs';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/assets/et-telecalling-experience.css' || path === '/et-telecalling/assets/experience.css') {
      return new Response(experienceCss, { headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
    }
    if (path === '/assets/adaptive-assistant.js') {
      return new Response(adaptiveAssistantJs, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
    }
    if (path === '/api/personal-agents' || path.startsWith('/api/personal-agents/')) {
      if (!env.PERSONAL_AGENTS) return new Response(JSON.stringify({ error: 'assistant_service_unavailable' }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
      return env.PERSONAL_AGENTS.fetch(request);
    }
    if ((path === '/et-telecalling/api/news/query' || path === '/et-telecalling/api/news/query/') && env.NEWS_QUERY) {
      return env.NEWS_QUERY.fetch(request);
    }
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
