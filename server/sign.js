// Firmas HMAC-SHA256 (Web Crypto) para: tokens de sesión y textos autorizados para la voz (/api/speak).
// Secreto: SIGNING_SECRET si existe; si no, se deriva de una de tus claves de API (nunca sale del servidor).
import { HttpError } from './errors.js';

const enc = new TextEncoder();

export function b64u(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uToBytes(str) {
  const b = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const strToB64u = (s) => b64u(enc.encode(s));
const b64uToStr = (s) => new TextDecoder().decode(b64uToBytes(s));

function secretOf(env) {
  return String(env.SIGNING_SECRET || env.OPENAI_API_KEY || env.GROQ_API_KEY || env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY || '').trim();
}

async function hmac(env, msg) {
  const secret = secretOf(env);
  if (!secret) throw new HttpError(500, 'missing_api_key', 'No hay ninguna clave configurada para firmar sesiones');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg))));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function sha256Hex(str) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// ── tokens de sesión ({k:'diag'|'class', d:<hash dispositivo>, exp:<segundos unix>}) ──
export async function issueToken(env, payload) {
  const body = strToB64u(JSON.stringify(payload));
  return `${body}.${await hmac(env, `t.${body}`)}`;
}

export async function readToken(env, token) {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  if (!safeEqual(sig, await hmac(env, `t.${body}`))) return null;
  try {
    const p = JSON.parse(b64uToStr(body));
    return p && typeof p.exp === 'number' && p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

// ── textos autorizados para hablar: solo se pueden pronunciar frases generadas por /api/tutor ──
export const signText = (env, text, voice) => hmac(env, `s.${voice}.${text}`);
export async function verifyText(env, text, voice, sig) {
  return typeof sig === 'string' && safeEqual(sig, await hmac(env, `s.${voice}.${text}`));
}

/** Voz de OpenAI TTS (variable opcional TTS_VOICE; por defecto nova). */
export const ttsVoice = (env) => String(env.TTS_VOICE || '').trim() || 'nova';
