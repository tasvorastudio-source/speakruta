import { useState } from 'react';
import { diagnosticQuestions } from '../data/diagnosticQuestions';
import TutorBubble from './TutorBubble';
import LifeSaverButton from './LifeSaverButton';
import VoiceInput from './VoiceInput';

const TOTAL = diagnosticQuestions.length;

// Bloque 1 · Charla de diagnóstico (4 preguntas, sin pedir datos).
export default function DiagnosisChat({ onComplete }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [helps, setHelps] = useState([]);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const q = diagnosticQuestions[i];

  const next = (answer) => {
    const a = [...answers, answer.trim()];
    const h = [...helps, open];
    if (i + 1 === TOTAL) {
      onComplete({ answers: a, helps: h });
      return;
    }
    setAnswers(a);
    setHelps(h);
    setI(i + 1);
    setText('');
    setOpen(false);
  };

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="diag-title">
      <header className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 id="diag-title" className="text-lg font-bold">
            Charla de diagnóstico
          </h2>
          <span className="chip">
            Pregunta {i + 1} de {TOTAL}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={TOTAL}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${((i + 1) / TOTAL) * 100}%`, backgroundImage: 'linear-gradient(90deg,#5B3DF5,#2BA8FF)' }}
          />
        </div>
      </header>

      <div key={q.id} className="space-y-5">
        <TutorBubble en={q.en} />
        <p className="text-sm text-soft">💡 {q.tip}</p>
        <LifeSaverButton es={q.es} open={open} onOpen={() => setOpen(true)} />
        <VoiceInput
          value={text}
          onChange={setText}
          onSubmit={() => next(text)}
          submitLabel={i + 1 === TOTAL ? 'Ver mi diagnóstico' : 'Siguiente pregunta'}
        />
        <button type="button" onClick={() => next('')} className="mx-auto block text-sm text-soft underline-offset-4 hover:text-primary hover:underline">
          Prefiero saltar esta pregunta
        </button>
      </div>
    </section>
  );
}
