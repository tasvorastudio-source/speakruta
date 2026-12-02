import { useEffect, useRef, useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Bolt, Check, Close, Speaker } from './Icons';

const SECONDS = 5;

/** Frases de la ronda: hasta 5 de los fallos REALES de toda la clase (idea en español → solución nativa), variando el tipo. */
export function buildBlitzItems(turns) {
  const all = [];
  const seen = new Set();
  for (const t of turns) {
    const list = t.faults?.length ? t.faults : t.correction ? [t.correction] : [];
    for (const c of list) {
      if (!c?.es || !c?.native) continue;
      const k = c.native.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      all.push({ es: c.es, native: c.native, said: c.said, type: c.type });
    }
  }
  const items = [];
  const types = new Set();
  for (const it of all) {
    if (items.length < 5 && !types.has(it.type)) {
      items.push(it);
      types.add(it.type);
    }
  }
  for (const it of all) if (items.length < 5 && !items.includes(it)) items.push(it);
  return items;
}

// Fase 3 · ⚡ Ronda Relámpago de Reflejos (hasta 5 frases, coste 0 €): cuenta atrás de 5 s por frase y autoevaluación.
export default function BlitzRound({ items, onFinish }) {
  const { speak } = useSpeechSynthesis();
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(SECONDS * 1000);
  const [revealed, setRevealed] = useState(false);
  const results = useRef([]);
  const item = items[idx];

  useEffect(() => {
    if (!started || revealed) return undefined;
    const t0 = Date.now();
    setLeft(SECONDS * 1000);
    const id = setInterval(() => {
      const rest = SECONDS * 1000 - (Date.now() - t0);
      if (rest <= 0) {
        clearInterval(id);
        setLeft(0);
        setRevealed(true);
      } else setLeft(rest);
    }, 100);
    return () => clearInterval(id);
  }, [started, idx, revealed]);

  const grade = (ok) => {
    results.current = [...results.current, { es: item.es, native: item.native, ok }];
    if (idx + 1 >= items.length) onFinish(results.current);
    else {
      setIdx(idx + 1);
      setRevealed(false);
    }
  };

  const R = 44;
  const C = 2 * Math.PI * R;
  const secs = Math.ceil(left / 1000);

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="blitz-title">
      <header>
        <p className="chip !bg-sun/25 !text-[#a06a00] dark:!text-sun">
          <Bolt width={14} height={14} /> Coste 0 €
        </p>
        <h3 id="blitz-title" className="mt-2 text-xl font-bold">
          ⚡ Ronda Relámpago de Reflejos · hasta 5 frases
        </h3>
        <p className="mt-1 text-sm text-soft">Pon a prueba los fallos que acabas de cometer: tienes 5 segundos por frase.</p>
      </header>

      {!started ? (
        <div className="space-y-3 text-center">
          <p className="text-sm">
            Verás una idea en español. Cuando corra el reloj, <strong>dila en voz alta en inglés</strong> sin dudar. Al acabar el tiempo se destapa la
            solución nativa para que te autoevalúes.
          </p>
          <p className="text-xs text-soft">{items.length} {items.length === 1 ? 'frase' : 'frases'} · sin grabar tu voz</p>
          <button type="button" onClick={() => setStarted(true)} className="btn-primary w-full text-base" data-testid="blitz-start">
            ¡Vamos! <Bolt width={18} height={18} />
          </button>
        </div>
      ) : (
        <div className="space-y-5 text-center" key={idx}>
          <p className="text-xs font-bold uppercase tracking-wide text-soft">
            Frase {idx + 1} de {items.length}
          </p>
          <p className="font-display text-3xl font-extrabold leading-tight" data-testid="blitz-es">
            {item.es}
          </p>

          {!revealed ? (
            <div className="mx-auto flex h-28 w-28 items-center justify-center" aria-live="polite">
              <svg viewBox="0 0 100 100" className="absolute h-28 w-28 -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" className="stroke-line" />
                <circle
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  className="stroke-coral"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - left / (SECONDS * 1000))}
                />
              </svg>
              <span className="relative font-display text-4xl font-extrabold" data-testid="blitz-count">
                {secs}
              </span>
            </div>
          ) : (
            <div className="space-y-3 animate-pop" data-testid="blitz-reveal">
              <div className="rounded-2xl border border-mint/40 bg-mint/10 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-mint">Así lo dice un nativo</p>
                <p className="mt-1 font-display text-2xl font-bold">{item.native}</p>
                <button
                  type="button"
                  onClick={() => speak(item.native, 'en-US')}
                  aria-label={`Escuchar nativo: ${item.native}`}
                  className="mt-2 inline-flex items-center gap-1 rounded-full bg-mint/20 px-3 py-1.5 text-sm font-semibold text-mint hover:bg-mint/30"
                >
                  <Speaker width={16} height={16} /> 🔊 Escuchar
                </button>
              </div>
              <p className="text-sm text-soft">¿Lo dijiste bien?</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => grade(true)} className="btn-ghost !border-mint !text-mint" data-testid="blitz-ok">
                  <Check width={18} height={18} /> Lo dije bien
                </button>
                <button type="button" onClick={() => grade(false)} className="btn-ghost !border-berry !text-berry" data-testid="blitz-fail">
                  <Close width={18} height={18} /> Me falló
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
