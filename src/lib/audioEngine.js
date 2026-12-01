// Motor de audio de SpeakRuta (reemplaza a la Web Speech API):
//  - UN solo micrófono abierto durante toda la sesión (sin pedir permiso en cada turno, sin gestos extra en iOS)
//  - MediaRecorder: webm/opus en Chrome/Edge/Firefox y mp4/AAC en Safari/iOS (se elige el primer formato soportado)
//  - Detección de silencio real con AnalyserNode: corta a los 1,8 s de pausa, o a los 25 s como tope
//  - Voz neuronal (OpenAI tts-1 vía /api/speak) con caché y tope de caracteres por clase
import { createVad } from './vad';
import { queryMicState } from './audio';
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Rechaza con TimeoutError si `promise` no responde a tiempo (Safari/Chrome pueden quedarse esperando hardware). */
export function withTimeout(promise, ms) {
  let timer;
  const t = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { name: 'TimeoutError' })), ms);
  });
  return Promise.race([promise, t]).finally(() => clearTimeout(timer));
}

const MIC_CONSTRAINTS = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };

function attach(newStream) {
  stream = newStream;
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

const streamIsLive = () => Boolean(stream && stream.getAudioTracks().some((t) => t.readyState === 'live'));

/**
 * Pide el micro SIN quedarse colgado:
 *  - si el permiso ya está concedido, el hardware debe responder en 3 s (si no, TimeoutError);
 *  - si falta el permiso, el navegador espera a la persona: a los 3 s se avisa (onSlow) y se da hasta 25 s.
 * Si el micro llega tarde, ya abandonado, se libera para que no quede encendido.
 */
async function acquireStream({ onSlow } = {}) {
  const gum = navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS); // se lanza ya, dentro del toque
  let abandoned = false;
  gum.then((s) => abandoned && s.getTracks().forEach((t) => t.stop())).catch(() => {});
  const state = await Promise.race([queryMicState(), sleep(250).then(() => null)]).catch(() => null);
  const hardMs = state === 'granted' ? 3000 : 25000;
  const slow = setTimeout(() => onSlow?.(state === 'granted' ? 'hardware' : 'permission'), 3000);
  try {
    return await withTimeout(gum, hardMs);
  } catch (e) {
    abandoned = true;
    throw e;
  } finally {
    clearTimeout(slow);
  }
}

async function openStream(opts) {
  if (streamIsLive()) return;
  attach(await acquireStream(opts));
}

/**
 * Debe llamarse desde un toque del usuario ("Empezar a hablar"). Hace TODO en paralelo (desbloquear audio,
 * reanudar el AudioContext y pedir el micro) con tiempos de seguridad, para no bloquear el arranque.
 * Devuelve 'ok' | 'denied' | 'none' | 'timeout' | 'unsupported'.
 */
export async function initAudio({ onSlow } = {}) {
  if (!supportsRecording) return 'unsupported';
  try {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.setAttribute('playsinline', '');
      audioEl.preload = 'auto';
    }
    if (!ctx) ctx = new AC();

    // 1) el micro, lo primero y sin esperar a nada (es lo único que necesita el gesto sí o sí)
    const micP = streamIsLive() ? Promise.resolve() : openStream({ onSlow });

    // 2) en paralelo: desbloquear la reproducción (iOS) y reanudar el AudioContext, con 1,5 s / 3 s máximo
    const unlock = (async () => {
      try {
        audioEl.src = SILENT_WAV;
        await audioEl.play();
        audioEl.pause();
      } catch {
        /* el desbloqueo puede fallar sin romper nada */
      }
    })();
    try {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u); // desbloquea también la voz de respaldo
      }
    } catch {
      /* nada */
    }
    const resume = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
    const [, , mic] = await Promise.allSettled([withTimeout(unlock, 1500), withTimeout(resume, 3000), micP]);
    if (mic.status === 'rejected') throw mic.reason;
    return 'ok';
  } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'denied';
    if (e?.name === 'TimeoutError') return 'timeout';
    return 'none'; // NotFound, NotReadable (otra app usa el micro), Overconstrained…
  }
}

async function ensureLive() {
  if (!ctx || !audioEl) throw Object.assign(new Error('engine-not-ready'), { name: 'NotReadyError' });
  if (ctx.state !== 'running') await withTimeout(ctx.resume(), 3000).catch(() => {});
  await openStream(); // reabre solo si el micro se cortó (llamada, auriculares…), con tiempo máximo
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
    if (activeRec && activeRec.result === result) activeRec = null;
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

  const handle = {
    result,
    finishNow: () => finish('manual', vad.state.voicedMs),
    abort: () => finish('aborted', 0),
  };
  activeRec = handle;

  tick = setInterval(() => {
    const level = rmsOf(buf);
    onLevel?.(level);
    const ev = vad.push(level, performance.now() - t0);
    if (ev) finish(ev.reason, ev.voicedMs);
  }, 50);
  document.addEventListener('visibilitychange', onVis);
  rec.start();

  return handle;
}

// ── Coordinación voz ↔ micro: si suena un 🔊 mientras se graba, se pausa la grabación (si no, el micro
//    grabaría la voz del propio tutor como si fuera tu respuesta) y se reanuda al terminar. ──
let activeRec = null;
const interruptListeners = new Set();
export const onRecordingInterrupt = (cb) => {
  interruptListeners.add(cb);
  return () => interruptListeners.delete(cb);
};
/** Devuelve true si había una grabación en curso y la ha descartado. */
export function interruptRecording() {
  if (!activeRec) return false;
  const r = activeRec;
  activeRec = null;
  r.abort();
  interruptListeners.forEach((cb) => cb('interrupted'));
  return true;
}
export const resumeAfterInterrupt = () => interruptListeners.forEach((cb) => cb('resume'));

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
      // Si el navegador nunca dispara "ended" (típico de iOS con el audio bloqueado) no se queda colgado
      const watchdog = setTimeout(() => resolve('ended'), 25000);
      finishPlay = () => {
        clearTimeout(watchdog);
        resolve('cancelled');
      };
      audioEl.onended = () => {
        clearTimeout(watchdog);
        resolve('ended');
      };
      audioEl.onerror = () => {
        clearTimeout(watchdog);
        reject(new Error('audio-error'));
      };
      audioEl.play().catch((e) => {
        clearTimeout(watchdog);
        reject(e);
      });
    });
  } finally {
    URL.revokeObjectURL(url);
    finishPlay = null;
  }
}

/** Descarga y guarda el audio de una frase firmada sin reproducirla (ahorra espera al empezar a hablar). */
export async function prefetchSpeech(text) {
  try {
    const sig = sigFor(text);
    const token = getToken();
    if (!sig || !token || blobCache.has(text) || ttsChars + text.length > CLASS_TTS_CAP) return;
    const blob = await fetchSpeech(text, sig, token);
    ttsChars += text.length;
    blobCache.set(text, blob);
  } catch {
    /* si falla, se descargará al reproducir (o se usará la voz del navegador) */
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
