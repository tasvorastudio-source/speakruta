# SpeakRuta

Tutor de inglés hablado, paso a paso, en **una sola pantalla dinámica** para hispanohablantes.
React + Vite + Tailwind CSS en el frontend y un **tutor IA real (Claude Haiku)** en una función de Cloudflare.

## Flujo

1. **Empezar a hablar** (micrófono obligatorio, sin teclado): 4 preguntas abiertas generadas en tiempo real por la IA, que suben o bajan de dificultad según cómo respondes. Manos libres: el tutor habla, el micro se activa solo y tu respuesta se envía tras una pausa de 1,8 s. Una respuesta absurda («j», ruido) no se acepta: el tutor pide repetirla. Las palabras en español que digas se detectan, se traducen al inglés nativo y se guardan para reforzar.
2. **Email** justo antes del diagnóstico (a Formspree + respaldo local).
3. **Diagnóstico honesto**: lo que has demostrado de verdad. Si dices poco, no se inventa ningún acierto.
4. **Sesiones infinitas** (`Sesión #N · Tu Ruta Personal`): guía personal + PDF (solo tus fallos reales) → práctica por voz → evaluación real + PDF de fallos. Al terminar se muestra el título real de la Sesión #N+1, ya generada con los fallos que acabas de tener (bloqueada tras el Plan Pro).
5. **Plan Pro (5,99 €/mes)**: lista privada de acceso anticipado por email o WhatsApp. Sin cobros ni Stripe.

## Configuración (variables de entorno)

| Variable | Dónde | Para qué |
|---|---|---|
| `ANTHROPIC_API_KEY` | **Secreto** de Cloudflare (nunca `VITE_`) | Clave de la API de Anthropic para el tutor IA. **Obligatoria: no hay modo local ni respuestas prefabricadas.** Sin ella la app muestra «El tutor IA todavía no está configurado». |
| `ANTHROPIC_MODEL` | Cloudflare (opcional) | Modelo a usar. Por defecto `claude-haiku-5-5`. |
| `VITE_FORMSPREE_URL` | Variable de **build** | URL de tu formulario de Formspree. |
| `VITE_CONTACT_EMAIL` | Variable de **build** (opcional) | Email que se muestra en la Política de Privacidad. |
| `VITE_UNLOCK_ALL` | Variable de **build** (solo pruebas) | `true` salta el Plan Pro para probar sesiones ilimitadas. No lo actives en producción. |

En Cloudflare: *Settings → Variables and Secrets*. `ANTHROPIC_API_KEY` debe ser de tipo **Secret**. Las `VITE_*` se leen al construir, así que hay que volver a desplegar tras cambiarlas.

## Desplegar en Cloudflare

El repositorio incluye `wrangler.jsonc` + `worker/index.js`: sirve `dist` como estáticos y atiende `POST /api/tutor`.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

La misma lógica está en `functions/api/tutor.js`, que también funciona como Pages Function si usas un proyecto de Cloudflare Pages.

> **Protege tu gasto:** `/api/tutor` solo acepta peticiones del mismo origen, pero conviene añadir una regla de *Rate limiting* en Cloudflare (Security → WAF → Rate limiting rules) sobre `/api/tutor`, y poner un límite de gasto en tu cuenta de Anthropic.

## Desarrollo local

```bash
npm install
echo "ANTHROPIC_API_KEY=tu_clave" > .dev.vars   # solo local, ya está en .gitignore
npm run build && npx wrangler dev                # web + API en http://localhost:8787
```

`npm run dev` (Vite) reenvía `/api` a `wrangler dev` en el puerto 8787.

## Contactos (Formspree)

Cada email/WhatsApp se guarda en `localStorage` como respaldo y se envía a Formspree con `origen` (`diagnostico` / `acceso-anticipado`), `canal`, `email` o `whatsapp` y datos de contexto. Si falla, se reintenta en la siguiente visita. La lista de espera es privada: no se muestra ningún contador.

## PDFs

Se descargan directamente como archivo `.pdf` (jsPDF, cargado solo cuando se pulsa el botón).

## Voz

Web Speech API nativa (Chrome, Edge, Safari/iOS). Si el micro está bloqueado se muestra cómo activarlo según el dispositivo. Firefox no tiene reconocimiento de voz: ahí se escribe.

## Estructura

```
functions/api/tutor.js   # cerebro IA (Claude Haiku): diagnóstico, sesiones y evaluación
worker/index.js          # entrada del Worker (wrangler deploy)
src/
├── App.jsx              # pantalla única, orquesta el flujo
├── components/          # UI
├── hooks/               # useVoiceTurn (manos libres), useSpeechSynthesis
└── lib/                 # tutorApi, audio, métricas, PDFs, contactos
```
