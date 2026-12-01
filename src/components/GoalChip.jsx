import { useState } from 'react';
import GoalPicker from './GoalPicker';
import { getGoal, goalLabel, setGoal } from '../lib/session';

// Indicador discreto del objetivo activo + botón «Cambiar objetivo ✎».
// Abre el selector de 3 objetivos (y la meta concreta) en cualquier momento, sin borrar datos del navegador.
// `onApply` se llama con el objetivo nuevo ya guardado (la pantalla decide si regenera la sesión).
export default function GoalChip({ onApply, applyLabel = 'Guardar objetivo' }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(getGoal().id);
  const [custom, setCustom] = useState(getGoal().custom);

  const openPanel = () => {
    const g = getGoal();
    setId(g.id);
    setCustom(g.custom);
    setOpen(true);
  };

  const save = () => {
    if (!id) return;
    const g = getGoal();
    const changed = g.id !== id || g.custom !== custom.trim();
    setGoal({ id, custom: custom.trim() });
    setOpen(false);
    if (changed) onApply?.({ id, custom: custom.trim() });
  };

  return (
    <div className="space-y-3" data-testid="goal-chip">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-soft">
        <span>
          🎯 Objetivo: <strong className="text-ink">{goalLabel() || 'sin elegir'}</strong>
        </span>
        <button
          type="button"
          onClick={() => (open ? setOpen(false) : openPanel())}
          aria-expanded={open}
          className="rounded-lg px-2 py-1 font-semibold text-primary underline-offset-2 hover:underline"
          data-testid="change-goal"
        >
          Cambiar objetivo ✎
        </button>
      </div>
      {open && (
        <div className="card space-y-3 animate-fade-up">
          <GoalPicker value={id} custom={custom} onChange={setId} onCustomChange={setCustom} />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm">
              Cancelar
            </button>
            <button type="button" onClick={save} disabled={!id} className="btn-primary !min-h-[40px] !px-4 !py-2 text-sm" data-testid="save-goal">
              {applyLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
