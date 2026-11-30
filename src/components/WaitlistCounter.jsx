import { Users } from './Icons';

// Contador de interesados (localStorage). Solo muestra el número, nunca datos de nadie.
export default function WaitlistCounter({ count }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-mint/15 px-3 py-1.5 text-xs font-semibold text-mint">
      <Users width={15} height={15} />
      {count > 0
        ? `${count} ${count === 1 ? 'persona ya está' : 'personas ya están'} en la lista de acceso anticipado`
        : 'Sé de los primeros en la lista de acceso anticipado'}
    </p>
  );
}
