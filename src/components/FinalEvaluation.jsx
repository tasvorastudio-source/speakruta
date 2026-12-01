import { useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import Confetti from './Confetti';
import { ThinkingBubble } from './TutorBubble';
import { Arrow, Download, Lock, Repeat, Speaker } from './Icons';

const STATUS = {
  ok: { label: 'Bien', cls: 'bg-mint/15 text-mint' },
  fix: { label: 'Corregir', cls: 'bg-sun/20 text-[#a06a00] dark:text-sun' },
  miss: { label: 'Por mejorar', cls: 'bg-berry/10 text-berry' },
};

function ListenNative({ text }) {
  const { supported, speak } = useSpeechSynthesis();
  if (!supported || !text) return null;
  return (
    <button
      type="button"
      onClick={() => speak(text, 'en-US', 0.9)}
      aria-label={`Escuchar nativo: ${text}`}
      className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
    >
      <Speaker width={14} height={14} /> 🔊 Escuchar nativo
    </button>
  );
}

// Evaluación final · real de la IA + tabla comparativa + PDF de fallos + Sesión #2 bloqueada.
export default function FinalEvaluation({ evaluation, sessionNumber, locked, nextPlan, onDownload, onRetry, onNext }) {
  const { rows, score, total, message, next_focus: nextFocus, weak_points: weak, vocab } = evaluation;
  const pct = Math.round((score / total) * 100);
  const [busy, setBusy] = useState(false);
  const nextN = sessionNumber + 1;

  const download = async () => {
    setBusy(true);
    try {
      await onDownload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5 animate-fade-up" aria-labelledby="eval-title">
      {score >= 3 && <Confetti />}

      <div className="card space-y-4">
        <header className="text-center">
          <h3 id="eval-title" className="text-xl font-bold">
            Evaluación final
          </h3>
          <p className="mt-3 font-display text-6xl font-extrabold text-gradient" data-testid="score">
            {score}/{total}
          </p>
          <p className="mt-1 text-soft">aciertos</p>
          <div className="mx-auto mt-3 h-2.5 max-w-xs overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, backgroundImage: 'linear-gradient(90deg,#12C99B,#2BA8FF)' }}
            />
          </div>
          <p className="mt-3 font-semibold">{message}</p>
        </header>

        <div className="hidden overflow-hidden rounded-2xl border border-line md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-primary/10 text-xs uppercase tracking-wide text-primary">
              <tr>
                <th className="p-3">Lo que dijiste</th>
                <th className="p-3">Cómo lo dice un nativo</th>
                <th className="p-3">Por qué</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="p-3">
                    <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[r.status].cls}`}>
                      {STATUS[r.status].label}
                    </span>
                    <br />
                    {r.said || <em className="text-soft">(sin respuesta)</em>}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold">{r.native}</span>
                    <br />
                    <ListenNative text={r.native} />
                  </td>
                  <td className="p-3 text-soft">
                    {r.rule && <span className="mb-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">{r.rule}</span>}
                    <p>{r.why}</p>
                    {r.examples?.length > 0 && (
                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs" data-testid="row-examples">
                        {r.examples.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-3 md:hidden">
          {rows.map((r, i) => (
            <li key={i} className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-sm">
              <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[r.status].cls}`}>
                {STATUS[r.status].label}
              </span>
              <p>
                <span className="block text-xs font-bold uppercase text-soft">Lo que dijiste</span>
                {r.said || <em className="text-soft">(sin respuesta)</em>}
              </p>
              <p>
                <span className="block text-xs font-bold uppercase text-soft">Cómo lo dice un nativo</span>
                <strong>{r.native}</strong>
                <br />
                <ListenNative text={r.native} />
              </p>
              <p>
                <span className="block text-xs font-bold uppercase text-soft">Por qué{r.rule ? ` · ${r.rule}` : ''}</span>
                <span className="text-soft">{r.why}</span>
                {r.examples?.length > 0 && (
                  <span className="mt-1 block text-xs text-soft">
                    {r.examples.map((x) => (
                      <span key={x} className="block">
                        • {x}
                      </span>
                    ))}
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>

        {weak?.length > 0 && (
          <p className="rounded-2xl border border-sun/40 bg-sun/15 px-4 py-3 text-sm">
            <strong>Tus puntos débiles de hoy:</strong> {weak.join(' · ')}
          </p>
        )}
        {vocab?.length > 0 && (
          <p className="rounded-2xl border border-sky/40 bg-sky/10 px-4 py-3 text-sm">
            <strong>Dijiste en español:</strong> {vocab.map((v) => `«${v.es}» → ${v.en}`).join(' · ')}
          </p>
        )}

        <button type="button" onClick={download} disabled={busy} className="btn-ghost w-full">
          <Download /> {busy ? 'Generando PDF…' : 'Descargar PDF con tus Fallos Corregidos y práctica de esta clase'}
        </button>
      </div>

      {/* Bucle abierto: el título REAL de la Sesión #2, generada con los fallos que acabas de tener */}
      {nextPlan?.state === 'loading' && (
        <div className="card">
          <ThinkingBubble label={`Preparando tu Sesión #${nextN} con los fallos que acabas de tener…`} />
        </div>
      )}
      {nextPlan?.state === 'ready' && (
        <div className="card space-y-2 border-sun/50 bg-sun/10 animate-pop" data-testid="locked-next">
          <p className="chip !bg-sun/25 !text-[#a06a00] dark:!text-sun">{locked ? '🔒 Bloqueada' : 'Lista'}</p>
          <h4 className="text-lg font-bold leading-snug">
            {locked ? '🔒 ' : ''}Tu Sesión #{nextN} ya está lista: {nextPlan.plan.title}
          </h4>
          <p className="text-sm text-soft">
            Generada con los fallos que acabas de tener en esta sesión
            {weak?.length ? ` (${weak.join(', ')})` : ''}.
          </p>
        </div>
      )}

      <div className="card space-y-3 border-primary/30 bg-primary/5">
        <p className="chip">Tu ruta sigue</p>
        <h4 className="text-lg font-bold">Sesión #{nextN} · Adaptada a tus fallos</h4>
        <p className="text-sm text-soft">
          Tu próxima sesión trabajará: <strong className="text-ink">{nextFocus}</strong>
        </p>
        <button type="button" onClick={onNext} className="btn-primary w-full">
          {locked && <Lock width={18} height={18} />} Abrir Sesión #{nextN} <Arrow width={18} height={18} />
        </button>
        <button type="button" onClick={onRetry} className="mx-auto flex items-center gap-1.5 text-sm font-semibold text-soft hover:text-primary">
          <Repeat width={16} height={16} /> Repetir la práctica de esta sesión
        </button>
      </div>
    </section>
  );
}
