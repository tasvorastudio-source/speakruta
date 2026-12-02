// POST /api/speak  {text, sig}  → audio MP3 de OpenAI tts-1 (voz nova por defecto).
// Solo pronuncia textos FIRMADOS por /api/tutor (así no es un proxy de voz abierto) y exige token de sesión.
// Variables: OPENAI_API_KEY (obligatoria); TTS_VOICE, TTS_MODEL, TTS_SPEED y SPEAK_DISABLED (opcionales).
import { HttpError, errorReply, assertSameOrigin } from '../../server/errors.js';
import { readToken, verifyText, ttsVoice } from '../../server/sign.js';

const OPENAI_TTS = 'https://api.openai.com/v1/audio/speech';
const MAX_CHARS = 320; // intervenciones del tutor de 35-45 palabras
const CACHE_MAX = 30;
const cache = new Map(); // sig → ArrayBuffer (caché en memoria del isolate: las repeticiones no vuelven a costar)

export async function onRequestPost({ request, env }) {
  try {
    assertSameOrigin(request);
    if (String(env.SPEAK_DISABLED || '').toLowerCase() === 'true') throw new HttpError(503, 'speak_disabled');
    if (!(await readToken(env, request.headers.get('x-session-token')))) throw new HttpError(401, 'session_required');
    const key = String(env.OPENAI_API_KEY || '').trim();
    if (!key) throw new HttpError(500, 'missing_openai_key');

    let body;
    try {
      body = JSON.parse(await request.text());
    } catch {
      throw new HttpError(400, 'invalid_json');
    }
    const text = String(body?.text || '').trim();
    if (text.length < 2 || text.length > MAX_CHARS) throw new HttpError(400, 'bad_text');
    const voice = ttsVoice(env);
    if (!(await verifyText(env, text, voice, body?.sig))) throw new HttpError(403, 'text_not_authorized');

    const hit = cache.get(body.sig);
    if (hit) {
      cache.delete(body.sig);
      cache.set(body.sig, hit); // marca como reciente
      return audio(hit);
    }

    const model = String(env.TTS_MODEL || '').trim() || 'tts-1';
    const speed = Math.min(1.25, Math.max(0.8, Number(env.TTS_SPEED) || 1));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    let res;
    try {
      res = await fetch(OPENAI_TTS, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, voice, input: text, response_format: 'mp3', speed }),
      });
    } catch {
      throw new HttpError(504, 'upstream_timeout', 'openai tts: sin respuesta (timeout o red)');
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      let msg = raw;
      try {
        msg = JSON.parse(raw)?.error?.message || raw;
      } catch {
        /* texto plano */
      }
      const detail = `openai ${model} HTTP ${res.status} ${String(msg).split(key).join('***').replace(/\s+/g, ' ').slice(0, 260)}`;
      if (res.status === 401 || res.status === 403) throw new HttpError(502, 'upstream_auth', detail);
      if (res.status === 429) throw new HttpError(/insufficient_quota/i.test(raw) ? 502 : 429, /insufficient_quota/i.test(raw) ? 'upstream_quota' : 'rate_limited', detail);
      throw new HttpError(502, 'upstream_error', detail);
    }
    const buf = await res.arrayBuffer();
    cache.set(body.sig, buf);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return audio(buf);
  } catch (e) {
    return errorReply(e);
  }
}

const audio = (buf) =>
  new Response(buf, { status: 200, headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=3600' } });
