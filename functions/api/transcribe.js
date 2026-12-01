// POST /api/transcribe  (multipart: audio, durationMs)  → Groq Whisper (whisper-large-v3-turbo)
// Requiere el token de sesión (cabecera x-session-token). Variables: GROQ_API_KEY (obligatoria),
// WHISPER_MODEL y WHISPER_LANGUAGE (opcionales; por defecto idioma automático para admitir palabras en español).
import { HttpError, jsonReply, errorReply, assertSameOrigin } from '../../server/errors.js';
import { readToken } from '../../server/sign.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MAX_BYTES = 1_048_576; // 25 s de audio caben de sobra
const MIN_BYTES = 800;
const MAX_MS = 26000;

// Contexto para Whisper: hablante nativo de español que habla inglés y puede soltar palabras en español.
const PROMPT =
  'The speaker is a Spanish native learning English. They speak English with a Spanish accent and may say some Spanish words or expressions when they do not know the English. Transcribe exactly what is said: keep Spanish words in Spanish, keep hesitations like uh, um, eh, and keep grammar mistakes as spoken. Do not correct or translate.';

// Frases que Whisper inventa con silencio o ruido
const HALLUCINATIONS = new Set([
  'thank you', 'thanks', 'thank you for watching', 'thanks for watching', 'you', 'bye', 'okay', 'so',
  'gracias', 'gracias por ver el video', 'gracias por ver', 'subtitulos por la comunidad de amara org',
  'subtitulos realizados por la comunidad de amara org', 'suscribete', 'hasta la proxima',
]);
const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function extFor(type) {
  if (/mp4|m4a|aac/.test(type)) return 'm4a';
  if (/ogg/.test(type)) return 'ogg';
  if (/wav/.test(type)) return 'wav';
  if (/mpeg|mp3/.test(type)) return 'mp3';
  return 'webm';
}

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export function analyzeTranscript(data) {
  const segs = Array.isArray(data?.segments) ? data.segments : [];
  const noSpeech = mean(segs.map((s) => Number(s.no_speech_prob)).filter(Number.isFinite));
  const logprob = mean(segs.map((s) => Number(s.avg_logprob)).filter(Number.isFinite));
  const text = String(data?.text || '').trim();
  const duration = Number(data?.duration) || 0;
  const first = segs.length ? Number(segs[0].start) : null;
  const last = segs.length ? Number(segs[segs.length - 1].end) : null;

  const n = norm(text);
  const hallucinated =
    !n ||
    (HALLUCINATIONS.has(n) && (duration < 3 || (noSpeech ?? 0) > 0.3 || (logprob ?? 0) < -0.9)) ||
    ((noSpeech ?? 0) > 0.8 && (logprob ?? 0) < -0.8);

  return {
    text: hallucinated ? '' : text,
    empty: hallucinated,
    duration,
    noSpeechProb: noSpeech,
    avgLogprob: logprob,
    confidence: logprob == null ? null : Math.max(0, Math.min(1, Math.exp(logprob))),
    secondsBeforeSpeaking: first,
    speakingSeconds: first != null && last != null ? Math.max(0, last - first) : null,
    language: data?.language || null,
  };
}

export async function onRequestPost({ request, env }) {
  try {
    assertSameOrigin(request);
    if (!(await readToken(env, request.headers.get('x-session-token')))) throw new HttpError(401, 'session_required');
    const key = String(env.GROQ_API_KEY || '').trim();
    if (!key) throw new HttpError(500, 'missing_groq_key');

    if (parseInt(request.headers.get('content-length') || '0', 10) > MAX_BYTES + 8192) throw new HttpError(413, 'too_large');
    let form;
    try {
      form = await request.formData();
    } catch {
      throw new HttpError(400, 'bad_form');
    }
    const file = form.get('audio');
    if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') throw new HttpError(400, 'no_audio');
    if (file.size > MAX_BYTES) throw new HttpError(413, 'too_large');
    if (Number(form.get('durationMs') || 0) > MAX_MS) throw new HttpError(413, 'audio_too_long');
    const type = String(file.type || '').toLowerCase();
    if (type && !/^(audio|video)\//.test(type)) throw new HttpError(415, 'bad_type');
    if (file.size < MIN_BYTES) return jsonReply({ text: '', empty: true, reason: 'too_short' });

    const model = String(env.WHISPER_MODEL || '').trim() || 'whisper-large-v3-turbo';
    const language = String(env.WHISPER_LANGUAGE || '').trim();
    let lastDetail = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      const out = new FormData();
      out.append('file', file, `turn.${extFor(type)}`);
      out.append('model', model);
      out.append('response_format', 'verbose_json');
      out.append('temperature', '0');
      out.append('prompt', PROMPT);
      if (language) out.append('language', language);

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      let res;
      try {
        res = await fetch(GROQ_URL, { method: 'POST', signal: ctrl.signal, headers: { authorization: `Bearer ${key}` }, body: out });
      } catch {
        throw new HttpError(504, 'upstream_timeout', 'groq: sin respuesta (timeout o red)');
      } finally {
        clearTimeout(timer);
      }

      if (res.ok) return jsonReply(analyzeTranscript(await res.json().catch(() => ({}))));

      const raw = await res.text().catch(() => '');
      let msg = raw;
      try {
        msg = JSON.parse(raw)?.error?.message || raw;
      } catch {
        /* texto plano */
      }
      lastDetail = `groq ${model} HTTP ${res.status} ${String(msg).split(key).join('***').replace(/\s+/g, ' ').slice(0, 260)}`;
      if (res.status === 401 || res.status === 403) throw new HttpError(502, 'upstream_auth', lastDetail);
      if (res.status === 429) throw new HttpError(429, 'rate_limited', lastDetail);
      if (res.status < 500) break; // 4xx: no se arregla reintentando
      await new Promise((r) => setTimeout(r, 600));
    }
    throw new HttpError(502, 'transcribe_failed', lastDetail);
  } catch (e) {
    return errorReply(e);
  }
}
