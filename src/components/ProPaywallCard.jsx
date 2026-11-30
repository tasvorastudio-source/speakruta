import { useEffect, useState } from 'react';
import { submitContact, getWaitlistCount, isValidEmail, isValidPhone } from '../lib/contacts';
import { PRO_PRICE } from '../config';
import WaitlistCounter from './WaitlistCounter';
import { Check, Close } from './Icons';

const PERKS = [
  'Todas las misiones, de Bases a Fluidez Nativa',
  'Guías PDF y PDF de fallos en cada clase',
  'Práctica por voz ilimitada con tu ruta personal',
];

// Plan Pro (modo validación): sin cobros, solo acceso anticipado.
export default function ProPaywallCard({ onClose, routeLabel }) {
  const [channel, setChannel] = useState('email');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [count, setCount] = useState(getWaitlistCount);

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
    const valid = channel === 'email' ? isValidEmail(value) : isValidPhone(value);
    if (!valid) {
      setError(
        channel === 'email'
          ? 'Revisa tu email (por ejemplo, nombre@correo.com).'
          : 'Escribe tu WhatsApp con prefijo, por ejemplo +34 600 123 456.',
      );
      return;
    }
    setError('');
    setBusy(true);
    const res = await submitContact({
      source: 'acceso-anticipado',
      channel,
      contact: value,
      extra: { plan: `Pro ${PRO_PRICE}`, ruta: routeLabel || '' },
    });
    setBusy(false);
    setCount(getWaitlistCount());
    setDone(res);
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
              ¡Plaza reservada!
            </h2>
            <p className="text-soft">
              Eres el nº <strong className="text-ink">{done.position}</strong> de la lista. Te avisaremos en cuanto abramos el
              Plan Pro. No se ha realizado ningún cobro.
            </p>
            <WaitlistCounter count={count} />
            <button type="button" onClick={onClose} className="btn-primary w-full">
              Volver a la clase
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <header className="space-y-2 pr-8">
              <p className="chip">Plan Pro · Acceso anticipado</p>
              <h2 id="pro-title" className="text-2xl font-extrabold leading-tight">
                Sigue con la Clase 1.2 y todas las misiones
              </h2>
            </header>

            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
              <p className="font-display text-4xl font-extrabold text-gradient">{PRO_PRICE}</p>
              <p className="mt-1 text-sm font-semibold">Sin cobros anuales sorpresa · Cancela en 1 clic</p>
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
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-bg p-1" role="tablist" aria-label="Cómo quieres que te avisemos">
                {[
                  ['email', 'Email'],
                  ['whatsapp', 'WhatsApp'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={channel === id}
                    onClick={() => {
                      setChannel(id);
                      setValue('');
                      setError('');
                    }}
                    className={`rounded-xl py-2 text-sm font-semibold transition ${
                      channel === id ? 'bg-surface text-primary shadow-card' : 'text-soft'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="sr-only">{channel === 'email' ? 'Tu email' : 'Tu WhatsApp'}</span>
                <input
                  type={channel === 'email' ? 'email' : 'tel'}
                  inputMode={channel === 'email' ? 'email' : 'tel'}
                  autoComplete={channel === 'email' ? 'email' : 'tel'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={channel === 'email' ? 'tucorreo@ejemplo.com' : '+34 600 123 456'}
                  className="field"
                  aria-invalid={Boolean(error)}
                />
              </label>
              {error && <p className="text-sm font-medium text-berry">{error}</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full text-base">
                {busy ? 'Reservando…' : 'Activar mi plaza de acceso anticipado'}
              </button>
              <p className="text-center text-xs text-soft">
                No se cobra nada ahora. Solo usaremos tu contacto para avisarte del lanzamiento.
              </p>
            </form>
            <div className="text-center">
              <WaitlistCounter count={count} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
