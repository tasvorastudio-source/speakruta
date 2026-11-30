import { useEffect } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { LogoMark } from './Logo';
import { Speaker } from './Icons';

export default function TutorBubble({ en, autoSpeak = true }) {
  const { supported, speaking, speak } = useSpeechSynthesis();

  useEffect(() => {
    if (autoSpeak) speak(en, 'en-US');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [en, autoSpeak]);

  return (
    <div className="flex items-start gap-3 animate-fade-up">
      <div className="mt-1 shrink-0 rounded-2xl bg-primary/10 p-2">
        <LogoMark size={28} />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-line bg-bg p-4">
        <p className="text-[17px] font-medium leading-snug sm:text-lg">{en}</p>
        {supported && (
          <button
            type="button"
            onClick={() => speak(en, 'en-US')}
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
