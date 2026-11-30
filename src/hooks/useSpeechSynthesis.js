import { useCallback, useEffect, useState } from 'react';

// Voces más naturales primero (el orden importa). "Natural" cubre las voces neuronales de Edge/Windows.
const PREFERRED_EN = ['Google US English', 'Samantha', 'Daniel', 'Natural'];
export const TUTOR_RATE = 0.96;

const norm = (l) => String(l || '').replace('_', '-').toLowerCase(); // Android usa "en_US"

/**
 * Elige la mejor voz disponible para `lang`. En inglés prioriza las voces naturales
 * (Google US English, Samantha, Daniel, Natural); si no hay, la que coincida con el idioma.
 * Devuelve null si el navegador aún no ha cargado sus voces (se usa la de por defecto).
 */
export function pickVoice(lang = 'en-US') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const base = norm(lang).slice(0, 2);
  const same = voices.filter((v) => norm(v.lang).startsWith(base));
  if (base === 'en') {
    for (const name of PREFERRED_EN) {
      const matches = same.filter((v) => v.name.includes(name));
      if (matches.length) return matches.find((v) => norm(v.lang) === norm(lang)) || matches[0];
    }
  }
  return same.find((v) => norm(v.lang) === norm(lang)) || same[0] || null;
}

// Chrome carga las voces de forma asíncrona: se pide una vez para "calentarlas".
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
  } catch {
    /* nada */
  }
}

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
    (text, lang = 'en-US', rate = TUTOR_RATE) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = rate;
      const voice = pickVoice(lang);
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
