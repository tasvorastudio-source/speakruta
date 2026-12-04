import { FORMSPREE_URL, KEYS } from '../config';
import { DEMO } from './demo';
import { goalLabel } from './session';

// Cada contacto se guarda SIEMPRE en localStorage (respaldo) y, si hay URL de
// Formspree configurada, se envía además a tu formulario. Los que fallen
// (sin conexión, etc.) quedan con synced:false y se reintentan al abrir la app.

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.contacts) || '[]');
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEYS.contacts, JSON.stringify(list));
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

// Tipo de aviso que recibes en Formspree
const TIPO = {
  diagnostico: 'Diagnostico_Gratis',
  'acceso-anticipado': 'Interes_Plan_Pro_7_99',
  'interes-plan-pro': 'Interes_Plan_Pro_7_99',
  'compra-confirmada': 'INTENCION_COMPRA_CONFIRMADA',
  'plazas-agotadas': 'Lista_Espera_Prioritaria',
};

async function post(entry) {
  const payload = {
    tipo: TIPO[entry.source] || entry.source,
    origen: entry.source,
    canal: entry.channel,
    fecha: entry.createdAt,
    _subject: `SpeakRuta · ${entry.source}`,
    ...entry.extra,
  };
  // Formspree usa "email" como dirección de respuesta
  if (entry.channel === 'email') payload.email = entry.contact;
  else payload.whatsapp = entry.contact;

  const res = await fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

// ── Valoración del alumno (Evaluación Final): se envía en silencio y, si falla, se reintenta al abrir la app ──
function readRatings() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.ratings) || '[]');
  } catch {
    return [];
  }
}
const writeRatings = (list) => {
  try {
    localStorage.setItem(KEYS.ratings, JSON.stringify(list));
  } catch {
    /* nada */
  }
};
const postRating = async (r) =>
  (
    await fetch(FORMSPREE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ tipo: 'Valoracion_Alumno', _subject: 'SpeakRuta · Valoración del alumno', estrellas: r.stars, comentario: r.comment, objetivo: r.goal, sesion: r.session, fecha: r.at }),
    })
  ).ok;

export async function submitRating({ stars, comment, sessionNumber }) {
  if (DEMO) return;
  const r = { stars, comment: String(comment || '').trim().slice(0, 300), goal: goalLabel() || 'sin objetivo', session: sessionNumber, at: new Date().toISOString(), synced: false };
  const list = [...readRatings(), r];
  writeRatings(list);
  if (!FORMSPREE_URL) return;
  try {
    r.synced = await postRating(r);
  } catch {
    r.synced = false;
  }
  writeRatings(list);
}

async function flushRatings() {
  const list = readRatings();
  let changed = false;
  for (const r of list) {
    if (r.synced) continue;
    try {
      r.synced = await postRating(r);
      changed = changed || r.synced;
    } catch {
      break;
    }
  }
  if (changed) writeRatings(list);
}

export const isFormspreeConfigured = () => Boolean(FORMSPREE_URL);

/**
 * Guarda y envía un contacto.
 * @param {{source:'diagnostico'|'acceso-anticipado', channel:'email'|'whatsapp', contact:string, extra?:Record<string,string>}} p
 * @returns {Promise<{ok:boolean, synced:boolean}>}
 */
export async function submitContact({ source, channel, contact, extra = {} }) {
  if (DEMO) return { ok: true, synced: true }; // modo admin: no se guarda ni se envía nada
  const clean = contact.trim();
  const list = read();
  let entry = list.find((e) => e.source === source && e.contact.toLowerCase() === clean.toLowerCase());

  if (!entry) {
    entry = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      source,
      channel,
      contact: clean,
      extra,
      createdAt: new Date().toISOString(),
      synced: false,
    };
    list.push(entry);
    write(list);
  }

  if (!entry.synced && FORMSPREE_URL) {
    try {
      entry.synced = await post(entry);
    } catch {
      entry.synced = false;
    }
    write(list);
  }

  return { ok: true, synced: entry.synced };
}

/** Reintenta enviar los contactos pendientes (se llama al abrir la app). */
export async function flushPending() {
  if (DEMO) return;
  if (!FORMSPREE_URL) return;
  flushRatings();
  const list = read();
  let changed = false;
  for (const entry of list) {
    if (entry.synced) continue;
    try {
      entry.synced = await post(entry);
      changed = changed || entry.synced;
    } catch {
      break; // sin conexión: lo intentamos en la próxima visita
    }
  }
  if (changed) write(list);
}

/** Aviso silencioso al pulsar el Plan Pro (usa el email que dejó tras el diagnóstico, si lo hay). */
export function notifyProInterest() {
  try {
    const email = localStorage.getItem(KEYS.lastEmail);
    if (!email || !isValidEmail(email)) return;
    submitContact({ source: 'interes-plan-pro', channel: 'email', contact: email, extra: { plan: 'Pro 7,99 €/mes' } }).catch(() => {});
  } catch {
    /* nada */
  }
}

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isValidPhone = (v) => /^\+?[0-9][0-9\s-]{7,15}$/.test(v.trim());
