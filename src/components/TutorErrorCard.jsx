import { friendlyError } from '../lib/tutorApi';
import { Repeat } from './Icons';

export default function TutorErrorCard({ error, onRetry }) {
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
