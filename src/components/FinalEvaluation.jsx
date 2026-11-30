import Confetti from './Confetti';
import { Arrow, Download, Lock, Repeat } from './Icons';

const STATUS = {
  ok: { label: 'Bien', cls: 'bg-mint/15 text-mint' },
  fix: { label: 'Corregir', cls: 'bg-sun/20 text-[#a06a00] dark:text-sun' },
  miss: { label: 'Por mejorar', cls: 'bg-berry/10 text-berry' },
};

// Paso C · Evaluación final + tabla comparativa + PDF de fallos.
export default function FinalEvaluation({ evaluation, onDownload, onRetry, onNext }) {
  const { rows, score, total, message } = evaluation;
  const pct = Math.round((score / total) * 100);

  return (
    <section className="space-y-5 animate-fade-up" aria-labelledby="eval-title">
      {score >= 3 && <Confetti />}

      <div className="card space-y-4">
        <header className="text-center">
          <h3 id="eval-title" className="text-xl font-bold">
            Paso C · Evaluación final
          </h3>
          <p className="font-display mt-3 text-6xl font-extrabold text-gradient">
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

        {/* Tabla en tarjetas (se lee bien en móvil) y en tabla real en pantallas grandes */}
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
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="p-3">
                    <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[r.status].cls}`}>
                      {STATUS[r.status].label}
                    </span>
                    <br />
                    {r.said || <em className="text-soft">(sin respuesta)</em>}
                  </td>
                  <td className="p-3 font-semibold">{r.native}</td>
                  <td className="p-3 text-soft">{r.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-3 md:hidden">
          {rows.map((r) => (
            <li key={r.id} className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-sm">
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
              </p>
              <p>
                <span className="block text-xs font-bold uppercase text-soft">Por qué</span>
                <span className="text-soft">{r.why}</span>
              </p>
            </li>
          ))}
        </ul>

        <button type="button" onClick={onDownload} className="btn-ghost w-full">
          <Download /> Descargar PDF con tus Fallos Corregidos y práctica de esta clase
        </button>
      </div>

      <div className="card space-y-3 border-primary/30 bg-primary/5">
        <p className="chip">¡Siguiente paso desbloqueado!</p>
        <h4 className="text-lg font-bold">Clase 1.2 · Hablar de tu día a día</h4>
        <p className="text-sm text-soft">Continúa tu Misión 1 con la Clase 1.2 y las siguientes misiones.</p>
        <button type="button" onClick={onNext} className="btn-primary w-full">
          <Lock width={18} height={18} /> Abrir Clase 1.2 <Arrow width={18} height={18} />
        </button>
        <button type="button" onClick={onRetry} className="mx-auto flex items-center gap-1.5 text-sm font-semibold text-soft hover:text-primary">
          <Repeat width={16} height={16} /> Repetir la práctica de la Clase 1.1
        </button>
      </div>
    </section>
  );
}
