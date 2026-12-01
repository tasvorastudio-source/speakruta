// Entrada del Worker para despliegues con `wrangler deploy`:
// atiende /api/tutor, /api/transcribe y /api/speak y deja que Cloudflare sirva el resto como estáticos (dist).
// (En un proyecto de Cloudflare Pages se usan directamente los archivos de /functions/api/.)
import { onRequestPost as tutor } from '../functions/api/tutor.js';
import { onRequestPost as transcribe } from '../functions/api/transcribe.js';
import { onRequestPost as speak } from '../functions/api/speak.js';

const ROUTES = { '/api/tutor': tutor, '/api/transcribe': transcribe, '/api/speak': speak };

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const handler = ROUTES[pathname];
    if (handler) {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return handler({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
