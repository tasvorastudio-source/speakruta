// Motor de audio de SpeakRuta (reemplaza a la Web Speech API):
//  - UN solo micrófono abierto durante toda la sesión (sin pedir permiso en cada turno, sin gestos extra en iOS)
//  - MediaRecorder: webm/opus en Chrome/Edge/Firefox y mp4/AAC en Safari/iOS (se elige el primer formato soportado)
//  - Detección de silencio real con AnalyserNode: corta a los 1,8 s de pausa, o a los 25 s como tope
//  - Voz neuronal (OpenAI tts-1 vía /api/speak) con caché y tope de caracteres por clase
import { createVad } from './vad';
import { getToken, sigFor } from './session';

const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;

export const supportsRecording =
  typeof window !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && AC);

export function pickMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const m of MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* siguiente */
    }
  }
  return '';
}

// WAV mudo mínimo para "desbloquear" la reproducción en iOS dentro del primer toque
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==';

let ctx = null;
let stream = null;
let analyser = null;
let source = null;
let audioEl = null;
let mime = '';

async function openStream() {
  if (stream && stream.getAudioTracks().some((t) => t.readyState === 'live')) return;
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  try {
    source?.disconnect();
  } catch {
    /* nada */
  }
  source = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser); // no se conecta a los altavoces: solo se mide
  mime = pickMime();
}

/**
 * Debe llamarse desde un toque del usuario ("Empezar a hablar"): desbloquea el audio, reanuda el
 * AudioContext y abre el micro una vez. Devuelve 'ok' | 'denied' | 'none' | 'unsupported'.
 */
export async function initAudio() {
  if (!supportsRecording) return 'unsupported';
  try {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.setAttribute('playsinline', '');
      audioEl.preload = 'auto';
    }
    try {
      audioEl.src = SILENT_WAV;
      await audioEl.play();
      audioEl.pause();
    } catch {
      /* el desbloqueo puede fallar sin romper nada */
    }
    try {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u); // desbloquea también la voz de respaldo
      }
    } catch {
      /* nada */
    }
    if (!ctx) ctx = new AC();
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    await openStream();
    return 'ok';
  } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'denied';
    return 'none'; // NotFound, NotReadable (otra app usa el micro), Overconstrained…
  }
}

async function ensureLive() {
  if (!ctx || !audioEl) throw Object.assign(new Error('engine-not-ready'), { name: 'NotReadyError' });
  if (ctx.state !== 'running') await ctx.resume().catch(() => {});
  await openStream(); // reabre solo si el micro se cortó (llamada, auriculares…)
}

// ───────────────────────── Grabación + silencio ─────────────────────────
function rmsOf(buf) {
  if (analyser.getFloatTimeDomainData) {
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.sqrt(sum / buf.length);
  }
  const bytes = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(bytes);
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) {
    const v = (bytes[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / bytes.length);
}

/**
 * Empieza a grabar un turno. Devuelve { result, finishNow, abort }.
 * result → { reason, voicedMs, blob, mime, durationMs }
 *   reason: 'silence' | 'max' | 'manual' | 'no-speech' | 'too-short' | 'hidden' | 'aborted'
 */
export async function startRecording({ onLevel, silenceMs = 1800, noSpeechMs = 8000, maxMs = 25000 } = {}) {
  await ensureLive();
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  const vad = createVad({ silenceMs, noSpeechMs, maxMs });
  const buf = new Float32Array(analyser.fftSize);
  const t0 = performance.now();
  let done = false;
  let resolveResult;
  const result = new Promise((r) => {
    resolveResult = r;
  });
  let tick = null;

  const onVis = () => {
    if (document.hidden) finish('hidden', 0);
  };

  function finish(reason, voicedMs) {
    if (done) return;
    done = true;
    clearInterval(tick);
    document.removeEventListener('visibilitychange', onVis);
    const finalize = () => {
      const type = rec.mimeType || mime || 'audio/webm';
      const discard = reason === 'aborted' || reason === 'hidden';
      resolveResult({ reason, voicedMs, blob: discard ? null : new Blob(chunks, { type }), mime: type, durationMs: performance.now() - t0 });
    };
    if (rec.state === 'inactive') finalize();
    else {
      rec.onstop = finalize;
      try {
        rec.stop();
      } catch {
        finalize();
      }
    }
  }

  tick = setInterval(() => {
    const level = rmsOf(buf);
    onLevel?.(level);
    const ev = vad.push(level, performance.now() - t0);
    if (ev) finish(ev.reason, ev.voicedMs);
  }, 50);
  document.addEventListener('visibilitychange', onVis);
  rec.start();

  return { result, finishNow: () => finish('manual', vad.state.voicedMs), abort: () => finish('aborted', 0) };
}

// ───────────────────────── Voz neuronal ─────────────────────────
const blobCache = new Map(); // texto → Blob (repetir una frase no vuelve a costar)
const CLASS_TTS_CAP = 3200; // tope de caracteres de voz nueva por clase
let ttsChars = 0;
let playGen = 0;
let finishPlay = null;

export const resetTtsBudget = () => {
  ttsChars = 0;
};

async function fetchSpeech(text, sig, token) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-session-token': token },
      body: JSON.stringify({ text, sig }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`speak-${res.status}`);
    const blob = await res.blob();
    if (!blob.size) throw new Error('speak-empty');
    return blob;
  } finally {
    clearTimeout(timer);
  }
}

/** Reproduce con la voz neuronal. Lanza error si no se puede (el llamador usa la voz del navegador). */
export async function playSpeech(text) {
  const sig = sigFor(text);
  const token = getToken();
  if (!audioEl) throw new Error('engine-not-ready');
  if (!sig || !token) throw new Error('not-signed');
  const my = ++playGen;
  let blob = blobCache.get(text);
  if (!blob) {
    if (ttsChars + text.length > CLASS_TTS_CAP) throw new Error('tts-cap');
    blob = await fetchSpeech(text, sig, token);
    ttsChars += text.length;
    blobCache.set(text, blob);
    if (blobCache.size > 80) blobCache.delete(blobCache.keys().next().value);
  }
  if (my !== playGen) return 'cancelled';
  const url = URL.createObjectURL(blob);
  try {
    audioEl.src = url;
    return await new Promise((resolve, reject) => {
      finishPlay = () => resolve('cancelled');
      audioEl.onended = () => resolve('ended');
      audioEl.onerror = () => reject(new Error('audio-error'));
      audioEl.play().catch(reject);
    });
  } finally {
    URL.revokeObjectURL(url);
    finishPlay = null;
  }
}

export function stopSpeech() {
  playGen += 1;
  try {
    audioEl?.pause();
  } catch {
    /* nada */
  }
  finishPlay?.();
}

export const engineReady = () => Boolean(ctx && audioEl);
