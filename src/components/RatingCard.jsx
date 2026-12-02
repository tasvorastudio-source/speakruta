import { useState } from 'react';
import { submitRating } from '../lib/contacts';

// Valoración rápida al final de la clase (solo en la Evaluación Final, nunca durante la charla).
export default function RatingCard({ sessionNumber }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);

  const send = (e) => {
    e.preventDefault();
    if (!stars || sent) return;
    submitRating({ stars, comment, sessionNumber }); // envío silencioso: no bloquea ni muestra errores
    setSent(true);
  };

  if (sent) {
    return (
      <div className="card border-mint/40 bg-mint/10 text-center text-sm animate-pop" role="status" data-testid="rating-thanks">
        ¡Muchas gracias por tu valoración! Tu opinión es clave para nosotros y la tendremos muy en cuenta para seguir mejorando SpeakRuta.
      </div>
    );
  }

  const shown = hover || stars;
  return (
    <form onSubmit={send} className="card space-y-3 !p-4 text-center" data-testid="rating-card" aria-labelledby="rating-title">
      <h4 id="rating-title" className="text-sm font-bold">
        ¿Qué tal tu experiencia hoy? (5 segundos)
      </h4>
      <div className="flex justify-center gap-1" role="radiogroup" aria-label="Valoración de 1 a 5 estrellas">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
            onClick={() => setStars(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            data-testid={`star-${n}`}
            className={`text-3xl leading-none transition active:scale-90 ${n <= shown ? '' : 'opacity-30 grayscale'}`}
          >
            ⭐
          </button>
        ))}
      </div>
      <input
        type="text"
        value={comment}
        maxLength={300}
        onChange={(e) => setComment(e.target.value)}
        placeholder="¿Qué fue lo que más te gustó o qué mejorarías?"
        className="field !py-2 text-sm"
        data-testid="rating-comment"
      />
      <button type="submit" disabled={!stars} className="btn-ghost mx-auto !min-h-[40px] !px-5 !py-2 text-sm" data-testid="rating-send">
        Enviar valoración
      </button>
    </form>
  );
}
