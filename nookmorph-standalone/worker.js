/* The storefront is static. This Worker answers two things only: the order API
 * and the private business workspace, which exists nowhere as a public file. */
import { handleStorefrontApi } from './d2c-storefront-api/handler.mjs';
import { handleBusinessDeck } from './d2c-business-deck/handler.mjs';
import { site } from './nookmorph.config.mjs';

const under = (path, root) => path === root || path.startsWith(root + '/');

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (under(pathname, '/api')) return handleStorefrontApi(request, env, ctx);
    if (under(pathname, site.deck)) return handleBusinessDeck(request, env);
    return env.ASSETS.fetch(request);
  },
};
