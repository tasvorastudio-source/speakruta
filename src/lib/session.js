// Estado de sesión del cliente: id de dispositivo, tokens firmados, firmas de voz y objetivo del alumno.

export const GOALS = [
  { id: 'work', emoji: '💼', title: 'Trabajo y Entrevistas', desc: 'Defender tu CV, reuniones y empleo' },
  { id: 'travel', emoji: '✈️', title: 'Viajar y Vivir Fuera', desc: 'Aeropuertos, piso, trámites y día a día' },
  { id: 'fluency', emoji: '🗣️', title: 'Conversación y Fluidez Real', desc: 'Dejar de traducir mentalmente y soltarte al hablar' },
];

const DEVICE_KEY = 'speakruta:device';
const GOAL_KEY = 'speakruta:goal';
const CONSENT_KEY = 'speakruta:audio-consent';

const uuid = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 8)}`;

export function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = uuid();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return uuid(); // sin almacenamiento: id efímero
  }
}

// ── tokens de sesión ──
const tokens = { diag: null, class: null };
export const setToken = (kind, token) => {
  tokens[kind] = token;
};
/** Sin `kind` devuelve el de clase si existe y, si no, el del diagnóstico. */
export const getToken = (kind) => (kind ? tokens[kind] : tokens.class || tokens.diag);

// ── firmas de voz: solo se puede pronunciar con la voz neuronal el texto que firmó el servidor ──
const sigs = new Map();
export function addSigs(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const [text, sig] of Object.entries(obj)) sigs.set(text, sig);
  while (sigs.size > 400) sigs.delete(sigs.keys().next().value);
}
export const sigFor = (text) => sigs.get(text) || null;

// ── objetivo ──
let goal = { id: null, custom: '' };
try {
  const saved = JSON.parse(localStorage.getItem(GOAL_KEY) || 'null');
  if (saved && GOALS.some((g) => g.id === saved.id)) goal = { id: saved.id, custom: String(saved.custom || '').slice(0, 120) };
} catch {
  /* nada */
}
export function setGoal(next) {
  goal = { id: next.id, custom: String(next.custom || '').slice(0, 120) };
  try {
    localStorage.setItem(GOAL_KEY, JSON.stringify(goal));
  } catch {
    /* nada */
  }
}
export const getGoal = () => goal;
export function goalLabel() {
  const g = GOALS.find((x) => x.id === goal.id);
  return g ? `${g.title}${goal.custom ? ` (${goal.custom})` : ''}` : '';
}

// ── consentimiento de audio (RGPD) ──
export function hasAudioConsent() {
  try {
    return Boolean(localStorage.getItem(CONSENT_KEY));
  } catch {
    return false;
  }
}
export function saveAudioConsent() {
  try {
    localStorage.setItem(CONSENT_KEY, new Date().toISOString());
  } catch {
    /* nada */
  }
}

// ── dudas escritas (solo desde «No entiendo / Ver en español»): tope por clase para no abusar ──
export const MAX_DOUBTS = 6;
let doubts = 0;
export const resetDoubts = () => {
  doubts = 0;
};
export const doubtsLeft = () => Math.max(0, MAX_DOUBTS - doubts);
export const useDoubt = () => {
  doubts += 1;
};
