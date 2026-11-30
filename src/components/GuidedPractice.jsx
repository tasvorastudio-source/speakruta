import { useState } from 'react';
import TutorBubble from './TutorBubble';
import LifeSaverButton from './LifeSaverButton';
import VoiceInput from './VoiceInput';
import { Arrow, Check } from './Icons';

// Paso B · Praxis por voz guiada con las 5 estructuras de la clase.
export default function GuidedPractice({ lesson, support, onFinish }) {
  const turns = lesson.turns;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState(() => turns.map(() => ''));
  const [helps, setHelps] = useState(() => turns.map(() => false));
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(support);

  const finished = i >= turns.length;
  const turn = turns[i];
  const answeredCount = answers.filter(Boolean).length;

  const submit = () => {
    const a = [...answers];
    a[i] = text.trim();
    const h = [...helps];
    h[i] = open;
    setAnswers(a);
    setHelps(h);
    setI(i + 1);
    setText('');
    setOpen(false);
    setHint(support);
  };

  const finish = () => {
    // Si el usuario termina antes de tiempo, la parte pendiente cuenta como sin responder.
    const a = [...answers];
    if (!finished && text.trim()) a[i] = text.trim();
    onFinish({ answers: a, helps });
  };

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="prac-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="prac-title" className="text-xl font-bold">
            Paso B · Praxis por voz guiada
          </h3>
          <p className="text-sm text-soft">Usa las 5 estructuras de la clase en un diálogo real.</p>
        </div>
        <span className="chip">{finished ? 'Completado' : `Turno ${i + 1} de ${turns.length}`}</span>
      </header>

      <div className="flex gap-1.5" aria-hidden="true">
        {turns.map((t, k) => (
          <span
            key={t.id}
            className={`h-2 flex-1 rounded-full transition-colors ${
              k < i ? 'bg-mint' : k === i ? 'bg-primary' : 'bg-line'
            }`}
          />
        ))}
      </div>

      {finished ? (
        <div className="space-y-4 text-center animate-pop">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint text-white">
            <Check width={30} height={30} />
          </span>
          <p className="text-lg font-bold">¡Diálogo completo! Vamos a ver cómo lo has hecho.</p>
          <button type="button" onClick={finish} className="btn-primary w-full text-base">
            Terminar y Evaluar <Arrow width={18} height={18} />
          </button>
        </div>
      ) : (
        <div key={turn.id} className="space-y-5">
          <p className="rounded-2xl border border-sun/40 bg-sun/15 px-4 py-3 text-sm font-medium">
            {turn.situationEs}
          </p>
          <TutorBubble en={turn.tutorEn} />

          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3 text-sm">
            {hint ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Estructura de ayuda</p>
                <p className="mt-1 font-display text-base font-bold">{turn.hintEn}</p>
                <p className="text-soft">{turn.hintEs}</p>
              </>
            ) : (
              <button type="button" onClick={() => setHint(true)} className="font-semibold text-primary hover:underline">
                💡 Ver pista de la estructura
              </button>
            )}
          </div>

          <LifeSaverButton es={turn.tutorEs} open={open} onOpen={() => setOpen(true)} />
          <VoiceInput
            value={text}
            onChange={setText}
            onSubmit={submit}
            submitLabel={i + 1 === turns.length ? 'Enviar y terminar diálogo' : 'Enviar y seguir'}
          />

          <button
            type="button"
            onClick={finish}
            disabled={answeredCount === 0 && !text.trim()}
            className="btn-ghost w-full"
          >
            Terminar y Evaluar
          </button>
        </div>
      )}
    </section>
  );
}
