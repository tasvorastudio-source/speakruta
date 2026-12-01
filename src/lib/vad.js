// Detección de voz/silencio por energía (RMS). Lógica pura para poder probarla sin navegador.
// push(level, t) recibe el volumen (0..1) y los ms desde que empezó la grabación y devuelve
// null o { type:'end', reason, voicedMs } cuando hay que cortar.
//   reason: 'silence' (pausa tras hablar) | 'max' (tope) | 'no-speech' | 'too-short' (ruido/click)

export function createVad({ silenceMs = 1800, noSpeechMs = 8000, maxMs = 25000, calibMs = 400, minSpeechMs = 400 } = {}) {
  const calib = [];
  let floor = null;
  let speechStartAt = null;
  let lastVoiceAt = null;
  let voicedMs = 0;
  let prevT = null;

  const percentile = (arr, p) => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(s.length * p))];
  };
  const thresholdOf = (f) => Math.max(0.02, f * 3 + 0.01);

  return {
    push(level, t) {
      const dt = prevT == null ? 0 : Math.max(0, t - prevT);
      prevT = t;
      // Los primeros ms miden el ruido de fondo de la habitación (umbral relativo, no fijo)
      if (t < calibMs) {
        calib.push(level);
        return null;
      }
      if (floor == null) floor = Math.min(0.03, Math.max(0.004, calib.length ? percentile(calib, 0.2) : 0.01));
      if (level > thresholdOf(floor)) {
        if (speechStartAt == null) speechStartAt = t;
        lastVoiceAt = t;
        voicedMs += dt;
      }
      if (t >= maxMs) return { type: 'end', reason: 'max', voicedMs };
      if (speechStartAt == null) return t >= noSpeechMs ? { type: 'end', reason: 'no-speech', voicedMs: 0 } : null;
      if (t - lastVoiceAt >= silenceMs) return { type: 'end', reason: voicedMs >= minSpeechMs ? 'silence' : 'too-short', voicedMs };
      return null;
    },
    get state() {
      return { floor, speaking: speechStartAt != null, voicedMs, threshold: floor == null ? null : thresholdOf(floor) };
    },
  };
}
