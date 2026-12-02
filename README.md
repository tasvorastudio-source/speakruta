# SpeakRuta

Tutor de inglés hablado, paso a paso, en **una sola pantalla**. React + Vite + Tailwind en el frontend y, en Cloudflare, un tutor IA
con oído real (Groq Whisper), cerebro (OpenAI / Gemini / Anthropic) y voz neuronal (OpenAI `tts-1`).

## Flujo

1. **Objetivo (1 toque):** 💼 Trabajo y Entrevistas · ✈️ Viajar y Vivir Fuera · 🗣️ Conversación y Fluidez Real, más una meta concreta opcional. Se envía en cada llamada a `/api/tutor`. Aviso de consentimiento de audio antes de empezar.
2. **Diagnóstico por voz:** 4 preguntas abiertas y adaptativas. Una respuesta absurda («j», ruido) se rechaza y se pide repetir. Las palabras en español se detectan y se enseñan en inglés nativo.
3. **Cada sesión** (ruta infinita, `Sesión #N · Tu Ruta Personal`):
   - **Fase 1 · Calentamiento activo (60 s):** fórmula de respuesta + 3 conectores nativos (🔊 y ejemplo en contexto) + frase de activación, adaptados a tu objetivo, tu meta concreta y tus fallos reales. Guía PDF completa.
   - **Fase 2 · Conversación (máx. 7 min / 8 turnos):** charla natural sin muletillas repetidas; el tutor corrige al vuelo, le quita hierro y sigue el hilo. **Se registran TODOS los fallos** aunque no se digan en voz alta. Indicador `Escuchando… → Pensando respuesta… → Hablando…`. Solo dentro de «No entiendo / Ver en español» hay un cuadro para escribir una duda.
   - **Fase 3 · ⚡ Ronda Relámpago (30 s):** 5 s por frase con tus fallos reales y autoevaluación. Sin llamadas a la API para evaluarla.
   - **Evaluación + Informe PDF** (todos los fallos: dijiste → nativo → por qué/regla → 2 ejemplos ampliados) + **Sesión #N+1 bloqueada** (título real) tras el Plan Pro: **7,99 €/mes con bono flexible de 30 sesiones al mes** (lista de acceso anticipado).

## Voz

- **Oído:** `MediaRecorder` (webm en Chrome/Edge/Firefox, mp4 en Safari/iOS) → `/api/transcribe` → Groq `whisper-large-v3-turbo`. Un solo micro abierto toda la sesión; corte automático tras **1,8 s** de pausa (`AnalyserNode`), tope de **25 s** por turno. Botones de rescate: «Ya terminé» y «Me interrumpieron (reiniciar turno)».
- **Voz del profesor:** `/api/speak` → OpenAI `tts-1`, voz `nova`. Solo pronuncia **textos firmados por `/api/tutor`** (no es un proxy abierto). Si falla, se usa la voz del navegador.

## Variables de entorno (Cloudflare → Settings → Variables and Secrets; tipo *Secret*)

| Variable | Para qué |
|---|---|
| `OPENAI_API_KEY` | Cerebro (`gpt-4o-mini`, motor prioritario) **y** voz `tts-1`. |
| `GROQ_API_KEY` | Transcripción (Whisper). **Obligatoria para hablar.** |
| `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` | Motores de IA alternativos. Prioridad: OpenAI > Gemini > Anthropic. Para cambiar, quita una clave y pon otra. |
| `SIGNING_SECRET` | Recomendada: texto largo aleatorio. Firma sesiones y voces. Si no existe, se deriva de una clave de IA (al rotarla se invalidan las sesiones abiertas). |
| `OPENAI_MODEL`, `GEMINI_MODEL`, `ANTHROPIC_MODEL`, `WHISPER_MODEL`, `TTS_MODEL`, `TTS_VOICE`, `TTS_SPEED` | Opcionales. |
| `WHISPER_LANGUAGE` | Opcional (p. ej. `en`). Por defecto idioma automático, para admitir palabras en español. |
| `SPEAK_DISABLED=true` | Interruptor de emergencia: desactiva la voz neuronal (la app usa la del navegador). |
| `VITE_FORMSPREE_URL`, `VITE_CONTACT_EMAIL`, `VITE_UNLOCK_ALL` | Variables de **build** (ver `.env.example`). |

