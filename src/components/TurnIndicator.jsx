// Indicador de transición del turno: Escuchando… → Pensando respuesta… → Hablando…
// Así nunca hay una sensación de silencio vacío entre turnos.
const STEPS = [
  ['listening', 'Escuchando…', 'bg-coral'],
  ['thinking', 'Pensando respuesta…', 'bg-sun'],
  ['speaking', 'Hablando…', 'bg-primary'],
];

export default function TurnIndicator({ state }) {
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Estado del turno" data-testid="turn-indicator" data-state={state || 'idle'}>
      {STEPS.map(([id, label, dot]) => {
        const active = state === id;
        return (
          <li
            key={id}
            data-active={active ? 'true' : 'false'}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              active ? 'border-transparent bg-ink text-bg shadow-card' : 'border-line bg-surface text-soft'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${active ? `${dot} animate-pulse` : 'bg-line'}`} aria-hidden="true" />
            {label}
          </li>
        );
      })}
    </ol>
  );
}
