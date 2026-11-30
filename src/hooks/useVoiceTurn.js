import { useEffect, useRef, useState } from 'react';
import { detectEnv } from '../lib/audio';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

export const supportsRecognition = Boolean(SR);

// Margen entre cortar la voz del tutor y abrir el micro. En Safari/iOS el audio del sistema
// tarda en cambiar de "reproducir" a "grabar": sin esta espera el micro arranca mudo.
const SETTLE_MS = 350;
const START_WATCHDOG_MS = 4000;

/**
 * Un turno de conversación "manos libres":
 *   el tutor habla → se cancela del todo la síntesis → espera 350 ms → se abre el micro
 *   → tras una pausa de `silenceMs` se envía lo dicho (con señales reales de habla).
 *
 * phase: 'speaking' | 'listening' | 'sending' | 'idle'
 * Nunca se queda colgado: hay vigilancia de arranque, reinicio automático y errores claros.
 */
export default function useVoiceTurn({ text, silenceMs = 1800, lang = 'en-US', onSubmit }) {
  const [phase, setPhase] = useState('speaking');
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');

  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;

  const aliveRef = useRef(true);
  const activeRef = useRef(false); // ¿queremos estar escuchando?
  const recRef = useRef(null);
  const finalsRef = useRef('');
  const confsRef = useRef([]);
  const instRef = useRef({ final: '', interim: '', confs: [] });
  const timerRef = useRef(null);
  const startTimerRef = useRef(null);
  const watchRef = useRef(null);
  const emptyRef = useRef(0);
  const submittedRef = useRef(false);
  const speakGenRef = useRef(0);
  const speakTimerRef = useRef(null);
  const listenStartRef = useRef(null);
  const firstAtRef = useRef(null);
  const lastAtRef = useRef(null);

  const combined = () =>
    `${finalsRef.current} ${instRef.current.final} ${instRef.current.interim}`.replace(/\s+/g, ' ').trim();

  function clearTimer() {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
  function armTimer() {
    clearTimer();
    if (combined()) timerRef.current = setTimeout(finish, silenceMs);
  }
  function killRec() {
    clearTimeout(watchRef.current);
    const r = recRef.current;
    recRef.current = null;
    if (!r) return;
    r.onresult = r.onerror = r.onend = r.onstart = null;
    try {
      r.abort();
    } catch {
      /* nada */
    }
  }

  function signals() {
    const all = [...confsRef.current, ...instRef.current.confs].filter((c) => c > 0);
    return {
      confidence: all.length ? all.reduce((a, b) => a + b, 0) / all.length : null,
      secondsBeforeSpeaking:
        listenStartRef.current && firstAtRef.current ? Math.max(0, (firstAtRef.current - listenStartRef.current) / 1000) : null,
      speakingSeconds: firstAtRef.current && lastAtRef.current ? Math.max(0, (lastAtRef.current - firstAtRef.current) / 1000) : null,
    };
  }

  function finish() {
    if (!activeRef.current) return;
    const t = combined();
    const meta = signals();
    activeRef.current = false;
    clearTimer();
    clearTimeout(startTimerRef.current);
    killRec();
    if (!aliveRef.current) return;
    if (t) {
      submittedRef.current = true;
      setHeard(t);
      setPhase('sending');
      onSubmitRef.current(t, meta);
    } else {
      setPhase('idle');
    }
  }

  function fail(code) {
    activeRef.current = false;
    clearTimer();
    clearTimeout(startTimerRef.current);
    killRec();
    setError(code);
    setPhase('idle');
  }

  function restart() {
    const env = detectEnv();
    setTimeout(
      () => {
        if (activeRef.current && aliveRef.current) startRec();
      },
      env.safari || env.ios ? SETTLE_MS : 150,
    );
  }

  function startRec() {
    if (!SR) {
      fail('unsupported');
      return;
    }
    killRec();
    instRef.current = { final: '', interim: '', confs: [] };
    const rec = new SR();
    rec.lang = lang;
    // En móviles el modo continuo es poco fiable (duplicados / cortes): se usa reinicio automático.
    rec.continuous = !detectEnv().mobile;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let started = false;
    const markStarted = () => {
      if (started) return;
      started = true;
      clearTimeout(watchRef.current);
      if (listenStartRef.current == null) listenStartRef.current = Date.now();
    };

    rec.onstart = markStarted;
    rec.onresult = (e) => {
      markStarted();
      let f = '';
      let i = '';
      const confs = [];
      for (let k = 0; k < e.results.length; k++) {
        const r = e.results[k];
        if (r.isFinal) {
          f += `${r[0].transcript} `;
          if (r[0].confidence > 0) confs.push(r[0].confidence);
        } else i += r[0].transcript;
      }
      const now = Date.now();
      if (firstAtRef.current == null) firstAtRef.current = now;
      lastAtRef.current = now;
      instRef.current = { final: f, interim: i, confs };
      emptyRef.current = 0;
      setHeard(combined());
      armTimer();
    };
    rec.onerror = (e) => {
      const code = e?.error;
      if (code === 'aborted' || code === 'no-speech') return; // no-speech se gestiona en onend
      fail(code || 'error');
    };
    rec.onend = () => {
      if (!activeRef.current || recRef.current !== rec) return;
      finalsRef.current = combined();
      confsRef.current = [...confsRef.current, ...instRef.current.confs];
      instRef.current = { final: '', interim: '', confs: [] };
      if (finalsRef.current) {
        // Había voz: si la pausa aún no ha vencido seguimos escuchando; si ya venció, se envía.
        if (timerRef.current) restart();
        else finish();
      } else {
        emptyRef.current += 1;
        if (emptyRef.current < 3) restart();
        else fail('no-speech');
      }
    };

    recRef.current = rec;
    try {
      rec.start();
      // Si el navegador nunca confirma el arranque (típico de Safari sin permiso/gesto), no nos colgamos.
      watchRef.current = setTimeout(() => {
        if (recRef.current === rec && !started) fail('start-failed');
      }, START_WATCHDOG_MS);
    } catch {
      fail('start-failed');
    }
  }

  function startListening(immediate = false) {
    if (!aliveRef.current) return;
    const wasSpeaking = Boolean(synth && (synth.speaking || synth.pending));
    cancelSpeech();
    clearTimeout(startTimerRef.current);
    clearTimer();
    killRec();
    setError('');
    finalsRef.current = '';
    confsRef.current = [];
    emptyRef.current = 0;
    submittedRef.current = false;
    firstAtRef.current = null;
    lastAtRef.current = null;
    listenStartRef.current = null;
    setHeard('');
    activeRef.current = true;
    setPhase('listening');
    // Un toque del usuario arranca al instante; tras la voz del tutor se espera el margen.
    const delay = immediate && !wasSpeaking ? 0 : SETTLE_MS;
    startTimerRef.current = setTimeout(() => {
      if (activeRef.current && aliveRef.current) startRec();
    }, delay);
  }

  function stopListening() {
    activeRef.current = false;
    clearTimer();
    clearTimeout(startTimerRef.current);
    killRec();
  }

  function cancelSpeech() {
    speakGenRef.current += 1; // invalida los callbacks del audio anterior
    clearTimeout(speakTimerRef.current);
    if (synth) {
      try {
        synth.cancel();
      } catch {
        /* nada */
      }
    }
  }

  function afterSpeech() {
    if (!aliveRef.current || activeRef.current || submittedRef.current) return;
    startListening(false);
  }

  function speakTutor() {
    cancelSpeech();
    setPhase('speaking');
    const gen = speakGenRef.current;
    let done = false;
    const end = () => {
      if (done || gen !== speakGenRef.current) return;
      done = true;
      clearTimeout(speakTimerRef.current);
      afterSpeech();
    };
    if (!synth || !text) {
      end();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      const voices = synth.getVoices();
      const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.startsWith(lang.slice(0, 2)));
      if (v) u.voice = v;
      u.onend = end;
      u.onerror = end;
      synth.speak(u);
      // Algunos navegadores no disparan onend: red de seguridad.
      speakTimerRef.current = setTimeout(end, Math.min(25000, 4000 + text.length * 90));
    } catch {
      end();
    }
  }

  useEffect(() => {
    aliveRef.current = true;
    speakTutor();
    return () => {
      aliveRef.current = false;
      activeRef.current = false;
      clearTimer();
      clearTimeout(startTimerRef.current);
      killRec();
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    phase,
    heard,
    error,
    startListening: () => startListening(true), // se usa desde un toque del usuario
    retry: () => startListening(true),
    finishNow: finish,
    skipSpeech: () => {
      cancelSpeech();
      startListening(false);
    },
    replay: () => {
      stopListening();
      speakTutor();
    },
    onHelp: () => {
      // Al pedir ayuda se corta la voz del tutor y el micro queda listo para responder.
      if (phase === 'speaking') {
        cancelSpeech();
        startListening(false);
      }
    },
    toIdle: () => {
      stopListening();
      cancelSpeech();
      setError('');
      setPhase('idle');
    },
    stopAll: () => {
      stopListening();
      cancelSpeech();
    },
  };
}
