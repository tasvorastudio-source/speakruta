import { useState } from 'react';
import ConversationTurn from './ConversationTurn';
import { isUnintelligible } from '../lib/metrics';
import { Arrow, Check } from './Icons';

const CLARIFY_EN = "Sorry, I didn't catch that. Could you say your answer again, out loud?";
const CLARIFY_ES = 'Perdona, no te he entendido bien. ¿Puedes repetir tu respuesta en voz alta?';

// Paso B · Praxis por voz guiada, manos libres, con las estructuras de TU sesión personalizada.
export default function GuidedPractice({ plan, support, onMicBlocked, micEpoch, onFinish }) {
  const turns = plan.turns;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState(() => turns.map(() => ''));
  const [helps, setHelps] = useState(() => turns.map(() => false));
  const [signals, setSignals] = useState(() => turns.map(() => null));
  const [hint, setHint] = useState(support);
  const [clarify, setClarify] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const finished = i >= turns.length;
  const turn = turns[i];
  const answeredCount = answers.filter(Boolean).length;

  const answer = (text, usedHelp, meta) => {
    // Una letra suelta o ruido no es una respuesta: se pide repetir sin avanzar.
    if (isUnintelligible(text)) {
      setClarify(true);
      setAttempt((a) => a + 1);
      return;
    }
    const a = [...answers];
    a[i] = text;
    const h = [...helps];
    h[i] = usedHelp;
    const s = [...signals];
    s[i] = meta;
    setAnswers(a);
    setHelps(h);
    setSignals(s);
    setClarify(false);
    setI(i + 1);
    setHint(support);
  };

  const finish = () => onFinish({ answers, helps, signals });

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="prac-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="prac-title" className="text-xl font-bold">
            Paso B · Praxis por voz guiada
          </h3>
          <p className="text-sm text-soft">Habla con el tutor: el micro se activa solo tras cada pregunta.</p>
        </div>
        <span className="chip">{finished ? 'Completado' : `Turno ${i + 1} de ${turns.length}`}</span>
      </header>

      <div className="flex gap-1.5" aria-hidden="true">
        {turns.map((t, k) => (
          <span
            key={t.id}
            className={`h-2 flex-1 rounded-full transition-colors ${k < i ? 'bg-mint' : k === i ? 'bg-primary' : 'bg-line'}`}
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
        <div key={`${turn.id}-${attempt}`}>
          <ConversationTurn
            tutorEn={clarify ? `${CLARIFY_EN} ${turn.tutorEn}` : turn.tutorEn}
            tutorEs={clarify ? `${CLARIFY_ES} ${turn.tutorEs}` : turn.tutorEs}
            top={
              <p className="rounded-2xl border border-sun/40 bg-sun/15 px-4 py-3 text-sm font-medium">{turn.situationEs}</p>
            }
            mid={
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
            }
            bottom={
              <button type="button" onClick={finish} disabled={answeredCount === 0} className="btn-ghost w-full">
                Terminar y Evaluar
              </button>
            }
            onAnswer={answer}
            onMicBlocked={onMicBlocked}
            resumeKey={micEpoch}
          />
        </div>
      )}
    </section>
  );
}
