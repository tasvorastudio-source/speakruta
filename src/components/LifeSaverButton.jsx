import { useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { callTutor, friendlyError } from '../lib/tutorApi';
import { doubtsLeft, useDoubt } from '../lib/session';
import { Arrow, Globe, Speaker } from './Icons';

// Botón salvavidas: traduce al instante y anima a responder en inglés como pueda.
// SOLO aquí dentro hay un cuadro de texto: para resolver una duda concreta y volver a hablar.
export default function LifeSaverButton({ es, tutorLine, open, onOpen, onDoubtStart, onDoubtDone, onVocab }) {
  const { supported, speak } = useSpeechSynthesis();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');

  const ask = async () => {
    const question = q.trim();
    if (!question || busy) return;
    if (doubtsLeft() <= 0) {
      setErr('Has usado las 6 dudas de esta clase. Sigue hablando: ¡tú puedes!');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const r = await callTutor('help_question', { question, context: tutorLine });
      useDoubt();
      setRes(r);
      onVocab?.(r.vocab || []);
      setQ('');
      onDoubtDone?.(); // el micro vuelve solo: la charla sigue por voz
    } catch (e) {
      setErr(friendlyError(e.code));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button type="button" onClick={onOpen} className="btn-sky w-full text-base" aria-expanded={open}>
        <Globe />
        No entiendo / Ver en español
      </button>
      {open && (
        <div className="animate-pop space-y-4 rounded-2xl border border-sky/30 bg-sky/10 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-sky">En español</p>
            <p className="mt-1 text-base font-medium">{es}</p>
            <p className="mt-2 text-sm text-soft">Ahora responde en inglés como puedas, aunque sea con 3 palabras. No hay respuestas malas.</p>
            {supported && (
              <button
                type="button"
                onClick={() => speak(es, 'es-ES', 1)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky hover:underline"
              >
                <Speaker width={15} height={15} /> Escuchar en español
              </button>
            )}
          </div>

          <div className="space-y-2 border-t border-sky/30 pt-3">
            <label className="block">
              <span className="sr-only">Tu duda</span>
              <textarea
                rows={2}
                value={q}
                maxLength={200}
                onFocus={() => onDoubtStart?.()}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    ask();
                  }
                }}
                placeholder="¿Tienes una duda o no sabes cómo se dice algo? Escríbelo aquí (ej: '¿cómo se dice alquilar piso?')"
                className="field resize-none !text-sm"
                data-testid="doubt-input"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={ask} disabled={!q.trim() || busy} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm" data-testid="doubt-ask">
                {busy ? 'Pensando…' : 'Preguntar'}
              </button>
              <button
                type="button"
                onClick={() => onDoubtDone?.()}
                className="inline-flex min-h-[40px] items-center gap-1 px-2 text-sm font-semibold text-sky hover:underline"
                data-testid="doubt-resume"
              >
                Seguir hablando <Arrow width={15} height={15} />
              </button>
            </div>
            {err && (
              <p role="alert" className="text-sm font-medium text-berry">
                {err}
              </p>
            )}
            {res && (
              <div className="space-y-2 rounded-xl border border-sky/30 bg-surface p-3 text-sm animate-pop" data-testid="doubt-answer">
                <p className="font-medium">{res.answer_es}</p>
                <ul className="space-y-1.5">
                  {res.phrases.map((p) => (
                    <li key={p.en} className="flex items-start gap-2">
                      <span>
                        <strong className="text-ink">{p.en}</strong>
                        <span className="block text-xs text-soft">{p.es}</span>
                      </span>
                      {supported && (
                        <button
                          type="button"
                          onClick={() => speak(p.en, 'en-US')}
                          aria-label={`Escuchar: ${p.en}`}
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky/20 text-sky hover:bg-sky/30"
                        >
                          <Speaker width={15} height={15} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {res.back_es && <p className="text-xs font-semibold text-sky">{res.back_es}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
