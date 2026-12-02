// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN CENTRAL DE SPEAKRUTA
// ─────────────────────────────────────────────────────────────

// URL de tu formulario de Formspree (variable de entorno VITE_FORMSPREE_URL).
// Si está vacía, los contactos solo se guardan en localStorage.
export const FORMSPREE_URL = (import.meta.env.VITE_FORMSPREE_URL || '').trim();

// Email de contacto que se muestra en la Política de Privacidad (opcional).
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || '').trim();

// Solo para probar: con VITE_UNLOCK_ALL=true se saltan el Plan Pro y se pueden
// encadenar sesiones ilimitadas. En producción déjalo sin definir.
export const UNLOCK_ALL = import.meta.env.VITE_UNLOCK_ALL === 'true';

export const PRO_PRICE = '7,99 €/mes';
export const PRO_SESSIONS = 30; // bono flexible de 30 sesiones al mes

export const KEYS = {
  contacts: 'speakruta:contacts',
  lastEmail: 'speakruta:last-email',
  theme: 'speakruta:theme',
  ratings: 'speakruta:ratings',
  freeUsed: 'speakruta:free-diagnosis-used', // respaldo local del candado de la prueba gratuita
};
