// Error HTTP con código estable (y detalle técnico opcional) compartido por todas las rutas /api.
export class HttpError extends Error {
  constructor(status, code, detail = '') {
    super(code);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export const jsonReply = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

export const errorReply = (e) => {
  if (e instanceof HttpError) return jsonReply(e.detail ? { error: e.code, detail: e.detail } : { error: e.code }, e.status);
  return jsonReply({ error: 'internal_error' }, 500);
};

/** Solo mismo origen: frena a otras webs (no a scripts; por eso hay además firmas y tokens). */
export function assertSameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) throw new HttpError(403, 'forbidden_origin');
}
