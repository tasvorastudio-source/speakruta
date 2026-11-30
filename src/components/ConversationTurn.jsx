import { useRef, useState } from 'react';
import useVoiceTurn from '../hooks/useVoiceTurn';
import TutorBubble from './TutorBubble';
import LifeSaverButton from './LifeSaverButton';
import MicHelp from './MicHelp';
import { Arrow, Keyboard, Mic, Speaker } from './Icons';

const STATUS = {
  speaking: { label: 'El tutor está hablando…', sub: 'Cuando termine, tu micro se activará solo.' },
  listening: { label: 'Te escucho…', sub: 'Habla con calma: enviaré tu respuesta cuando hagas una pausa.' },
  sending: { label: 'Enviando tu respuesta…', sub: '' },
  idle: { label: 'Toca el micro para hablar', sub: 'O pulsa «Prefiero escribir».' },
};

/**
 * Un turno completo: el tutor habla, el micro se activa solo y la respuesta se envía
 * tras una pausa natural. El cuadro de texto queda oculto tras «Prefiero escribir».
 */
export default function ConversationTurn({
  tutorEn,
  tutorEs,
  top,
  mid,
  bottom,
  typing,
  onTypingChange,
  onAnswer,
  micIssue,
  onFixMic,
}) {
  const [help, setHelp] = useState(false);
  const [draft, setDraft] = useState('');
  const helpRef = useRef(false);
  helpRef.current = help;

  const v = useVoiceTurn({
    text: tutorEn,
    voiceMode: !typing,
    onSubmit: (t) => onAnswer(t, helpRef.current),
  });

  const submitTyped = () => {
    const t = draft.trim();
    if (!t) return;
    v.stopAll();
    onAnswer(t, helpRef.current);
  };

  const status = STATUS[v.phase];
  const circleAction = () => {
    if (v.phase === 'speaking') v.skipSpeech();
    else if (v.phase === 'listening') v.finishNow();
    else if (v.phase === 'idle') v.startListening();
  };
  const issue = v.error || micIssue;

  return (
    <div className="space-y-5">
      {top}
      <TutorBubble en={tutorEn} speaking={v.phase === 'speaking'} onReplay={v.replay} />
      {mid}

      <LifeSaverButton
        es={tutorEs}
        open={help}
        onOpen={() => {
          setHelp(true);
          v.onHelp();
        }}
      />

      {issue && (
        <MicHelp
          reason={issue}
          onRetry={v.error ? v.retry : onFixMic}
        />
      )}

      {!typing ? (
        <div className="space-y-3" aria-live="polite">
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-bg p-4">
            <div className="relative shrink-0">
              {v.phase === 'listening' && <span className="absolute inset-0 rounded-full bg-coral animate-pulse-ring" />}
              <button
                type="button"
                onClick={circleAction}
                disabled={v.phase === 'sending'}
                aria-label={status.label}
                className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-pop transition active:scale-95 disabled:opacity-60 ${
                  v.phase === 'speaking' ? 'bg-primary' : 'bg-coral'
                }`}
              >
                {v.phase === 'speaking' ? <Speaker width={28} height={28} className="animate-pulse" /> : <Mic width={28} height={28} />}
              </button>
            </div>
            <div className="min-w-0 text-sm">
              <p className="font-bold">{status.label}</p>
              {status.sub && <p className="text-soft">{status.sub}</p>}
            </div>
          </div>
          {v.heard && (
            <p className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-base italic" data-testid="heard">
              “{v.heard}”
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              v.stopAll();
              onTypingChange(true);
            }}
            className="mx-auto flex items-center gap-1.5 text-sm text-soft underline-offset-4 hover:text-primary hover:underline"
          >
            <Keyboard width={16} height={16} /> Prefiero escribir
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-soft">Tu respuesta en inglés</span>
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitTyped();
                }
              }}
              placeholder="Escribe tu respuesta…"
              className="field resize-none"
            />
          </label>
          <button type="button" onClick={submitTyped} disabled={!draft.trim()} className="btn-primary w-full">
            Enviar respuesta <Arrow width={18} height={18} />
          </button>
          <button
            type="button"
            onClick={() => onTypingChange(false)}
            className="mx-auto flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <Mic width={16} height={16} /> Volver a hablar con el micro
          </button>
        </div>
      )}

      {bottom}
    </div>
  );
}
