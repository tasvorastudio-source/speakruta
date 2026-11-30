import { Infinity_, Moon, Sun } from './Icons';
import Logo from './Logo';

// Indicador de progreso continuo: nunca termina. Cada sesión se genera según tu rendimiento real.
export default function SessionBar({ label, sessionNumber, focus, sub, progress, dark, onToggleTheme }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-4 py-3">
        <div className="flex items-center justify-between">
          <Logo />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-soft hover:text-primary"
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2">
          <p className="min-w-0 truncate font-display text-[15px] font-extrabold" data-testid="session-indicator">
            <span className="text-gradient">{sessionNumber ? `Sesión #${sessionNumber}` : label}</span>
            <span className="text-ink"> · Tu Ruta Personal</span>
          </p>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            <Infinity_ width={16} height={16} /> Sin límite
          </span>
        </div>
        {(focus || sub) && (
          <p className="mt-1.5 truncate text-xs text-soft">
            {sub}
            {sub && focus ? ' · ' : ''}
            {focus ? `Foco: ${focus}` : ''}
          </p>
        )}
      </div>
      <div className="h-1 bg-line" aria-hidden="true">
        <div
          className="h-full transition-all duration-700"
          style={{ width: `${progress}%`, backgroundImage: 'linear-gradient(90deg,#5B3DF5,#2BA8FF)' }}
        />
      </div>
    </header>
  );
}
