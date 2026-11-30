import { Arrow, Check } from './Icons';

const COLORS = [
  'border-berry/30 bg-berry/10',
  'border-coral/30 bg-coral/10',
  'border-sun/40 bg-sun/15',
];
const TITLE_COLORS = ['text-berry', 'text-coral', 'text-[#a06a00] dark:text-sun'];

// Bloque 2 · Diagnóstico honesto: solo lo que el usuario ha demostrado de verdad.
export default function DiagnosisResult({ analysis, onStart }) {
  const { strength, blinds, route, observations, summary, limited, vocab } = analysis;

  return (
    <section className="space-y-5 animate-fade-up" aria-labelledby="res-title">
      <div className="card space-y-5">
        <header>
          <p className="chip">Tu diagnóstico completo</p>
          <h2 id="res-title" className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Tus puntos ciegos al hablar
          </h2>
          <p className="mt-2 text-soft">{summary}</p>
        </header>

        {strength ? (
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
        ) : (
          <div className="rounded-2xl border border-line bg-bg p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-soft">Lo que ya haces bien</p>
            <p className="font-display text-lg font-bold">Todavía no hay un punto fuerte que destacar</p>
            <p className="text-sm text-soft">
              {limited
                ? 'Has dicho muy poco inglés en esta charla y no queremos inventarnos un acierto. Lo iremos descubriendo juntos en las primeras sesiones.'
                : 'En esta charla no hemos visto una fortaleza clara. Las primeras sesiones nos ayudarán a encontrarla.'}
            </p>
          </div>
        )}

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-soft">Tus 3 frenos al hablar</p>
          {blinds.map((b, i) => (
            <article key={b.title} className={`rounded-2xl border p-4 ${COLORS[i]}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-extrabold text-ink">
                  {i + 1}
                </span>
                <div>
                  <h3 className={`font-display text-lg font-bold ${TITLE_COLORS[i]}`}>{b.title}</h3>
                  <p className="mt-1 text-sm text-ink">{b.detail}</p>
                  <p className="mt-2 text-sm">
                    <span className="font-bold">Cómo lo arreglamos: </span>
                    <span className="text-soft">{b.tip}</span>
                  </p>
                </div>
              </div>
            </article>
          ))}
          {vocab?.length > 0 && (
            <div className="rounded-2xl border border-sky/40 bg-sky/10 p-4" data-testid="result-vocab">
              <p className="text-xs font-bold uppercase tracking-wide text-sky">Palabras que dijiste en español</p>
              <ul className="mt-1 space-y-1 text-sm">
                {vocab.map((v) => (
                  <li key={v.es}>
                    «{v.es}» → en inglés se dice <strong>«{v.en}»</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
          Tu <strong className="text-ink">Sesión #1</strong> se genera ahora para trabajar justo estos frenos. Y cada sesión nueva
          se adaptará a los fallos que cometas: tu ruta no se acaba.
        </p>
        <button type="button" onClick={onStart} className="btn-primary w-full text-base">
          Empezar mi Sesión #1 (gratis) <Arrow width={18} height={18} />
        </button>
      </div>
    </section>
  );
}
