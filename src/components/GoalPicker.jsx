import { GOALS } from '../lib/session';

// Selector inicial de objetivo: un solo toque + meta concreta opcional.
export default function GoalPicker({ value, custom, onChange, onCustomChange }) {
  return (
    <div className="space-y-3 text-left">
      <p className="text-center text-sm font-bold">¿Para qué quieres el inglés?</p>
      <div role="radiogroup" aria-label="Tu objetivo" className="grid gap-2 sm:grid-cols-3">
        {GOALS.map((g) => {
          const active = value === g.id;
          return (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(g.id)}
              data-testid={`goal-${g.id}`}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.98] sm:flex-col sm:items-start sm:gap-1 ${
                active ? 'border-primary bg-primary/10 shadow-card' : 'border-line bg-surface hover:border-primary/60'
              }`}
            >
              <span className="text-2xl" aria-hidden="true">
                {g.emoji}
              </span>
              <span>
                <span className={`block text-sm font-bold leading-tight ${active ? 'text-primary' : ''}`}>{g.title}</span>
                <span className="block text-xs text-soft">{g.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
      <label className="block">
        <span className="mb-1 block text-xs text-soft">¿Tienes una meta concreta? (ej. Oral del B1/B2, inglés para hostelería, viajar a Londres...)</span>
        <input
          type="text"
          value={custom}
          maxLength={120}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder="Tu meta (opcional): la clase se adaptará a ella"
          className="field !py-2 text-sm"
          data-testid="goal-custom"
        />
      </label>
    </div>
  );
}
