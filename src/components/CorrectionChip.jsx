import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { Speaker } from './Icons';

// Corrección breve del último turno: lo que dijiste → cómo lo dice un nativo (con 🔊).
export default function CorrectionChip({ correction }) {
  const { speak } = useSpeechSynthesis();
  if (!correction) return null;
  return (
    <div className="space-y-1 rounded-2xl border border-mint/40 bg-mint/10 p-3 text-sm animate-pop" data-testid="correction">
      <p className="text-xs font-bold uppercase tracking-wide text-mint">Se dice así</p>
      <p className="flex flex-wrap items-center gap-2">
        <strong className="text-base text-ink">«{correction.native}»</strong>
        <button
          type="button"
          onClick={() => speak(correction.native, 'en-US')}
          aria-label={`Escuchar nativo: ${correction.native}`}
          className="inline-flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-1 text-xs font-semibold text-mint hover:bg-mint/30"
        >
          <Speaker width={14} height={14} /> 🔊
        </button>
      </p>
      <p className="text-soft">
        Dijiste: «{correction.said}»{correction.why ? ` · ${correction.why}` : ''}
      </p>
    </div>
  );
}
