// Preparación de audio. Se llama desde un clic del usuario ("Empezar a hablar"):
// - "desbloquea" la voz del tutor en iOS/Safari
// - pide el permiso de micrófono de forma explícita para poder avisar si está bloqueado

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

  if (!navigator.mediaDevices?.getUserMedia) return { mic: 'unknown' };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return { mic: 'ok' };
  } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return { mic: 'denied' };
    if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') return { mic: 'none' };
    return { mic: 'unknown' };
  }
}

export function detectEnv() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const firefox = /Firefox|FxiOS/i.test(ua);
  const safari = /^((?!chrome|crios|android|fxios|edg).)*safari/i.test(ua);
  return { ios, android, firefox, safari, mobile: ios || android };
}
