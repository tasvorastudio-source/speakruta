import { useEffect, useState } from 'react';
import { submitContact, isValidEmail } from '../lib/contacts';
import { PRO_PRICE, PRO_SESSIONS, KEYS } from '../config';
import { Check, Close } from './Icons';

const PERKS = [
  `Bono flexible de ${PRO_SESSIONS} sesiones al mes: úsalas cuando quieras`,
  'Cada sesión se adapta a los fallos reales de la anterior',
  'Guías PDF y PDF de fallos en cada sesión',
  'Práctica por voz manos libres con tu ruta personal',
];

// Plan Pro (modo validación): sin cobros, solo acceso anticipado. Lista privada.
export default function ProPaywallCard({ onClose, routeLabel, nextSession, nextTitle, onPrivacy }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(value)) {
      setError('Revisa tu email (por ejemplo, nombre@correo.com).');
      return;
    }
    setError('');
    setBusy(true);
    try {
      localStorage.setItem(KEYS.lastEmail, value.trim());
    } catch {
      /* nada */
    }
    await submitContact({
      source: 'compra-confirmada',
      channel: 'email',
      contact: value,
      extra: { plan: `Pro ${PRO_PRICE}`, sesiones_mes: String(PRO_SESSIONS), ruta: routeLabel || '' },
    });
    setBusy(false);
    setDone(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-line bg-surface p-6 shadow-pop animate-fade-up sm:rounded-[28px] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-bg text-soft hover:text-ink"
        >
          <Close width={18} height={18} />
        </button>

        {done ? (
          <div className="space-y-4 py-4 text-center animate-pop">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint text-white">
              <Check width={34} height={34} />
            </span>
            <h2 id="pro-title" className="text-2xl font-extrabold">
              ¡Plaza confirmada!
            </h2>
            <p className="text-soft">Te enviamos tu enlace de activación en menos de 24h.</p>
            <button type="button" onClick={onClose} className="btn-primary w-full">
              Volver
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <header className="space-y-2 pr-8">
              <p className="chip">Resumen de tu suscripción</p>
              <h2 id="pro-title" className="text-2xl font-extrabold leading-tight">
                Sigue con la Sesión #{nextSession} y todas las que vienen
              </h2>
            </header>

            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4" data-testid="checkout-summary">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-3"><dt className="font-bold">Plan Pro</dt><dd className="font-bold">{PRO_PRICE}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-soft">Incluye</dt><dd>{PRO_SESSIONS} clases/mes</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-soft">Compromiso</dt><dd>Sin permanencia</dd></div>
              </dl>
              <p className="mt-2 border-t border-primary/20 pt-2 text-sm">
                Como tener el mejor profesor particular disponible 24/7, sin vergüenza ni juicios para contarle lo que quieras, por menos de lo que cuesta media clase presencial.
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {PERKS.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check width={16} height={16} className="mt-0.5 shrink-0 text-mint" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <form onSubmit={submit} noValidate className="space-y-3">
              <label className="block">
                <span className="sr-only">Tu email</span>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="field"
                  aria-invalid={Boolean(error)}
                />
              </label>
              {error && <p className="text-sm font-medium text-berry">{error}</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full text-base">
                {busy ? 'Confirmando…' : `Confirmar suscripción (${PRO_PRICE})`}
              </button>
              <p className="text-center text-xs text-soft">
                Hoy no se cobra nada: recibirás tu enlace de activación por email. Cancela cuando quieras (
                <button type="button" onClick={onPrivacy} className="font-semibold text-primary underline underline-offset-2">
                  Política de Privacidad
                </button>
                ).
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
