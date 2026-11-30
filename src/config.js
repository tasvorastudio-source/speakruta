// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN CENTRAL DE SPEAKRUTA
// ─────────────────────────────────────────────────────────────

// URL de tu formulario de Formspree. Se lee de la variable de entorno
// VITE_FORMSPREE_URL (ver .env.example y README.md).
// Ejemplo: https://formspree.io/f/abcdwxyz
// Si está vacía, los contactos solo se guardan en localStorage.
export const FORMSPREE_URL = (import.meta.env.VITE_FORMSPREE_URL || '').trim();

export const PRO_PRICE = '5,99 €/mes';

export const KEYS = {
  contacts: 'speakruta:contacts',
  lastEmail: 'speakruta:last-email',
  theme: 'speakruta:theme',
};
