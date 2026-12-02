// Barra flotante de administrador (solo con ?demo=1): salta a cualquier fase del mapa con datos de prueba, sin gastar API.
const STEPS = [
  ['diag', 'Diagnóstico'],
  ['warmup', 'Calentamiento'],
  ['block1', 'Bloque 1'],
  ['break', 'Respiro Visual'],
  ['block2', 'Bloque 2'],
  ['blitz', 'Ronda Relámpago 5 fallos'],
  ['pdf', 'PDF Final con Apuntes'],
  ['session2', 'Sesión #2'],
  ['pro', 'Modal Pro'],
];

export default function AdminPreview({ onJump, current }) {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] border-b border-sun/60 bg-ink/95 text-white backdrop-blur" data-testid="admin-preview">
      <div className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto px-3 py-1.5 text-[11px] [scrollbar-width:none]">
        <span className="shrink-0 font-bold text-sun">🛠️ Admin Preview (0 € API)</span>
        {STEPS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onJump(id)}
            data-testid={`jump-${id}`}
            className={`shrink-0 rounded-full border px-2.5 py-1 font-semibold transition hover:bg-white/15 ${
              current === id ? 'border-sun bg-sun/25 text-sun' : 'border-white/25 text-white/90'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
