import { useEffect } from 'react';
import { CONTACT_EMAIL } from '../config';
import { Close } from './Icons';

export default function PrivacyModal({ onClose }) {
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

  const Item = ({ title, children }) => (
    <section className="space-y-1">
      <h3 className="font-display text-base font-bold">{title}</h3>
      <div className="space-y-1 text-sm text-soft">{children}</div>
    </section>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-line bg-surface p-6 shadow-pop animate-fade-up sm:rounded-[28px] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-bg text-soft hover:text-ink"
        >
          <Close width={18} height={18} />
        </button>

        <div className="space-y-4 pr-6">
          <header>
            <h2 id="privacy-title" className="text-2xl font-extrabold">
              Política de Privacidad
            </h2>
            <p className="text-sm text-soft">Resumen claro de cómo usamos tus datos en SpeakRuta.</p>
          </header>

          <Item title="Qué datos recogemos">
            <p>
              Tu <strong className="text-ink">email</strong> (para desbloquear tu diagnóstico) y, si te apuntas al Acceso Anticipado del Plan Pro, tu{' '}
              <strong className="text-ink">email o WhatsApp</strong>. Tu <strong className="text-ink">objetivo</strong> (y la meta concreta que escribas), tu{' '}
              <strong className="text-ink">voz</strong> mientras hablas con el tutor y el <strong className="text-ink">texto</strong> de lo que dices, más las dudas que escribas dentro de «No entiendo / Ver en español».
            </p>
          </Item>
          <Item title="Tu voz (audio)">
            <p>
              El micrófono solo graba durante tus turnos de conversación, con el micro del navegador activo. Cada grabación (de 25 segundos como máximo) se envía
              a nuestro servidor y de ahí a <strong className="text-ink">Groq</strong> (EE. UU.) para convertirla en texto.{' '}
              <strong className="text-ink">SpeakRuta no guarda tus audios</strong>: se descartan al transcribirlos. Groq los trata según su propia política de
              privacidad. Pedimos tu consentimiento expreso antes de empezar.
            </p>
          </Item>
          <Item title="Para qué los usamos">
            <p>
              Hablar contigo, corregirte, generar tu diagnóstico y tus guías en PDF, enviarte tu diagnóstico, avisarte del lanzamiento del Plan Pro y escribirte
              novedades de SpeakRuta. No vendemos tus datos ni los cedemos con fines publicitarios. Hoy no se realiza ningún cobro.
            </p>
          </Item>
          <Item title="Base legal">
            <p>Tu consentimiento (al marcar la casilla de audio y al enviarnos tu contacto). Puedes retirarlo en cualquier momento.</p>
          </Item>
          <Item title="Quién procesa tus datos">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-ink">Groq</strong>: transcribe tu voz a texto.
              </li>
              <li>
                <strong className="text-ink">OpenAI</strong> (u otro proveedor de IA que usemos, como Google Gemini o Anthropic): recibe el texto de tus respuestas y tu
                objetivo para generar las preguntas, correcciones y evaluaciones, y genera la voz del profesor a partir del texto del tutor. No les enviamos tu email.
              </li>
              <li>
                <strong className="text-ink">Formspree</strong>: recibe los formularios con tu email o WhatsApp.
              </li>
              <li>
                <strong className="text-ink">Cloudflare</strong>: aloja la web y las funciones del servidor.
              </li>
            </ul>
            <p>Estos proveedores pueden estar en EE. UU. y se rigen por sus propias políticas de privacidad.</p>
          </Item>
          <Item title="Datos en tu dispositivo y topes de uso">
            <p>
              Guardamos en tu navegador un identificador aleatorio de dispositivo, tu objetivo, tu consentimiento, tu tema y una copia de tu contacto. Para limitar el
              uso (1 diagnóstico gratuito al día y un máximo de sesiones por día y mes) podemos guardar durante un máximo de 35 días contadores asociados a una versión
              cifrada (hash) de ese identificador y de tu IP, nunca los valores originales. No usamos cookies publicitarias ni de seguimiento.
            </p>
          </Item>
          <Item title="Cuánto tiempo los conservamos">
            <p>Tu contacto, hasta que pidas la baja o, como máximo, 24 meses desde tu último contacto con nosotros. Los audios no se conservan.</p>
          </Item>
          <Item title="Tus derechos">
            <p>
              Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad de tus datos y darte de baja de
              nuestros emails cuando quieras.{' '}
              {CONTACT_EMAIL ? (
                <>
                  Escríbenos a <a className="font-semibold text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </>
              ) : (
                'Responde a cualquiera de nuestros emails indicándolo y lo gestionaremos.'
              )}{' '}
              También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
            </p>
          </Item>

          <button type="button" onClick={onClose} className="btn-primary w-full">
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
