import { useEffect, useRef, useState } from 'react';
import { callTutor } from '../lib/tutorApi';
import { DEMO_DIAG_ANSWERS } from '../lib/demo';
import ConversationTurn from './ConversationTurn';
import { ThinkingBubble } from './TutorBubble';
import TutorErrorCard from './TutorErrorCard';
import VocabNote from './VocabNote';
import TurnIndicator from './TurnIndicator';

const TOTAL = 4;

// Bloque 1 · Diagnóstico por voz. Cada pregunta la genera la IA (abierta y adaptada a tu nivel real).
// Una respuesta absurda ("j", ruido…) NO se acepta: el tutor pide que la repitas en voz alta.
export default function DiagnosisChat({ onComplete, onMicBlocked, micEpoch, initialQuestion }) {
  const [history, setHistory] = useState([]); // respuestas ACEPTADAS [{q, a, help, vocab, signals}]
  const [base, setBase] = useState(initialQuestion ? { en: initialQuestion.en, es: initialQuestion.es } : null); // la pregunta real en curso {en, es}
  const [say, setSay] = useState(initialQuestion ? { en: initialQuestion.en, es: initialQuestion.es, clarify: false } : null); // lo que dice el tutor ahora
  const [vocabNote, setVocabNote] = useState([]);
  const [lastAnswer, setLastAnswer] = useState('');
  const [loading, setLoading] = useState(!initialQuestion);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const startedRef = useRef(false);
  const retryRef = useRef(null);
  const triesRef = useRef(0); // intentos ya hechos con la pregunta en curso (el tutor anima a hablar más solo una vez)

  const request = async (hist, pending) => {
    retryRef.current = () => request(hist, pending);
    setLoading(true);
    setError(null);
    try {
      const r = await callTutor('diagnosis_turn', { history: hist, pending, tries: triesRef.current });
      if (!r.understood) {
        triesRef.current += 1;
        // No se avanza: el tutor dice con naturalidad que no ha entendido y pide repetir.
        setSay({ en: r.en, es: r.es, clarify: true });
        setAttempt((a) => a + 1);
        setLoading(false);
        return;
      }
      triesRef.current = 0;
      if (pending) {
        const accepted = [...hist, { ...pending, vocab: r.vocab }];
        setVocabNote(r.vocab);
        if (r.done) {
          onComplete(accepted);
          return;
        }
        setHistory(accepted);
      } else {
        setVocabNote([]);
      }
      setBase({ en: r.en, es: r.es });
      setSay({ en: r.en, es: r.es, clarify: false });
      setAttempt((a) => a + 1);
      setLoading(false);
    } catch (e) {
      setError(e);
    }
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (!initialQuestion) request([], null); // si la primera pregunta ya llegó durante el arranque, no se pide otra
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = (a, help, meta) => {
    setLastAnswer(a);
    setSay(null);
    request(history, { q: base.en, a, help, signals: meta });
  };

  const n = Math.min(history.length + 1, TOTAL);

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="diag-title">
      <header className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 id="diag-title" className="text-lg font-bold">
            Charla de diagnóstico
          </h2>
          <span className="chip">
            Pregunta {n} de {TOTAL}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={n} aria-valuemin={1} aria-valuemax={TOTAL}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${(n / TOTAL) * 100}%`, backgroundImage: 'linear-gradient(90deg,#5B3DF5,#2BA8FF)' }}
          />
        </div>
        <p className="text-sm text-soft">Responde hablando, con tus palabras y sin prisa: así medimos tu inglés real.</p>
      </header>

      {error ? (
        <TutorErrorCard error={error} onRetry={() => retryRef.current?.()} />
      ) : loading || !say ? (
        <div className="space-y-4">
          <TurnIndicator state="thinking" />
          {lastAnswer && history.length > 0 && (
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-white animate-fade-up">{lastAnswer}</p>
          )}
          <ThinkingBubble label={history.length || lastAnswer ? 'Pensando respuesta…' : 'El tutor se está preparando…'} />
        </div>
      ) : (
        <div key={attempt}>
          <ConversationTurn
            tutorEn={say.en}
            tutorEs={say.clarify ? `${say.es} · La pregunta era: ${base.es}` : say.es}
            top={<VocabNote items={vocabNote} />}
            mid={
              say.clarify ? (
                <p className="rounded-2xl border border-line bg-bg px-4 py-3 text-sm">
                  <span className="font-semibold">La pregunta: </span>
                  {base.en}
                </p>
              ) : null
            }
            onAnswer={answer}
            demoAnswer={DEMO_DIAG_ANSWERS[history.length]}
            onMicBlocked={onMicBlocked}
            resumeKey={micEpoch}
          />
        </div>
      )}
    </section>
  );
}
