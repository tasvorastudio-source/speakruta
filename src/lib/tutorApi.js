// Cliente de la Cloudflare Function /api/tutor (cerebro IA).

export class TutorError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export async function callTutor(action, payload = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 35000);
  try {
    const res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
      signal: ctrl.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* respuesta sin JSON */
    }
    if (!res.ok || !data || data.error) throw new TutorError(data?.error || `http_${res.status}`);
    return data;
  } catch (e) {
    if (e instanceof TutorError) throw e;
    throw new TutorError(e.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export function friendlyError(code) {
  switch (code) {
    case 'missing_api_key':
    case 'upstream_auth':
      return 'El tutor IA todavía no está configurado en este servidor.';
    case 'rate_limited':
      return 'Hay mucha gente hablando con el tutor ahora mismo. Espera unos segundos y reintenta.';
    case 'timeout':
    case 'upstream_timeout':
      return 'El tutor ha tardado demasiado en responder.';
    case 'network':
      return 'No hay conexión con el tutor. Revisa tu internet.';
    default:
      return 'El tutor no ha podido responder esta vez.';
  }
}
