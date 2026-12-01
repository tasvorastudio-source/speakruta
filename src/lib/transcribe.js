import { getToken } from './session';
import { TutorError } from './tutorApi';

/** Envía el audio grabado a /api/transcribe (Groq Whisper). Devuelve { text, empty, confidence, ... }. */
export async function transcribeAudio(blob, mime, durationMs) {
  const ext = /mp4|m4a|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm';
  const fd = new FormData();
  fd.append('audio', blob, `turn.${ext}`);
  fd.append('durationMs', String(Math.round(durationMs)));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch('/api/transcribe', { method: 'POST', headers: { 'x-session-token': getToken() || '' }, body: fd, signal: ctrl.signal });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* sin JSON */
    }
    if (!res.ok || !data || data.error) throw new TutorError(data?.error || `http_${res.status}`, data?.detail || '');
    return data;
  } catch (e) {
    if (e instanceof TutorError) throw e;
    throw new TutorError(e.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}
