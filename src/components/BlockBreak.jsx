import { useEffect, useState } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Arrow, Speaker } from './Icons';

const BREAK_SECONDS = 10;
const PRIORITY = { tense: 0, grammar: 1, spanish_word: 2, vocabulary: 3, connector: 4, fluency: 5, comprehension: 6 };

/** Los 2-3 fallos más importantes de los turnos ya hechos (sin repetir), por prioridad de tipo y orden de aparición. */
export function topFaults(turns, max = 3) {
  const seen = new Set();
  const all = [];
  turns.forEach((t, ti) => {
    const list = t.faults?.length ? t.faults : t.correction ? [t.correction] : [];
    list.forEach((f, fi) => {
      const key = String(f?.native || '').toLowerCase();
      if (!f?.native || seen.has(key)) return;
      seen.add(key);
      all.push({ ...f, context: t.learner, order: ti * 10 + fi });
    });
  });
  return all.sort((a, b) => (PRIORITY[a.type] ?? 9) - (PRIORITY[b.type] ?? 9) || a.order - b.order).slice(0, max);
}

// Respiro visual entre el Bloque 1 y el Bloque 2 (coste 0 €: sin llamadas a la IA ni voz nueva).
export default function BlockBreak({ faults, say, onContinue }) {
  const { speak } = useSpeechSynthesis();
  const [left, setLeft] = useState(BREAK_SECONDS);

  // Despedida del tutor al cerrar el Bloque 1 (texto fijo; voz nova firmada por el servidor)
  useEffect(() => {
    if (say) speak(say, 'es-ES');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="space-y-4 animate-fade-up" data-testid="block-break">
      {say && (
        <p className="rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm font-medium" data-testid="block-say">
          {say}
        </p>
      )}
      <div className="space-y-1">
        <p className="chip !bg-mint/15 !text-mint">Bloque 1/2 completado</p>
        <h4 className="text-lg font-bold">{faults.length ? 'Respira y mira lo más importante a corregir' : '¡Bloque limpio! No hay fallos importantes'}</h4>
        <p className="text-sm text-soft">
          {faults.length ? 'Estos son tus fallos clave de los turnos 1 a 4. Léelos con calma:' : 'Sigue así: en el Bloque 2 subimos la dificultad.'}
        </p>
      </div>

      {faults.map((f, i) => (
        <article key={i} className="space-y-1.5 rounded-2xl border border-line bg-bg p-4 text-sm" data-testid="break-fault">
          <p>
            <span className="block text-xs font-bold uppercase text-soft">Lo que dijiste</span>
            <span className="text-soft">{f.context && f.context !== f.said ? `«${f.context}»` : ''}</span>
            {f.context && f.context !== f.said ? <br /> : null}
            <span className="font-semibold text-berry">Fallo: «{f.said}»</span>
          </p>
          <p>
            <span className="block text-xs font-bold uppercase text-soft">Un nativo lo dice así</span>
            <strong>«{f.native}»</strong>{' '}
            <button
              type="button"
              onClick={() => speak(f.native, 'en-US')}
              aria-label={`Escuchar nativo: ${f.native}`}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-1 text-xs font-semibold text-mint hover:bg-mint/30"
            >
              <Speaker width={14} height={14} /> 🔊
            </button>
          </p>
          {(f.explain || f.why) && (
            <p className="text-soft">
              <span className="font-semibold">Qué pasó: </span>
              {f.explain || f.why}
            </p>
          )}
        </article>
      ))}

      <button type="button" onClick={onContinue} disabled={left > 0} className="btn-primary w-full text-base" data-testid="to-block-2">
        {left > 0 ? `Respira… ${left}s` : (
          <>
            Continuar al Bloque 2 (Giro de dificultad) <Arrow width={18} height={18} />
          </>
        )}
      </button>
    </div>
  );
}
