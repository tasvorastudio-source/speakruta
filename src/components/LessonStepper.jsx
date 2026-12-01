import { Check } from './Icons';

const STEPS = [
  { id: 'A', label: 'Calentamiento' },
  { id: 'B', label: 'Conversación' },
  { id: 'C', label: 'Relámpago' },
  { id: 'D', label: 'Evaluación' },
];

export default function LessonStepper({ step, sessionNumber, title, free }) {
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <div className="space-y-3">
      <div>
        <p className="chip">
          Sesión #{sessionNumber}
          {free ? ' · Gratis' : ''}
        </p>
        <h2 className="mt-2 text-2xl font-extrabold">{title}</h2>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Fases de la sesión">
        {STEPS.map((s, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={s.id}
              aria-current={active ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold ${
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : done
                    ? 'border-mint/40 bg-mint/10 text-mint'
                    : 'border-line bg-surface text-soft'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  active ? 'bg-primary text-white' : done ? 'bg-mint text-white' : 'bg-line'
                }`}
              >
                {done ? <Check width={14} height={14} /> : s.id}
              </span>
              <span className="truncate">{s.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
