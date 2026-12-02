import { useEffect, useRef, useState } from 'react';
import * as engine from '../lib/audioEngine';
import { transcribeAudio } from '../lib/transcribe';
import { browserSpeak, cancelBrowserSpeech } from './useSpeechSynthesis';
import { DEMO } from '../lib/demo';

// Margen entre cortar la voz del tutor y abrir el micro (el audio de iOS tarda en cambiar de reproducir a grabar)
const SETTLE_MS = 350;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Un turno de conversación "manos libres" con voz real:
 *   el tutor habla (voz neuronal) → 350 ms → se graba con detección de silencio → tras 1,8 s de pausa
 *   (o 25 s de tope) se envía a Groq Whisper → el texto llega a `onSubmit(texto, señales)`.
 *
 * phase: 'speaking' | 'listening' | 'transcribing' | 'sending' | 'idle'
 * Nunca se queda colgado: errores claros, reintento del audio y botones de rescate.
 */
export default function useVoiceTurn({ text, onSubmit }) {
  const [phase, setPhase] = useState('speaking');
  const [level, setLevel] = useState(0);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');
  const [held, setHeld] = useState(false); // en pausa mientras se escribe una duda

  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const aliveRef = useRef(true);
  const genRef = useRef(0); // cada acción nueva invalida los procesos asíncronos anteriores
  const recRef = useRef(null);
  const emptyRef = useRef(0);
  const pendingAudioRef = useRef(null); // audio ya grabado que falló al enviarse
  const lastLevelAt = useRef(0);
  const interruptedRef = useRef(false); // un 🔊 cortó la grabación: hay que reanudarla al acabar

  function abortRec() {
    const r = recRef.current;
    recRef.current = null;
    try {
      r?.abort();
    } catch {
      /* nada */
    }
  }

  function stopAll() {
    genRef.current += 1;
    abortRec();
    engine.stopSpeech();
    cancelBrowserSpeech();
  }

  async function speakTutor() {
    if (DEMO) {
      setPhase('idle'); // modo admin: sin voz ni micro
      return;
    }
    const my = ++genRef.current;
    abortRec();
    setError('');
    setPhase('speaking');
    try {
      const r = await engine.playSpeech(text);
      if (r === 'cancelled') return;
    } catch {
      if (my !== genRef.current) return;
      await browserSpeak(text, 'en-US'); // respaldo: voz del navegador
    }
    if (my !== genRef.current || !aliveRef.current) return;
    await sleep(SETTLE_MS);
    if (my !== genRef.current || !aliveRef.current) return;
    await listen(my);
  }

  async function listen(my) {
    if (DEMO) {
      setPhase('idle');
      return;
    }
    setError('');
    setHeard('');
    setLevel(0);
    setPhase('listening');
    let rec;
    try {
      rec = await engine.startRecording({
        silenceMs: 1800,
        noSpeechMs: 8000,
        maxMs: 25000,
        onLevel: (l) => {
          const now = performance.now();
          if (now - lastLevelAt.current > 80) {
            lastLevelAt.current = now;
            setLevel(Math.min(1, l * 6));
          }
        },
      });
    } catch (e) {
      if (my !== genRef.current || !aliveRef.current) return;
      setError(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : e?.name === 'NotFoundError' ? 'audio-capture' : 'start-failed');
      setPhase('idle');
      return;
    }
    recRef.current = rec;
    const res = await rec.result;
    if (recRef.current === rec) recRef.current = null;
    if (my !== genRef.current || !aliveRef.current) return;
    setLevel(0);
    if (res.reason === 'aborted') return;
    if (res.reason === 'hidden') {
      setPhase('idle');
      return;
    }
    if (res.reason === 'no-speech' || res.reason === 'too-short' || (res.voicedMs < 300 && res.reason !== 'max')) {
      await handleEmpty(my);
      return;
    }
    await sendAudio(res, my);
  }

  async function handleEmpty(my) {
    emptyRef.current += 1;
    if (emptyRef.current < 2) {
      await sleep(200);
      if (my === genRef.current && aliveRef.current) await listen(my); // un segundo intento automático
      return;
    }
    setError('no-speech');
    setPhase('idle');
  }

  async function sendAudio(res, my) {
    pendingAudioRef.current = res;
    setPhase('transcribing');
    try {
      const data = await transcribeAudio(res.blob, res.mime, res.durationMs);
      if (my !== genRef.current || !aliveRef.current) return;
      if (data.empty || !data.text) {
        pendingAudioRef.current = null;
        await handleEmpty(my);
        return;
      }
      pendingAudioRef.current = null;
      emptyRef.current = 0;
      setHeard(data.text);
      setPhase('sending');
      onSubmitRef.current(data.text, {
        confidence: data.confidence,
        secondsBeforeSpeaking: data.secondsBeforeSpeaking,
        speakingSeconds: data.speakingSeconds,
      });
    } catch (e) {
      if (my !== genRef.current || !aliveRef.current) return;
      setError(e?.code === 'session_required' || e?.code === 'session_wrong_kind' ? 'session-expired' : 'transcribe-failed');
      setPhase('idle');
    }
  }

  async function startListening() {
    // Se usa desde un toque del usuario o tras una ayuda: corta la voz y escucha ya
    const my = ++genRef.current;
    engine.stopSpeech();
    cancelBrowserSpeech();
    abortRec();
    emptyRef.current = 0;
    pendingAudioRef.current = null;
    setHeld(false);
    await listen(my);
  }

  useEffect(() => {
    aliveRef.current = true;
    speakTutor();
    const off = engine.onRecordingInterrupt((kind) => {
      if (!aliveRef.current) return;
      if (kind === 'interrupted') {
        interruptedRef.current = true;
        genRef.current += 1; // la grabación abortada no debe seguir su camino
        recRef.current = null;
        setLevel(0);
        setPhase('idle');
      } else if (kind === 'resume' && interruptedRef.current) {
        interruptedRef.current = false;
        startListening();
      }
    });
    return () => {
      aliveRef.current = false;
      off();
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    phase,
    level,
    heard,
    error,
    held,
    startListening,
    /** El alumno va a escribir una duda: se para el micro hasta que se resuelva */
    holdForDoubt: () => {
      genRef.current += 1;
      abortRec();
      engine.stopSpeech();
      cancelBrowserSpeech();
      interruptedRef.current = false;
      setError('');
      setHeard('');
      setLevel(0);
      setPhase('idle');
      setHeld(true);
    },
    /** Botón "Ya terminé": corta ahora y envía lo grabado */
    finishNow: () => recRef.current?.finishNow(),
    /** Enlace "Me interrumpieron": descarta lo grabado y vuelve a escuchar desde cero */
    restartTurn: async () => {
      // Descarta lo grabado y vuelve a reproducir la pregunta actual (blob en caché: sin coste) para escuchar desde cero
      genRef.current += 1;
      abortRec();
      engine.stopSpeech();
      cancelBrowserSpeech();
      emptyRef.current = 0;
      pendingAudioRef.current = null;
      interruptedRef.current = false;
      setError('');
      setHeard('');
      await sleep(150);
      if (aliveRef.current) await speakTutor();
    },
    retry: () => {
      if (pendingAudioRef.current) {
        const my = ++genRef.current;
        return sendAudio(pendingAudioRef.current, my); // reenvía el mismo audio
      }
      return startListening();
    },
    skipSpeech: startListening,
    replay: speakTutor,
    onHelp: () => {
      if (phase === 'speaking') startListening();
    },
    toIdle: () => {
      stopAll();
      setError('');
      setPhase('idle');
    },
    stopAll,
  };
}
