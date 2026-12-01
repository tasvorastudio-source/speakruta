import { detectEnv } from '../lib/audio';

export function permissionSteps(env = detectEnv()) {
  if (env.ios) {
    return [
      'Toca «aA» (o el icono de ajustes) en la barra de direcciones → Ajustes del sitio web → Micrófono → Permitir.',
      'Comprueba que el dictado está activado: Ajustes → General → Teclado → Activar dictado.',
      'Vuelve aquí y pulsa «Ya lo he activado».',
    ];
  }
  if (env.android) {
    return [
      'Toca el candado (o el icono de ajustes) junto a la dirección → Permisos → Micrófono → Permitir.',
      'Vuelve aquí y pulsa «Ya lo he activado».',
    ];
  }
  if (env.safari) {
    return [
      'En Safari: menú Safari → Ajustes → Sitios web → Micrófono → elige «Permitir» para esta web.',
      'Vuelve aquí y pulsa «Ya lo he activado».',
    ];
  }
  return [
    'Pulsa el candado (o el icono de ajustes) a la izquierda de la dirección → Micrófono → Permitir.',
    'Si no ves el micro, recarga la página y acepta el aviso del navegador.',
    'Pulsa «Ya lo he activado».',
  ];
}

// Avisos NO bloqueantes durante la conversación (el bloqueo por permiso lo gestiona MicGate).
export default function MicHelp({ reason, onRetry }) {
  let title;
  let steps;
  if (reason === 'no-speech') {
    title = 'No te he oído';
    steps = ['Acércate un poco al micro y habla con calma.', 'Pulsa el micro para volver a intentarlo, o usa «Me interrumpieron» para reiniciar.'];
  } else if (reason === 'audio-capture') {
    title = 'No encuentro ningún micrófono';
    steps = ['Conecta unos auriculares con micro o comprueba que tu dispositivo tiene uno activo.'];
  } else if (reason === 'transcribe-failed') {
    title = 'No he podido enviar tu audio';
    steps = ['Comprueba tu conexión a internet y pulsa «Volver a intentarlo»: reenviaré tu misma grabación.'];
  } else if (reason === 'session-expired') {
    title = 'Tu sesión ha caducado';
    steps = ['Recarga la página para empezar de nuevo.'];
  } else if (reason === 'network') {
    title = 'El reconocimiento de voz no responde';
    steps = ['Comprueba tu conexión a internet y reinténtalo.'];
  } else if (reason === 'start-failed') {
    title = 'El micro no ha arrancado';
    steps = ['Pulsa el micro para activarlo. Algunos navegadores necesitan un toque tuyo para empezar a grabar.'];
  } else {
    title = 'No he podido activar el micrófono';
    steps = ['Pulsa el micro para reintentarlo.'];
  }

  return (
    <div role="alert" className="space-y-2 rounded-2xl border border-sun/50 bg-sun/15 p-4 text-sm animate-pop">
      <p className="font-bold">🎙️ {title}</p>
      <ul className="list-disc space-y-1 pl-5 text-soft">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm">
          Volver a intentarlo
        </button>
      )}
    </div>
  );
}
