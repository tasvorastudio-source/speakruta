import { useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Arrow, Download, Speaker } from './Icons';

// Fase 1 · Calentamiento y estructuras clave: se construye SOLO con tus fallos reales detectados y tu objetivo.
export default function StudyGuide({ plan, onDownload, onNext }) {
  const { supported, speak } = useSpeechSynthesis();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      await onDownload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="guide-title">
      <header>
        <h3 id="guide-title" className="text-xl font-bold">
          Fase 1 · Calentamiento y estructuras clave
        </h3>
        <p className="mt-1 text-soft">
          Antes de hablar (2 min): 4 frases para «{plan.topic}», construidas solo con tus fallos reales. {plan.goal}
        </p>
      </header>

      <ol className="space-y-3">
        {plan.structures.map((s, i) => (
          <li key={s.id} className="rounded-2xl border border-line bg-bg p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-white">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                {s.fault && (
                  <p className="mb-2 rounded-xl border border-berry/30 bg-berry/10 px-3 py-2 text-sm" data-testid="fault-line">
                    <span className="font-bold text-berry">Tu fallo: </span>
                    {s.fault}
                  </p>
                )}
                <p className="font-display text-lg font-bold leading-snug">{s.en}</p>
                <p className="text-soft">{s.es}</p>
                <p className="mt-2 rounded-xl bg-primary/10 px-3 py-2 font-mono text-[13px] text-primary">🗣️ {s.pron}</p>
                <p className="mt-2 text-sm">
                  <span className="font-semibold">Ejemplo: </span>
                  {s.example}
                </p>
              </div>
              {supported && (
                <button
                  type="button"
                  onClick={() => speak(s.example, 'en-US')}
                  aria-label={`Escuchar: ${s.example}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20"
                >
                  <Speaker />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={download} disabled={busy} className="btn-ghost">
          <Download /> {busy ? 'Generando PDF…' : 'Descargar Guía PDF de la Clase'}
        </button>
        <button type="button" onClick={onNext} className="btn-primary">
          Estoy listo, ¡a conversar! <Arrow width={18} height={18} />
        </button>
      </div>
    </section>
  );
}
