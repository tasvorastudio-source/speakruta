import { friendlyError } from '../lib/tutorApi';
import { Repeat } from './Icons';
import QuotaNotice from './QuotaNotice';

export default function TutorErrorCard({ error, onRetry, onPro }) {
  if (error?.code === 'upstream_quota') return <QuotaNotice />;
  const limited = String(error?.code || '').startsWith('limit_') && onPro;
  if (limited) {
    return (
      <div role="alert" className="card space-y-3 text-center animate-pop">
        <p className="text-lg font-bold">{friendlyError(error.code)}</p>
        <button type="button" onClick={onPro} className="btn-primary mx-auto">
          Desbloquear Plan Pro · 7,99 €/mes
        </button>
      </div>
    );
  }
  return (
    <div role="alert" className="card space-y-3 text-center animate-pop">
      <p className="text-lg font-bold">{friendlyError(error?.code)}</p>
      <p className="text-xs text-soft">Código: {error?.code || 'desconocido'}</p>
      <button type="button" onClick={onRetry} className="btn-primary mx-auto">
        <Repeat width={18} height={18} /> Reintentar
      </button>
    </div>
  );
}
