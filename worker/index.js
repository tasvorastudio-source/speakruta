// Entrada del Worker para despliegues con `wrangler deploy`:
// atiende /api/tutor y deja que Cloudflare sirva el resto como archivos estáticos (dist).
// (En un proyecto de Cloudflare Pages se usa directamente /functions/api/tutor.js.)
import { onRequestPost } from '../functions/api/tutor.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/tutor') {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return onRequestPost({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
