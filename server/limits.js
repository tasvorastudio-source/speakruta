// Candados de uso. Los topes diarios/mensuales usan un KV opcional (binding `LIMITS`).
// Sin ese KV los topes por token, tamaño y texto firmado siguen activos, pero los contadores diarios NO.
import { HttpError } from './errors.js';
import { sha256Hex } from './sign.js';

const num = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : d;
};

export function limitsFromEnv(env) {
  return {
    // Prueba gratuita: 1 diagnóstico y 1 clase de por vida por dispositivo Y por IP (se consumen al EMPEZAR).
    // Con FREE_TRIAL_LOCK=off (solo pruebas) se desactiva este candado.
    freeDiagPerDevice: num(env.FREE_DIAGNOSES_PER_DEVICE, 1),
    freeDiagPerIp: num(env.FREE_DIAGNOSES_PER_IP, 1),
    freeClassesPerDevice: num(env.FREE_CLASSES_PER_DEVICE, 1),
    freeClassesPerIp: num(env.FREE_CLASSES_PER_IP, 1),
    trialLock: String(env.FREE_TRIAL_LOCK || '').toLowerCase() !== 'off',
    classesPerDay: num(env.CLASSES_PER_DAY, 5), // bono flexible: lo que manda es el tope mensual
    classesPerMonth: num(env.CLASSES_PER_MONTH, 30), // bono flexible de 30 sesiones al mes
  };
}

async function bump(kv, key, max, code, ttl) {
  const current = parseInt((await kv.get(key)) || '0', 10) || 0;
  if (current >= max) throw new HttpError(429, code);
  return () => kv.put(key, String(current + 1), { expirationTtl: ttl });
}

/**
 * Comprueba y cuenta un inicio de diagnóstico o de clase. Solo guarda hashes (nunca la IP ni el id en claro).
 * Devuelve {enforced:boolean}.
 */
export async function checkAndCount(env, { kind, device, ip }) {
  const kv = env.LIMITS;
  if (!kv || typeof kv.get !== 'function') return { enforced: false };
  const L = limitsFromEnv(env);
  const day = new Date().toISOString().slice(0, 10);
  const month = day.slice(0, 7);
  const d = (await sha256Hex(`dev:${device}`)).slice(0, 16);
  const i = (await sha256Hex(`ip:${ip || 'unknown'}`)).slice(0, 16);
  const writes = [];

  const FOREVER = 60 * 60 * 24 * 400; // ~13 meses
  if (kind === 'diag') {
    if (L.trialLock) {
      writes.push(await bump(kv, `free:diag:d:${d}`, L.freeDiagPerDevice, 'limit_diagnosis', FOREVER));
      writes.push(await bump(kv, `free:diag:i:${i}`, L.freeDiagPerIp, 'limit_diagnosis', FOREVER));
    }
  } else {
    if (L.trialLock) {
      writes.push(await bump(kv, `free:class:d:${d}`, L.freeClassesPerDevice, 'limit_free_class', FOREVER));
      writes.push(await bump(kv, `free:class:i:${i}`, L.freeClassesPerIp, 'limit_free_class', FOREVER));
    }
    writes.push(await bump(kv, `class:d:${day}:${d}`, L.classesPerDay, 'limit_classes_day', 172800));
    writes.push(await bump(kv, `class:m:${month}:${d}`, L.classesPerMonth, 'limit_classes_month', 3024000));
  }
  await Promise.all(writes.map((w) => w()));
  return { enforced: true };
}
