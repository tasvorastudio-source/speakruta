import { useEffect, useRef, useState } from 'react';
import { callTutor } from '../lib/tutorApi';
import ConversationTurn from './ConversationTurn';
import { ThinkingBubble } from './TutorBubble';
import TutorErrorCard from './TutorErrorCard';
import MicHelp from './MicHelp';

const TOTAL = 4;

// Bloque 1 · Diagnóstico dinámico: cada pregunta la genera la IA según lo que acabas de decir.
export default function DiagnosisChat({ onComplete, typing, onTypingChange, micIssue, onFixMic }) {
  const [history, setHistory] = useState([]); // [{q, a, help}]
  const [question, setQuestion] = useState(null); // {en, es, tip}
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const startedRef = useRef(false);

  const fetchQuestion = async (h) => {
    setLoading(true);
    setError(null);
    try {
      const q = await callTutor('diagnosis_turn', { history: h });
      setQuestion(q);
      setLoading(false);
    } catch (e) {
      setError(e);
    }
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    fetchQuestion([]);
  }, []);

  const answer = (a, help) => {
    const h = [...history, { q: question.en, a, help }];
    if (h.length >= TOTAL) {
      onComplete(h);
      return;
    }
    setHistory(h);
    setQuestion(null);
    fetchQuestion(h);
  };

  const n = Math.min(history.length + 1, TOTAL);
  const lastAnswer = history[history.length - 1]?.a;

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
        <p className="text-sm text-soft">Habla con naturalidad en inglés. No hay respuestas malas: así detectamos lo que de verdad necesitas.</p>
      </header>

      {error ? (
        <TutorErrorCard error={error} onRetry={() => fetchQuestion(history)} />
      ) : loading || !question ? (
        <div className="space-y-4">
          {lastAnswer && (
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-white animate-fade-up">{lastAnswer}</p>
          )}
          <ThinkingBubble label={history.length ? 'El tutor está pensando tu siguiente pregunta…' : 'El tutor se está preparando…'} />
          {micIssue && <MicHelp reason={micIssue} onRetry={onFixMic} />}
        </div>
      ) : (
        <div key={history.length}>
          <ConversationTurn
            tutorEn={question.en}
            tutorEs={question.es}
            mid={question.tip ? <p className="text-sm text-soft">💡 {question.tip}</p> : null}
            typing={typing}
            onTypingChange={onTypingChange}
            onAnswer={answer}
            micIssue={micIssue}
            onFixMic={onFixMic}
          />
        </div>
      )}
    </section>
  );
}
