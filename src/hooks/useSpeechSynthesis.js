import { useCallback, useEffect, useState } from 'react';
import { interruptRecording, playSpeech, resumeAfterInterrupt, stopSpeech } from '../lib/audioEngine';
import { getToken, sigFor } from '../lib/session';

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

/** Habla con la voz del navegador (respaldo y español). Devuelve una promesa que se resuelve al terminar. */
export function browserSpeak(text, lang = 'en-US', rate = TUTOR_RATE) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return resolve();
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = rate;
      const voice = pickVoice(lang);
      if (voice) u.voice = voice;
      const timer = setTimeout(resolve, Math.min(25000, 4000 + text.length * 90));
      const end = () => {
        clearTimeout(timer);
        resolve();
      };
      u.onend = end;
      u.onerror = end;
      window.speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}

export const cancelBrowserSpeech = () => {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    /* nada */
  }
};

/**
 * Texto → voz. El inglés que viene firmado del servidor se pronuncia con la voz neuronal (tts-1, voz nova);
 * si no hay firma, falla la red o se llega al tope, se usa la voz del navegador. El español usa la del navegador.
 */
export default function useSpeechSynthesis() {
  const supported = typeof window !== 'undefined';
  const [speaking, setSpeaking] = useState(false);

  const cancel = useCallback(() => {
    stopSpeech();
    cancelBrowserSpeech();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text, lang = 'en-US', rate = TUTOR_RATE) => {
    if (!text) return;
    setSpeaking(true);
    // Si el micro estaba escuchando, se pausa mientras suena y se reanuda al acabar
    const wasListening = interruptRecording();
    const done = () => {
      setSpeaking(false);
      if (wasListening) resumeAfterInterrupt();
    };
    const fallback = () => browserSpeak(text, lang, rate).finally(done);
    if (lang.toLowerCase().startsWith('en') && sigFor(text) && getToken()) {
      stopSpeech();
      cancelBrowserSpeech();
      playSpeech(text)
        .then(done)
        .catch(fallback); // sin red / sin saldo / tope: voz del navegador
      return;
    }
    stopSpeech();
    fallback();
  }, []);

  useEffect(() => cancel, [cancel]);

  return { supported, speaking, speak, cancel };
}
