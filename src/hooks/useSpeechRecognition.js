import { useCallback, useEffect, useRef, useState } from 'react';

const SR =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Voz → texto con la Web Speech API nativa (sin servidores propios). */
export default function useSpeechRecognition({ lang = 'en-US', onFinal } = {}) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* nada */
    }
  }, []);

  const start = useCallback(() => {
    if (!SR) {
      setError('unsupported');
      return;
    }
    setError('');
    setInterim('');
    try {
      recRef.current?.abort();
    } catch {
      /* nada */
    }
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let fin = '';
      let tmp = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript;
        else tmp += r[0].transcript;
      }
      setInterim(tmp);
      if (fin) onFinalRef.current?.(fin.trim());
    };
    rec.onerror = (e) => {
      setError(e.error || 'error');
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('start-failed');
    }
  }, [lang]);

  useEffect(
    () => () => {
      try {
        recRef.current?.abort();
      } catch {
        /* nada */
      }
    },
    [],
  );

  return { supported: Boolean(SR), listening, interim, error, start, stop };
}
