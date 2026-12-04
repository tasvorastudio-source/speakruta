import { useState } from 'react';
import { submitContact, isValidEmail } from '../lib/contacts';
import { KEYS } from '../config';

export const QUOTA_MESSAGE = '¡Hemos llenado todas las plazas gratuitas de hoy por alta demanda! Déjanos tu email abajo para darte acceso prioritario.';

// Saldo de IA agotado: en vez de un error técnico, aviso comercial + formulario de email (lista prioritaria).
export default function QuotaNotice() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Revisa tu email (por ejemplo, nombre@correo.com).');
      return;
    }
    setError('');
    setBusy(true);
    try {
      localStorage.setItem(KEYS.lastEmail, email.trim());
    } catch {
      /* nada */
    }
    await submitContact({ source: 'plazas-agotadas', channel: 'email', contact: email, extra: { motivo: 'saldo_ia_agotado' } });
    setBusy(false);
    setDone(true);
  };

  return (
    <div role="alert" className="card space-y-3 text-center animate-pop" data-testid="quota-notice">
      <p className="text-lg font-bold">{QUOTA_MESSAGE}</p>
      {done ? (
        <p className="font-semibold text-mint">¡Listo! Estás en la lista de acceso prioritario. Te avisaremos en cuanto haya plaza.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mx-auto max-w-sm space-y-2">
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            className="field"
            aria-label="Tu email"
            aria-invalid={Boolean(error)}
            data-testid="quota-email"
          />
          {error && <p className="text-sm font-medium text-berry">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full" data-testid="quota-submit">
            {busy ? 'Enviando…' : 'Quiero acceso prioritario'}
          </button>
        </form>
      )}
    </div>
  );
}
