import { missions } from '../data/missions';
import { Lock, Moon, Sun } from './Icons';
import Logo from './Logo';

// Barra superior fija: logo + 5 misiones progresivas + progreso.
export default function MissionBar({ route, progress, onLockedClick, dark, onToggleTheme }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-4 pt-3">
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

        <nav aria-label="Misiones" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-3">
          {missions.map((m, i) => {
            const active = route && i === 0;
            const locked = route && i > 0;
            const base =
              'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition';
            const cls = active
              ? 'border-primary bg-primary text-white shadow-card'
              : locked
                ? 'border-line bg-surface text-soft hover:border-primary hover:text-primary'
                : 'border-line bg-surface/60 text-soft/70';
            const content = (
              <>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold ${
                    active ? 'bg-white/25' : 'bg-line'
                  }`}
                >
                  {locked ? <Lock width={11} height={11} /> : m.id}
                </span>
                <span className="hidden sm:inline">Misión {m.id} · </span>
                {m.short}
              </>
            );
            return locked ? (
              <button key={m.id} type="button" onClick={onLockedClick} className={`${base} ${cls}`} title={m.name}>
                {content}
              </button>
            ) : (
              <span key={m.id} className={`${base} ${cls}`} title={m.name} aria-current={active ? 'step' : undefined}>
                {content}
              </span>
            );
          })}
        </nav>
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
