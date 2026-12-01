import { useEffect, useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Arrow, Bolt, Download, Speaker } from './Icons';

function Listen({ text, label }) {
  const { speak } = useSpeechSynthesis();
  return (
    <button
      type="button"
      onClick={() => speak(text, 'en-US')}
      aria-label={label || `Escuchar: ${text}`}
      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/20"
    >
      <Speaker width={15} height={15} /> 🔊
    </button>
  );
}

const Step = ({ n, title, children }) => (
  <section className="space-y-3 rounded-2xl border border-line bg-bg p-4">
    <h4 className="flex items-center gap-2 font-display text-base font-bold">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white">{n}</span>
      {title}
    </h4>
    {children}
  </section>
);

// Fase 1 · Calentamiento ACTIVO de 60 s, adaptado a tu objetivo, tu meta y tus fallos reales.
export default function StudyGuide({ plan, onDownload, onNext }) {
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(60);
  const w = plan.warmup;

  useEffect(() => {
    const id = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, []);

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
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="guide-title" className="text-xl font-bold">
            Fase 1 · Calentamiento activo
          </h3>
          <span className="chip" data-testid="warmup-timer">
            <Bolt width={14} height={14} /> ⏱ {left > 0 ? `${left} s` : 'listo'}
          </span>
        </div>
        <p className="text-soft">
          60 segundos para soltarte antes de hablar. Tema: «{plan.topic}». {plan.goal}
        </p>
      </header>

      <Step n="1" title="Tu fórmula de respuesta">
        <p className="text-sm font-semibold text-primary" data-testid="formula-name">
          {w.formula.name}
        </p>
        <ol className="space-y-1 text-sm">
          {w.formula.steps_es.map((st, i) => (
            <li key={st} className="flex gap-2">
              <span className="font-bold text-primary">{i + 1}.</span>
              {st}
            </li>
          ))}
        </ol>
        <p className="rounded-xl bg-primary/10 px-3 py-2 font-mono text-[13px] text-primary" data-testid="formula-frame">
          {w.formula.frame}
        </p>
        <div className="flex items-start justify-between gap-2 text-sm">
          <p>
            <span className="font-semibold">Ejemplo: </span>
            {w.formula.example}
          </p>
          <Listen text={w.formula.example} />
        </div>
      </Step>

      <Step n="2" title="3 conectores nativos para sonar natural">
        <ul className="space-y-3">
          {w.connectors.map((c) => (
            <li key={c.en} className="space-y-1" data-testid="connector">
              <div className="flex items-center justify-between gap-2">
                <p>
                  <span className="font-display text-lg font-bold">{c.en}</span> <span className="text-sm text-soft">· {c.es}</span>
                </p>
                <Listen text={c.en} label={`Escuchar: ${c.en}`} />
              </div>
              <div className="flex items-start justify-between gap-2 text-sm">
                <p className="text-ink/90">
                  <span className="font-semibold">En contexto: </span>
                  {c.example}
                </p>
                <Listen text={c.example} />
              </div>
              {c.why && <p className="text-xs text-berry">{c.why}</p>}
            </li>
          ))}
        </ul>
      </Step>

      <Step n="3" title="Tu frase de activación: dila en voz alta">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-lg font-bold" data-testid="activation">
              {w.activation.en}
            </p>
            <p className="text-sm text-soft">{w.activation.es}</p>
          </div>
          <Listen text={w.activation.en} />
        </div>
        <p className="text-xs text-soft">Escúchala y repítela en voz alta una vez, sin mirar. Así arrancas la charla con la boca ya caliente.</p>
      </Step>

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
