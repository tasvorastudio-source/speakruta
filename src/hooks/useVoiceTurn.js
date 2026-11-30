import { useEffect, useRef, useState } from 'react';
import { detectEnv } from '../lib/audio';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

export const supportsRecognition = Boolean(SR);

/**
 * Un turno de conversación "manos libres":
 *   el tutor habla → el micro se activa solo → tras una pausa de `silenceMs`
 *   se envía lo dicho. Compatible con Chrome/Edge (continuo) y Safari/iOS/Android
 *   (reconocimiento corto con reinicio automático).
 *
 * phase: 'speaking' | 'listening' | 'sending' | 'idle'
 */
export default function useVoiceTurn({ text, voiceMode, silenceMs = 1800, lang = 'en-US', onSubmit }) {
  const [phase, setPhase] = useState('speaking');
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');

  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const voiceModeRef = useRef(voiceMode);
  voiceModeRef.current = voiceMode;

  const aliveRef = useRef(true);
  const activeRef = useRef(false); // ¿estamos escuchando de verdad?
  const recRef = useRef(null);
  const finalsRef = useRef(''); // texto confirmado de instancias anteriores
  const instRef = useRef({ final: '', interim: '' });
  const timerRef = useRef(null);
  const emptyRef = useRef(0);
  const submittedRef = useRef(false);
  const speakGenRef = useRef(0);
  const speakTimerRef = useRef(null);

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

  function finish() {
    if (!activeRef.current) return;
    const t = combined();
    activeRef.current = false;
    clearTimer();
    killRec();
    if (!aliveRef.current) return;
    if (t) {
      submittedRef.current = true;
      setHeard(t);
      setPhase('sending');
      onSubmitRef.current(t);
    } else {
      setPhase('idle');
    }
  }

  function restart() {
    setTimeout(() => {
      if (activeRef.current && aliveRef.current) startRec();
    }, 120);
  }

  function startRec() {
    if (!SR) {
      activeRef.current = false;
      setError('unsupported');
      setPhase('idle');
      return;
    }
    killRec();
    instRef.current = { final: '', interim: '' };
    const rec = new SR();
    rec.lang = lang;
    // En móviles el modo continuo es poco fiable (duplicados / cortes): usamos reinicio automático.
    rec.continuous = !detectEnv().mobile;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let f = '';
      let i = '';
      for (let k = 0; k < e.results.length; k++) {
        const r = e.results[k];
        if (r.isFinal) f += `${r[0].transcript} `;
        else i += r[0].transcript;
      }
      instRef.current = { final: f, interim: i };
      emptyRef.current = 0;
      setHeard(combined());
      armTimer();
    };
    rec.onerror = (e) => {
      const code = e?.error;
      if (code === 'aborted' || code === 'no-speech') return; // no-speech se gestiona en onend
      activeRef.current = false;
      clearTimer();
      setError(code || 'error');
      setPhase('idle');
    };
    rec.onend = () => {
      if (!activeRef.current || recRef.current !== rec) return;
      finalsRef.current = combined();
      instRef.current = { final: '', interim: '' };
      if (finalsRef.current) {
        // Había voz: si la pausa aún no ha vencido, seguimos escuchando; si no, enviamos.
        if (timerRef.current) restart();
        else finish();
      } else {
        emptyRef.current += 1;
        if (emptyRef.current < 3) restart();
        else {
          activeRef.current = false;
          setError('no-speech');
          setPhase('idle');
        }
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      activeRef.current = false;
      setError('start-failed');
      setPhase('idle');
    }
  }

  function startListening() {
    if (!aliveRef.current) return;
    cancelSpeech();
    setError('');
    finalsRef.current = '';
    emptyRef.current = 0;
    submittedRef.current = false;
    setHeard('');
    activeRef.current = true;
    setPhase('listening');
    startRec();
  }

  function stopListening() {
    activeRef.current = false;
    clearTimer();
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
    if (!aliveRef.current) return;
    if (voiceModeRef.current) {
      setTimeout(() => {
        if (aliveRef.current && voiceModeRef.current && !activeRef.current && !submittedRef.current) startListening();
      }, 250);
    } else {
      setPhase('idle');
    }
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

  // Al montar: habla el tutor. Al desmontar: se limpia todo.
  useEffect(() => {
    aliveRef.current = true;
    speakTutor();
    return () => {
      aliveRef.current = false;
      activeRef.current = false;
      clearTimer();
      killRec();
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambio entre "hablar" y "escribir"
  const prevMode = useRef(voiceMode);
  useEffect(() => {
    if (prevMode.current === voiceMode) return;
    prevMode.current = voiceMode;
    if (!voiceMode) {
      stopListening();
      if (!submittedRef.current) setPhase('idle');
    } else if (!submittedRef.current && phase !== 'sending') {
      startListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceMode]);

  return {
    phase,
    heard,
    error,
    supported: Boolean(SR),
    startListening,
    retry: startListening,
    finishNow: finish,
    skipSpeech: () => {
      cancelSpeech();
      if (voiceModeRef.current) startListening();
      else setPhase('idle');
    },
    replay: () => {
      stopListening();
      speakTutor();
    },
    onHelp: () => {
      // Al pedir ayuda se corta la voz del tutor y el micro queda listo para responder.
      if (phase === 'speaking') {
        cancelSpeech();
        if (voiceModeRef.current) startListening();
        else setPhase('idle');
      }
    },
    stopAll: () => {
      stopListening();
      cancelSpeech();
    },
  };
}
