import { LogoMark } from './Logo';
import { Speaker } from './Icons';

export function TutorBubble({ en, speaking, onReplay }) {
  return (
    <div className="flex items-start gap-3 animate-fade-up">
      <div className="mt-1 shrink-0 rounded-2xl bg-primary/10 p-2">
        <LogoMark size={28} />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-line bg-bg p-4">
        <p className="text-[17px] font-medium leading-snug sm:text-lg">{en}</p>
        {onReplay && (
          <button
            type="button"
            onClick={onReplay}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
          >
            <Speaker width={15} height={15} className={speaking ? 'animate-pulse' : ''} />
            {speaking ? 'Hablando…' : 'Escuchar de nuevo'}
          </button>
        )}
      </div>
    </div>
  );
}

// El tutor "está pensando" mientras la IA prepara la siguiente pregunta.
export function ThinkingBubble({ label = 'El tutor está pensando…' }) {
  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      <div className="shrink-0 rounded-2xl bg-primary/10 p-2">
        <LogoMark size={28} />
      </div>
      <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-bg px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-bounce rounded-full bg-primary"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
        <span className="ml-1 text-sm text-soft">{label}</span>
      </div>
    </div>
  );
}

export default TutorBubble;
