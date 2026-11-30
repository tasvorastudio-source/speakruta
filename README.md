# SpeakRuta

Tutor de inglés hablado, paso a paso, en **una sola pantalla dinámica** para hispanohablantes.
React + Vite + Tailwind CSS. Sin backend. Listo para **Cloudflare Pages**.

## Flujo

1. **Diagnóstico por voz** (4 preguntas, sin registro) con botón «No entiendo / Ver en español» y campo editable.
2. **Captura de email** justo antes de mostrar el diagnóstico.
3. **Diagnóstico de puntos ciegos** + ruta calibrada de 5 misiones (sin etiquetas A1/B2).
4. **Clase 1.1 gratis**: guía + PDF → práctica por voz guiada → evaluación + PDF de fallos.
5. **Plan Pro (5,99 €/mes)**: lista de acceso anticipado por email o WhatsApp. No hay cobros ni Stripe.

## Desarrollo

```bash
npm install
npm run dev
```

## Configurar Formspree (para recibir los contactos)

Los emails del diagnóstico y los contactos del Acceso Anticipado se envían a **Formspree**
y, siempre, se guardan también en `localStorage` como respaldo.

1. Crea un formulario gratis en <https://formspree.io> y copia su URL (`https://formspree.io/f/xxxxxxxx`).
2. **En local:** copia `.env.example` a `.env` y rellena `VITE_FORMSPREE_URL`.
3. **En Cloudflare Pages:** *Settings → Environment variables* → añade `VITE_FORMSPREE_URL` y vuelve a desplegar.

Cada envío llega con el campo `origen` (`diagnostico` o `acceso-anticipado`), `canal` (`email` o `whatsapp`),
`email` o `whatsapp`, y datos de contexto (ruta, frenos, plan). Si no hay conexión, el contacto queda
pendiente y se reintenta en la siguiente visita. Sin la variable, la app funciona en modo demo (solo `localStorage`).

> Nota: las variables `VITE_*` se incluyen en el código público. El endpoint de Formspree está pensado para ser público.

## Desplegar gratis en Cloudflare Pages

1. Sube el repo a GitHub y en Cloudflare: *Workers & Pages → Create → Pages → Connect to Git*.
2. Framework preset: **Vite** (o manual):
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Añade `VITE_FORMSPREE_URL` (ver arriba) y despliega.

`public/_redirects` ya incluye el fallback de SPA.

## PDFs

Los PDFs (guía de la clase y fallos corregidos) se generan sin librerías: se abre el diálogo de impresión
con una maqueta A4 limpia y el usuario elige **Guardar como PDF**.

## Voz

Usa la Web Speech API nativa (Chrome, Edge, Safari). Firefox no tiene reconocimiento de voz:
ahí el usuario escribe sus respuestas.

## Estructura

```
src/
├── App.jsx                # pantalla única, orquesta los bloques
├── config.js              # URL de Formspree y precio
├── components/            # UI (diagnóstico, clase, paywall…)
├── data/                  # preguntas, misiones, Clase 1.1, puntos ciegos
├── hooks/                 # voz → texto, texto → voz
├── lib/                   # análisis local, evaluación, PDFs, contactos
└── print/print.css        # estilos A4 de los PDFs
```
