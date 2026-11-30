// Preparación y comprobación de audio / micrófono.

/** Pide el permiso de micrófono (sin voz del tutor). 'ok' | 'denied' | 'none' | 'unknown' */
export async function requestMic() {
  if (!navigator.mediaDevices?.getUserMedia) return 'unknown';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'ok';
  } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'denied';
    if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') return 'none';
    return 'unknown';
  }
}

/**
 * Se llama desde un clic del usuario ("Empezar a hablar"):
 * "desbloquea" la voz del tutor en iOS/Safari y pide el permiso de micrófono.
 */
export async function prepareAudio() {
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    }
  } catch {
    /* nada */
  }
  return { mic: await requestMic() };
}

/** Estado del permiso SIN mostrar ningún aviso: 'granted' | 'denied' | 'prompt' | null (no disponible). */
export async function queryMicState() {
  try {
    if (navigator.permissions?.query) {
      const s = await navigator.permissions.query({ name: 'microphone' });
      return s.state;
    }
  } catch {
    /* Safari antiguo: no soporta la consulta */
  }
  return null;
}

/** Avisa cuando el usuario cambia el permiso en el navegador (p. ej. pulsa "Permitir"). */
export function watchMicPermission(cb) {
  let status;
  let off = () => {};
  try {
    navigator.permissions
      ?.query({ name: 'microphone' })
      .then((s) => {
        status = s;
        const handler = () => cb(s.state);
        s.addEventListener('change', handler);
        off = () => s.removeEventListener('change', handler);
      })
      .catch(() => {});
  } catch {
    /* nada */
  }
  return () => {
    off();
    status = null;
  };
}

/**
 * ¿El micro está realmente bloqueado o solo hace falta un toque del usuario?
 * 'denied' | 'granted' | 'unknown'
 */
export async function checkMicPermission() {
  const s = await queryMicState();
  if (s === 'denied') return 'denied';
  if (s === 'granted') return 'granted';
  const r = await requestMic();
  if (r === 'ok') return 'granted';
  if (r === 'denied' || r === 'none') return 'denied';
  return 'unknown';
}

export function detectEnv() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const firefox = /Firefox|FxiOS/i.test(ua);
  const safari = /^((?!chrome|crios|android|fxios|edg).)*safari/i.test(ua);
  return { ios, android, firefox, safari, mobile: ios || android };
}
