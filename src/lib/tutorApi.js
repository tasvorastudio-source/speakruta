// Cliente de la Cloudflare Function /api/tutor (cerebro IA).
import { addSigs, getDeviceId, getGoal, getToken, setToken } from './session';
import { DEMO, demoTutor } from './demo';

export class TutorError extends Error {
  constructor(code, detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

// Qué token necesita cada acción (lesson_plan usa el de clase si existe y, si no, el del diagnóstico)
const KIND_OF = { diagnosis_turn: 'diag', diagnosis_result: 'diag', chat_turn: 'class', lesson_eval: 'class' };

export async function callTutor(action, payload = {}) {
  if (DEMO) return demoTutor(action, payload); // modo admin ?demo=1: datos de prueba, sin llamar a la IA
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 35000);
  try {
    const res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, goal: getGoal(), token: getToken(KIND_OF[action]), ...payload }),
      signal: ctrl.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* respuesta sin JSON */
    }
    if (!res.ok || !data || data.error) throw new TutorError(data?.error || `http_${res.status}`, data?.detail || '');
    addSigs(data._sigs);
    return data;
  } catch (e) {
    if (e instanceof TutorError) throw e;
    throw new TutorError(e.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

/** Abre una sesión (diagnóstico o clase): comprueba los topes y guarda el token firmado. */
export async function startSession(kind) {
  const r = await callTutor('session_start', { kind, device: getDeviceId(), token: undefined });
  setToken(kind, r.token);
  return r;
}

export function friendlyError(code) {
  switch (code) {
    case 'missing_api_key':
    case 'missing_groq_key':
    case 'missing_openai_key':
    case 'upstream_auth':
      return 'El tutor IA todavía no está configurado en este servidor.';
    case 'upstream_quota':
      return '¡Hemos llenado todas las plazas gratuitas de hoy por alta demanda! Déjanos tu email abajo para darte acceso prioritario.';
    case 'rate_limited':
      return 'Hay mucha gente hablando con el tutor ahora mismo. Espera unos segundos y reintenta.';
    case 'timeout':
    case 'upstream_timeout':
      return 'El tutor ha tardado demasiado en responder.';
    case 'network':
      return 'No hay conexión con el tutor. Revisa tu internet.';
    case 'limit_diagnosis':
      return 'Tu diagnóstico gratuito ya se ha usado en este dispositivo o red. Desbloquea el Plan Pro (30 sesiones al mes por 7,99 €/mes) para seguir practicando.';
    case 'limit_free_class':
      return 'Tu clase gratuita ya se ha usado en este dispositivo o red. Desbloquea el Plan Pro (30 sesiones al mes por 7,99 €/mes) para seguir.';
    case 'limit_classes_day':
      return 'Has llegado al máximo de sesiones de hoy. Vuelve mañana: así aprendes mejor.';
    case 'limit_classes_month':
      return 'Has usado tus 30 sesiones de este mes. Se renuevan el mes que viene.';
    case 'session_required':
    case 'session_wrong_kind':
      return 'Tu sesión ha caducado. Recarga la página para empezar de nuevo.';
    case 'bad_question':
      return 'Escribe tu duda con alguna palabra más.';
    case 'transcribe_failed':
      return 'No he podido procesar tu audio.';
    default:
      return 'El tutor no ha podido responder esta vez.';
  }
}
