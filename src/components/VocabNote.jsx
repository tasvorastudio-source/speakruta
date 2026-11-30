import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Speaker } from './Icons';

// Aviso de palabras que el usuario dijo en español: cómo se dicen en inglés nativo (y quedan para reforzar).
export default function VocabNote({ items }) {
  const { supported, speak } = useSpeechSynthesis();
  if (!items?.length) return null;
  return (
    <div className="space-y-2 rounded-2xl border border-sky/40 bg-sky/10 p-4 animate-pop" data-testid="vocab-note">
      <p className="text-xs font-bold uppercase tracking-wide text-sky">Dijiste algo en español · anotado para reforzar</p>
      <ul className="space-y-1.5">
        {items.map((v) => (
          <li key={v.es} className="flex items-center gap-2 text-sm">
            <span>
              «{v.es}» → en inglés se dice <strong className="text-ink">«{v.en}»</strong>
            </span>
            {supported && (
              <button
                type="button"
                onClick={() => speak(v.en, 'en-US', 0.85)}
                aria-label={`Escuchar: ${v.en}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky/20 text-sky hover:bg-sky/30"
              >
                <Speaker width={16} height={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
