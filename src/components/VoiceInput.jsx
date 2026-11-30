import useSpeechRecognition from '../hooks/useSpeechRecognition';
import { Mic, Arrow } from './Icons';

const ERRORS = {
  'not-allowed': 'No tengo permiso para usar el micrófono. Actívalo en el navegador o escribe tu respuesta.',
  'service-not-allowed': 'No tengo permiso para usar el micrófono. Escribe tu respuesta.',
  'no-speech': 'No te he oído. Prueba otra vez o escribe tu respuesta.',
  'audio-capture': 'No encuentro ningún micrófono. Escribe tu respuesta.',
  network: 'El reconocimiento de voz no está disponible ahora. Escribe tu respuesta.',
};

/**
 * Voz → texto + campo editable. Si hay ruido o el micro falla, se puede escribir.
 */
export default function VoiceInput({
  value,
  onChange,
  onSubmit,
  submitLabel = 'Enviar respuesta',
  placeholder = 'Habla o escribe tu respuesta en inglés…',
  lang = 'en-US',
}) {
  const { supported, listening, interim, error, start, stop } = useSpeechRecognition({
    lang,
    onFinal: (t) => onChange(value ? `${value} ${t}` : t),
  });

  const submit = () => {
    if (listening) stop();
    if (value.trim()) onSubmit();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          {listening && <span className="absolute inset-0 rounded-full bg-coral animate-pulse-ring" />}
          <button
            type="button"
            onClick={listening ? stop : start}
            disabled={!supported}
            aria-pressed={listening}
            aria-label={listening ? 'Parar de escuchar' : 'Empezar a hablar'}
            className="relative flex h-16 w-16 items-center justify-center rounded-full bg-coral text-white shadow-pop transition active:scale-95 disabled:cursor-not-allowed disabled:bg-soft/40"
          >
            <Mic width={28} height={28} />
          </button>
        </div>
        <div className="min-w-0 text-sm">
          <p className="font-semibold">
            {!supported ? 'Micrófono no disponible' : listening ? 'Te escucho… toca para parar' : 'Toca el micro y habla'}
          </p>
          <p className="truncate text-soft">{interim || (supported ? 'O escribe abajo si hay ruido.' : 'Escribe tu respuesta abajo.')}</p>
        </div>
      </div>

      {!supported && (
        <p className="rounded-xl bg-sun/15 px-3 py-2 text-sm text-ink">
          Tu navegador no admite reconocimiento de voz (prueba Chrome, Edge o Safari). Puedes escribir tu respuesta.
        </p>
      )}
      {error && ERRORS[error] && <p className="rounded-xl bg-berry/10 px-3 py-2 text-sm text-berry">{ERRORS[error]}</p>}

      <label className="block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-soft">
          Tu respuesta (puedes editarla)
        </span>
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          className="field resize-none"
        />
      </label>

      <button type="button" onClick={submit} disabled={!value.trim()} className="btn-primary w-full">
        {submitLabel} <Arrow width={18} height={18} />
      </button>
    </div>
  );
}
