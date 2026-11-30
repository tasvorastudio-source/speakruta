import { detectEnv } from '../lib/audio';

function permissionSteps(env) {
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

export default function MicHelp({ reason, onRetry }) {
  const env = detectEnv();
  const blocked = ['not-allowed', 'service-not-allowed', 'denied'].includes(reason);

  let title;
  let steps;
  if (blocked) {
    title = 'El micrófono está bloqueado';
    steps = permissionSteps(env);
  } else if (reason === 'none' || reason === 'audio-capture') {
    title = 'No encuentro ningún micrófono';
    steps = ['Conecta unos auriculares con micro o comprueba que tu dispositivo tiene uno activo.', 'Mientras tanto puedes pulsar «Prefiero escribir».'];
  } else if (reason === 'no-speech') {
    title = 'No te he oído';
    steps = ['Acércate un poco al micro y habla con calma.', 'Si hay mucho ruido, pulsa «Prefiero escribir».'];
  } else if (reason === 'network') {
    title = 'El reconocimiento de voz no responde';
    steps = ['Comprueba tu conexión a internet y reinténtalo.', 'Puedes seguir con «Prefiero escribir».'];
  } else if (reason === 'unsupported' || env.firefox) {
    title = 'Tu navegador no admite reconocimiento de voz';
    steps = ['Abre SpeakRuta en Chrome, Edge o Safari para hablar.', 'Mientras tanto puedes escribir tus respuestas.'];
  } else {
    title = 'No he podido activar el micrófono';
    steps = ['Reinténtalo en unos segundos.', 'Si sigue fallando, pulsa «Prefiero escribir».'];
  }

  return (
    <div role="alert" className="space-y-2 rounded-2xl border border-sun/50 bg-sun/15 p-4 text-sm animate-pop">
      <p className="font-bold">🎙️ {title}</p>
      <ul className="list-disc space-y-1 pl-5 text-soft">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {onRetry && reason !== 'unsupported' && (
        <button type="button" onClick={onRetry} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm">
          {blocked ? 'Ya lo he activado, reintentar' : 'Volver a intentarlo'}
        </button>
      )}
    </div>
  );
}
