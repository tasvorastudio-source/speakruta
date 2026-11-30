import { useEffect, useRef, useState } from 'react';
import useVoiceTurn from '../hooks/useVoiceTurn';
import { checkMicPermission } from '../lib/audio';
import TutorBubble from './TutorBubble';
import LifeSaverButton from './LifeSaverButton';
import MicHelp from './MicHelp';
import { Mic, Speaker } from './Icons';

const STATUS = {
  speaking: { label: 'El tutor está hablando…', sub: 'Cuando termine, tu micro se activará solo.' },
  listening: { label: 'Te escucho…', sub: 'Habla con calma: enviaré tu respuesta cuando hagas una pausa.' },
  sending: { label: 'Enviando tu respuesta…', sub: '' },
  idle: { label: 'Toca el micro para hablar', sub: '' },
};

/**
 * Un turno completo, SOLO por voz: el tutor habla, el micro se activa solo y la respuesta
 * se envía tras una pausa natural. No hay cuadro de texto: hablar es lo que mide tu nivel.
 */
export default function ConversationTurn({ tutorEn, tutorEs, top, mid, bottom, onAnswer, onMicBlocked, resumeKey }) {
  const [help, setHelp] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const helpRef = useRef(false);
  helpRef.current = help;

  const v = useVoiceTurn({
    text: tutorEn,
    onSubmit: (t, meta) => onAnswer(t, helpRef.current, meta),
  });

  // Si el micro falla por permiso: ¿está bloqueado de verdad o solo hace falta un toque?
  const blockedError = v.error === 'not-allowed' || v.error === 'service-not-allowed';
  useEffect(() => {
    if (!blockedError) return;
    let cancelled = false;
    checkMicPermission().then((s) => {
      if (cancelled) return;
      if (s === 'denied') onMicBlocked?.();
      else setNeedsTap(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockedError]);

  // Tras concederse el permiso en la pantalla de bloqueo: micro listo, el usuario lo activa con un toque.
  const firstKey = useRef(resumeKey);
  useEffect(() => {
    if (resumeKey === firstKey.current) return;
    v.toIdle();
    setNeedsTap(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeKey]);

  const status = STATUS[v.phase];
  const circleAction = () => {
    setNeedsTap(false);
    if (v.phase === 'speaking') v.skipSpeech();
    else if (v.phase === 'listening') v.finishNow();
    else if (v.phase === 'idle') v.startListening();
  };
  const showHelp = v.error && !blockedError;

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

      {showHelp && <MicHelp reason={v.error} onRetry={v.retry} />}

      <div className="space-y-3" aria-live="polite">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-bg p-4">
          <div className="relative shrink-0">
            {v.phase === 'listening' && <span className="absolute inset-0 rounded-full bg-coral animate-pulse-ring" />}
            <button
              type="button"
              onClick={circleAction}
              disabled={v.phase === 'sending'}
              aria-label={status.label}
              data-testid="mic-button"
              className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-pop transition active:scale-95 disabled:opacity-60 ${
                v.phase === 'speaking' ? 'bg-primary' : 'bg-coral'
              }`}
            >
              {v.phase === 'speaking' ? <Speaker width={28} height={28} className="animate-pulse" /> : <Mic width={28} height={28} />}
            </button>
          </div>
          <div className="min-w-0 text-sm">
            <p className="font-bold">{needsTap && v.phase === 'idle' ? 'Micro listo: toca y habla' : status.label}</p>
            <p className="text-soft">
              {needsTap && v.phase === 'idle' ? 'Tu navegador necesita un toque tuyo para activar el micro.' : status.sub}
            </p>
          </div>
        </div>
        {v.heard && (
          <p className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-base italic" data-testid="heard">
            “{v.heard}”
          </p>
        )}
      </div>

      {bottom}
    </div>
  );
}
