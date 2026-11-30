import { FORMSPREE_URL, KEYS } from '../config';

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

async function post(entry) {
  const payload = {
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

export const isFormspreeConfigured = () => Boolean(FORMSPREE_URL);

/**
 * Guarda y envía un contacto.
 * @param {{source:'diagnostico'|'acceso-anticipado', channel:'email'|'whatsapp', contact:string, extra?:Record<string,string>}} p
 * @returns {Promise<{ok:boolean, synced:boolean, position:number}>}
 */
export async function submitContact({ source, channel, contact, extra = {} }) {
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

  const position = list.filter((e) => e.source === source).findIndex((e) => e.id === entry.id) + 1;
  return { ok: true, synced: entry.synced, position };
}

/** Reintenta enviar los contactos pendientes (se llama al abrir la app). */
export async function flushPending() {
  if (!FORMSPREE_URL) return;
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

export function getWaitlistCount() {
  return read().filter((e) => e.source === 'acceso-anticipado').length;
}

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isValidPhone = (v) => /^\+?[0-9][0-9\s-]{7,15}$/.test(v.trim());
