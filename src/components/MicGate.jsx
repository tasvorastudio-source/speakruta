import { useEffect, useRef, useState } from 'react';
import { queryMicState, watchMicPermission, detectEnv } from '../lib/audio';
import { initAudio } from '../lib/audioEngine';
import { permissionSteps } from './MicHelp';
import { LogoMark } from './Logo';
import { Mic } from './Icons';

// Pantalla BLOQUEANTE: sin micrófono no se puede usar SpeakRuta (hablar es lo que mide tu nivel).
export default function MicGate({ reason, onGranted }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const doneRef = useRef(false);
  const env = detectEnv();

  const grant = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onGranted();
  };

  const retry = async () => {
    setBusy(true);
    setMsg('');
    const r = await initAudio(); // dentro del toque: reabre el micro y desbloquea el audio
    setBusy(false);
    if (r === 'ok') grant();
    else if (r === 'none') setMsg('Sigo sin encontrar ningún micrófono disponible (o lo está usando otra app).');
    else setMsg('Todavía no tengo acceso al micrófono. Actívalo en los ajustes del navegador y vuelve a pulsar.');
  };

  // Si el usuario pulsa "Permitir" en el navegador, avanzamos solos.
  useEffect(() => {
    if (reason === 'unsupported') return undefined;
    const off = watchMicPermission((state) => state === 'granted' && retry());
    const onFocus = async () => (await queryMicState()) === 'granted' && retry();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      off();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reason]);

  const unsupported = reason === 'unsupported';
  const none = reason === 'none';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-bg p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="gate-mic-title"
      data-testid="mic-gate"
    >
      <div className="card w-full max-w-md space-y-5 text-center animate-pop">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-coral text-white shadow-pop">
          <Mic width={30} height={30} />
        </span>
        <div className="space-y-2">
          <h2 id="gate-mic-title" className="text-2xl font-extrabold">
            {unsupported ? 'Tu navegador no admite grabar audio' : none ? 'No encuentro tu micrófono' : 'Necesitamos tu micrófono'}
          </h2>
          <p className="text-soft">
            {unsupported
              ? 'SpeakRuta mide tu fluidez hablando y necesita poder grabar audio. Ábrela en una versión reciente de Chrome, Edge, Firefox o Safari (iOS 14.5 o superior).'
              : none
                ? 'Conecta un micrófono (o unos auriculares con micro), cierra otras apps que lo usen y vuelve a intentarlo.'
                : 'SpeakRuta es una app para hablar: sin micrófono no podemos medir tu inglés real. No puedes continuar hasta que lo actives.'}
          </p>
        </div>

        {!unsupported && !none && (
          <ul className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-left text-sm text-soft">
            {permissionSteps(env).map((s, i) => (
              <li key={s} className="flex gap-2">
                <span className="font-bold text-primary">{i + 1}.</span>
                {s}
              </li>
            ))}
          </ul>
        )}

        {msg && (
          <p role="alert" className="rounded-xl bg-berry/10 px-3 py-2 text-sm font-medium text-berry">
            {msg}
          </p>
        )}

        {!unsupported && (
          <button type="button" onClick={retry} disabled={busy} className="btn-primary w-full text-base">
            {busy ? 'Comprobando…' : 'Ya lo he activado, reintentar'}
          </button>
        )}
        <div className="flex items-center justify-center gap-2 text-xs text-soft">
          <LogoMark size={18} /> SpeakRuta
        </div>
      </div>
    </div>
  );
}