## Topes de uso y margen

| Tope | Valor |
|---|---|
| Grabación por turno | 25 s (1 MB) |
| Clase | 8 turnos / 7 minutos |
| Voz neuronal por clase | ~3.200 caracteres (cliente) y solo textos firmados; las repeticiones salen de caché |
| Diagnóstico gratuito | 1 al día por dispositivo (y 4 por IP) |
| Sesiones (bono flexible) | 30 al mes (`CLASSES_PER_MONTH`) y tope de seguridad de 5 al día (`CLASSES_PER_DAY`); `FREE_DIAGNOSES_PER_DAY`, `FREE_DIAGNOSES_PER_IP_DAY` |
| Dudas escritas | 6 por clase (cliente) |

Coste estimado de una clase al máximo: ≈ $0,05 (voz ≈ 75 %). **30 clases/mes ≈ $1,5 (≈ 1,4 €)**; con el Plan Pro a 7,99 € (≈ 6,6 € sin IVA, ≈ 6,2 € tras comisión de pasarela) el margen al máximo uso ronda el **78 %**, y mucho más con uso normal.

### ⚠️ Los topes DIARIOS y MENSUALES necesitan un KV

Sin él siguen activos el token de sesión, los límites de tamaño/duración y la voz solo para textos firmados, pero los contadores por día/mes **no** se aplican. Para activarlos:

```bash
npx wrangler kv namespace create LIMITS
```

y añade a `wrangler.jsonc` el `id` que devuelve:

```jsonc
"kv_namespaces": [{ "binding": "LIMITS", "id": "<ID_DEL_KV>" }]
```

El plan gratuito de KV permite 1.000 escrituras/día (≈ 350 inicios de sesión al día; cada inicio escribe 2). Solo se guardan hashes.

## Desplegar

`wrangler.jsonc` + `worker/index.js` sirven `dist` y atienden `/api/tutor`, `/api/transcribe` y `/api/speak`.
Build: `npm run build` · Deploy: `npx wrangler deploy`. La misma lógica está en `functions/api/` si usas Cloudflare Pages.

## Desarrollo local

```bash
npm install
printf 'OPENAI_API_KEY=...\nGROQ_API_KEY=...\n' > .dev.vars   # ya está en .gitignore
npm run build && npx wrangler dev                           # web + API en http://localhost:8787
```

## Estructura

```
functions/api/{tutor,transcribe,speak}.js   # IA, oído y voz
server/{errors,sign,limits}.js              # errores, firmas HMAC, topes
worker/index.js                             # rutas del Worker
src/lib/{audioEngine,vad,transcribe,session,tutorApi,pdf}.js
src/hooks/{useVoiceTurn,useSpeechSynthesis}.js
src/components/…                            # UI
```

## Prueba gratuita (candado anti-refresco)
Requiere el KV `LIMITS`. El diagnóstico gratis y la primera clase se consumen al EMPEZAR, por dispositivo y por IP (de por vida).
Variables opcionales: `FREE_DIAGNOSES_PER_DEVICE`, `FREE_DIAGNOSES_PER_IP`, `FREE_CLASSES_PER_DEVICE`, `FREE_CLASSES_PER_IP` (por defecto 1) y `FREE_TRIAL_LOCK=off` para desactivarlo en pruebas.

## Modo admin `?demo=1`
Abre la web con `?demo=1` para ver una barra "🛠️ Admin Preview (0 € API)" que salta a cualquier fase (diagnóstico, calentamiento, bloques, respiro, relámpago, PDF final, sesión #2, modal Pro) con datos de prueba. No llama a OpenAI, Groq ni Formspree, ni usa micro.
