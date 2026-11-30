import { useCallback, useEffect, useState } from 'react';

/** Texto → voz (inglés/español) con la Web Speech API nativa. */
export default function useSpeechSynthesis() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, lang = 'en-US', rate = 0.92) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const base = lang.slice(0, 2);
      const voice = voices.find((v) => v.lang === lang) || voices.find((v) => v.lang.startsWith(base));
      if (voice) u.voice = voice;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    },
    [supported],
  );

  useEffect(() => cancel, [cancel]);

  return { supported, speaking, speak, cancel };
}
