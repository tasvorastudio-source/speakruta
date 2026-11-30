// Logo propio de SpeakRuta: burbuja de diálogo cuyo trazo forma un sendero con 3 paradas.
export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="sr-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B3DF5" />
          <stop offset="1" stopColor="#2BA8FF" />
        </linearGradient>
      </defs>
      <path
        d="M8 4h24a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6H21l-8 7v-7H8a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z"
        fill="url(#sr-logo-g)"
      />
      <path d="M9.5 24c6 0 4.5-9 10.5-9s4.5 9 10.5 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="9.5" cy="24" r="2.6" fill="#fff" />
      <circle cx="20" cy="15" r="2.6" fill="#fff" />
      <circle cx="30.5" cy="24" r="2.6" fill="#fff" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-xl font-extrabold tracking-tight">
        Speak<span className="text-gradient">Ruta</span>
      </span>
    </span>
  );
}
