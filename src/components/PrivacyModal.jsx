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
              Tu <strong className="text-ink">email</strong> (para desbloquear tu diagnóstico) y, si te apuntas al Acceso Anticipado del
              Plan Pro, tu <strong className="text-ink">email o WhatsApp</strong>. También procesamos el texto de lo que dices al tutor
              durante las sesiones.
            </p>
          </Item>
          <Item title="Para qué los usamos">
            <p>
              Enviarte tu diagnóstico y tu PDF de repaso, avisarte del lanzamiento del Plan Pro y escribirte novedades de SpeakRuta.
              No vendemos tus datos ni los cedemos con fines publicitarios. Hoy no se realiza ningún cobro.
            </p>
          </Item>
          <Item title="Base legal">
            <p>Tu consentimiento, que das al enviarnos tu contacto. Puedes retirarlo en cualquier momento.</p>
          </Item>
          <Item title="Quién procesa tus datos">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-ink">Formspree</strong>: recibe los formularios con tu email o WhatsApp.
              </li>
              <li>
                <strong className="text-ink">Cloudflare</strong>: aloja la web y la función del tutor.
              </li>
              <li>
                <strong className="text-ink">Anthropic (Claude)</strong>: recibe el texto de tus respuestas para generar preguntas,
                diagnóstico y evaluaciones. Su API no lleva tu email.
              </li>
              <li>
                <strong className="text-ink">Tu navegador</strong>: la voz se convierte en texto con el servicio de reconocimiento de voz
                de tu navegador (Google en Chrome/Edge, Apple en Safari). SpeakRuta no guarda ningún audio.
              </li>
            </ul>
          </Item>
          <Item title="Datos en tu dispositivo">
            <p>
              Guardamos una copia de tu contacto y tu preferencia de tema en el almacenamiento local de tu navegador. No usamos cookies
              publicitarias ni de seguimiento.
            </p>
          </Item>
          <Item title="Cuánto tiempo los conservamos">
            <p>Hasta que pidas la baja o, como máximo, 24 meses desde tu último contacto con nosotros.</p>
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
