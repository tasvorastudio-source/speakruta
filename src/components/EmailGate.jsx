import { useState } from 'react';
import { submitContact, isValidEmail } from '../lib/contacts';
import { KEYS } from '../config';
import { Lock, Arrow, Check } from './Icons';

// Captación de email justo ANTES de enseñar el diagnóstico (cero fricción al entrar).
// Mientras tanto, la IA termina de analizar tus respuestas en segundo plano.
export default function EmailGate({ getAnalysis, onDone, onPrivacy }) {
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(KEYS.lastEmail) || '';
    } catch {
      return '';
    }
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Revisa tu email: parece que falta algo (por ejemplo, nombre@correo.com).');
      return;
    }
    setError('');
    setBusy(true);
    try {
      localStorage.setItem(KEYS.lastEmail, email.trim());
    } catch {
      /* nada */
    }

    // Esperamos (máx. 8 s) al análisis para enviarte el contexto junto al email.
    let analysis = null;
    try {
      analysis = await Promise.race([getAnalysis(), new Promise((r) => setTimeout(() => r(null), 8000))]);
    } catch {
      analysis = null;
    }
    await submitContact({
      source: 'diagnostico',
      channel: 'email',
      contact: email,
      extra: analysis
        ? {
            ruta: analysis.route.label,
            frenos: analysis.blinds.map((b) => b.title).join(' | '),
            punto_fuerte: analysis.strength?.title || 'ninguno detectado',
          }
        : {},
    });
    setBusy(false);
    onDone();
  };

  return (
    <section className="card space-y-6 animate-fade-up" aria-labelledby="gate-title">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-bg p-4" aria-hidden="true">
        <div className="space-y-2 blur-[5px] select-none">
          <div className="h-4 w-2/3 rounded bg-mint/50" />
          <div className="h-3 w-full rounded bg-line" />
          <div className="h-4 w-1/2 rounded bg-berry/40" />
          <div className="h-4 w-3/5 rounded bg-coral/40" />
          <div className="h-4 w-2/5 rounded bg-sun/50" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-pop">
            <Lock />
          </span>
        </div>
      </div>

      <div className="space-y-2 text-center">
        <p className="chip mx-auto">
          <Check width={14} height={14} /> Tu diagnóstico se está preparando
        </p>
        <h2 id="gate-title" className="text-2xl font-extrabold leading-tight sm:text-3xl">
          Introduce tu email para desbloquear tu diagnóstico completo y tu PDF de repaso gratis
        </h2>
      </div>

      <form onSubmit={submit} noValidate className="space-y-3">
        <label className="block">
          <span className="sr-only">Tu email</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            className="field text-center"
            aria-invalid={Boolean(error)}
          />
        </label>
        {error && <p className="text-center text-sm font-medium text-berry">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full text-base">
          {busy ? 'Desbloqueando…' : 'Desbloquear mi diagnóstico'} {!busy && <Arrow width={18} height={18} />}
        </button>
        <p className="text-center text-xs text-soft">
          Gratis. Sin tarjeta. Al continuar aceptas recibir tu diagnóstico y novedades de SpeakRuta, según nuestra{' '}
          <button type="button" onClick={onPrivacy} className="font-semibold text-primary underline underline-offset-2">
            Política de Privacidad
          </button>
          . Puedes darte de baja cuando quieras.
        </p>
      </form>
    </section>
  );
}
