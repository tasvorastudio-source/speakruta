import { missions } from '../data/missions';
import { Arrow, Check } from './Icons';

const COLORS = {
  berry: 'border-berry/30 bg-berry/10 text-berry',
  coral: 'border-coral/30 bg-coral/10 text-coral',
  sun: 'border-sun/40 bg-sun/15 text-[#a06a00] dark:text-sun',
  sky: 'border-sky/30 bg-sky/10 text-sky',
  mint: 'border-mint/30 bg-mint/10 text-mint',
};

// Bloque 2 · Tarjeta de diagnóstico + ruta calibrada.
export default function DiagnosisResult({ analysis, onStart }) {
  const { strength, blinds, route, observations } = analysis;
  const m1 = missions[0].classes[route.key];

  return (
    <section className="space-y-5 animate-fade-up" aria-labelledby="res-title">
      <div className="card space-y-5">
        <header>
          <p className="chip">Tu diagnóstico completo</p>
          <h2 id="res-title" className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Tus puntos ciegos al hablar
          </h2>
          <p className="mt-2 text-soft">
            Esto es lo que has hecho bien y lo que vamos a mejorar. Será diferente para cada persona: esta ruta es solo tuya.
          </p>
        </header>

        <div className="flex gap-3 rounded-2xl border border-mint/30 bg-mint/10 p-4">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-white">
            <Check width={18} height={18} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-mint">Lo que ya haces bien</p>
            <p className="font-display text-lg font-bold">{strength.title}</p>
            <p className="text-sm text-soft">{strength.detail}</p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-soft">Tus 3 frenos al hablar</p>
          {blinds.map((b, i) => (
            <article key={b.id} className={`rounded-2xl border p-4 ${COLORS[b.color]}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-extrabold text-ink">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">{b.title}</h3>
                  <p className="mt-1 text-sm text-ink">{b.detail}</p>
                  <p className="mt-2 text-sm font-medium text-ink">
                    <span className="font-bold">Cómo lo arreglamos: </span>
                    <span className="font-normal text-soft">{b.tip}</span>
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <p className="chip">Ruta calibrada para ti</p>
          <h3 className="mt-2 text-xl font-extrabold">{route.label}</h3>
          <p className="mt-1 text-soft">{route.desc}</p>
        </div>
        <ul className="grid gap-2 text-sm sm:grid-cols-3">
          {observations.map((o) => (
            <li key={o} className="rounded-xl border border-line bg-bg px-3 py-2">
              {o}
            </li>
          ))}
        </ul>
        <p className="text-sm text-soft">
          Misión 1 en <strong className="text-ink">{m1} clases</strong>. Empezamos por la Clase 1.1, que ya trabaja tu primer freno.
        </p>
        <button type="button" onClick={onStart} className="btn-primary w-full text-base">
          Empezar la Clase 1.1 (gratis) <Arrow width={18} height={18} />
        </button>
      </div>
    </section>
  );
}
