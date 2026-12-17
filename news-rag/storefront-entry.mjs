import html from '../et-telecalling.html';
import { handleTelecallingRequest, runScheduledSync } from './telecalling-worker.mjs';

export default {
  async fetch(request, env, ctx) {
    const handled = await handleTelecallingRequest(request, env, html, ctx);
    if (handled) return handled;
    return fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduledSync(env));
  },
};
