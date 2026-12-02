import { useEffect, useRef, useState } from 'react';
import useVoiceTurn from '../hooks/useVoiceTurn';
import { checkMicPermission } from '../lib/audio';
import TutorBubble from './TutorBubble';
import LifeSaverButton from './LifeSaverButton';
import MicHelp from './MicHelp';
import TurnIndicator from './TurnIndicator';
import { Mic, Speaker } from './Icons';
import { DEMO } from '../lib/demo';

const STATUS = {
  speaking: { label: 'El tutor está hablando…', sub: 'Cuando termine, tu micro se activará solo.' },
  listening: { label: 'Te escucho…', sub: 'Habla con calma: tras 1,8 s de pausa envío tu respuesta solo.' },
  transcribing: { label: 'Pensando respuesta…', sub: 'Estoy entendiendo lo que has dicho.' },
  sending: { label: 'Pensando respuesta…', sub: '' },
  idle: { label: 'Toca el micro para hablar', sub: '' },
};

/**
 * Un turno completo, SOLO por voz y manos libres: el tutor habla, el micro se activa solo y tu respuesta
 * se envía tras una pausa de 1,8 s. Sin cuadro de texto. Solo hay dos rescates discretos:
 * "Ya terminé" (por si hay ruido) y "Me interrumpieron (reiniciar turno)".
 */
export default function ConversationTurn({ tutorEn, tutorEs, top, mid, bottom, onAnswer, onMicBlocked, resumeKey, onVocab, demoAnswer, onRestart }) {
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
    if (!blockedError) return undefined;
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
    else if (v.phase === 'idle') v.startListening();
  };
  const showHelp = v.error && !blockedError;
  const busy = v.phase === 'transcribing' || v.phase === 'sending';
  const indicator = v.phase === 'speaking' ? 'speaking' : v.phase === 'listening' ? 'listening' : busy ? 'thinking' : null;

  return (
    <div className="space-y-5">
      {top}
      <TutorBubble en={tutorEn} speaking={v.phase === 'speaking'} onReplay={v.replay} />
      {mid}

      <LifeSaverButton
        es={tutorEs}
        tutorLine={tutorEn}
        open={help}
        onOpen={() => {
          setHelp(true);
          v.onHelp();
        }}
        onDoubtStart={v.holdForDoubt}
        onDoubtDone={v.startListening}
        onVocab={onVocab}
      />

      {showHelp && <MicHelp reason={v.error} onRetry={v.retry} />}

      <div className="space-y-3" aria-live="polite">
        <TurnIndicator state={indicator} />
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-bg p-4">
          <div className="relative shrink-0">
            {v.phase === 'listening' && <span className="absolute inset-0 rounded-full bg-coral animate-pulse-ring" />}
            <button
              type="button"
              onClick={circleAction}
              disabled={busy || v.phase === 'listening'}
              aria-label={status.label}
              data-testid="mic-button"
              className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-pop transition active:scale-95 disabled:opacity-80 ${
                v.phase === 'speaking' ? 'bg-primary' : 'bg-coral'
              }`}
            >
              {v.phase === 'speaking' ? <Speaker width={28} height={28} className="animate-pulse" /> : <Mic width={28} height={28} />}
            </button>
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-bold">
              {v.held && v.phase === 'idle' ? 'Micro en pausa mientras escribes tu duda' : needsTap && v.phase === 'idle' ? 'Micro listo: toca y habla' : status.label}
            </p>
            <p className="text-soft">
              {v.held && v.phase === 'idle'
                ? 'Cuando recibas la respuesta, el micro vuelve solo (o pulsa «Seguir hablando»).'
                : needsTap && v.phase === 'idle'
                  ? 'Tu navegador necesita un toque tuyo para activar el micro.'
                  : status.sub}
            </p>
            {v.phase === 'listening' && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <div className="h-full rounded-full bg-coral transition-[width] duration-100" style={{ width: `${Math.round(v.level * 100)}%` }} data-testid="level" />
              </div>
            )}
          </div>
        </div>

        {v.heard && (
          <p className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-base italic" data-testid="heard">
            “{v.heard}”
          </p>
        )}

        {DEMO && (
          <button
            type="button"
            onClick={() => onAnswer(demoAnswer || 'I think it is a great opportunity for my career and I would like to learn more.', false, { confidence: 0.85, secondsBeforeSpeaking: 1.5, speakingSeconds: 6 })}
            className="btn-ghost mx-auto flex !min-h-[40px] !px-4 !py-2 text-sm"
            data-testid="demo-answer"
          >
            🛠️ Simular mi respuesta (sin micro)
          </button>
        )}

        {/* Rescates discretos: sin botón de pausa */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {v.phase === 'listening' && (
            <button type="button" onClick={v.finishNow} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm" data-testid="finish-now">
              Ya terminé
            </button>
          )}
          {(
            <button
              type="button"
              onClick={() => {
                v.restartTurn(); // descarta el audio y vuelve a decir la pregunta (desde la caché: 0 € de API)
                onRestart?.(); // y el reloj de clase vuelve al segundo en que empezó el turno
              }}
              className="text-sm text-soft underline underline-offset-4 hover:text-primary"
              data-testid="restart-turn"
            >
              Me interrumpieron (reiniciar turno)
            </button>
          )}
        </div>
      </div>

      {bottom}
    </div>
  );
}
