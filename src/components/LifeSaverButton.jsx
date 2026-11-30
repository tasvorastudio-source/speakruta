import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Globe, Speaker } from './Icons';

// Botón salvavidas: traduce al instante y anima a responder en inglés como pueda.
export default function LifeSaverButton({ es, open, onOpen }) {
  const { supported, speak } = useSpeechSynthesis();

  return (
    <div className="space-y-3">
      <button type="button" onClick={onOpen} className="btn-sky w-full text-base" aria-expanded={open}>
        <Globe />
        No entiendo / Ver en español
      </button>
      {open && (
        <div className="animate-pop rounded-2xl border border-sky/30 bg-sky/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky">En español</p>
          <p className="mt-1 text-base font-medium">{es}</p>
          <p className="mt-2 text-sm text-soft">
            Ahora responde en inglés como puedas, aunque sea con 3 palabras. No hay respuestas malas.
          </p>
          {supported && (
            <button
              type="button"
              onClick={() => speak(es, 'es-ES', 1)}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky hover:underline"
            >
              <Speaker width={15} height={15} /> Escuchar en español
            </button>
          )}
        </div>
      )}
    </div>
  );
}
