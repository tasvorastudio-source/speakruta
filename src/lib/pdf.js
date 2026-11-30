import printCss from '../print/print.css?raw';

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const today = () => new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

const header = (label) =>
  `<div class="hdr"><span class="brand">SpeakRuta</span><span class="meta">${esc(label)}<br/>${today()}</span></div>`;

const footer = () =>
  `<div class="foot">SpeakRuta · Habla inglés real, paso a paso · Sin suscripciones trampa</div>`;

/** Abre el diálogo de impresión (Guardar como PDF) con el HTML A4 dado. */
export function printHtml(body, title) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${printCss}</style></head><body>${body}</body></html>`,
  );
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  }, 300);
}

/** PDF 1: Guía rápida de estudio de la clase (antes de hablar). */
export function downloadStudyGuide(lesson) {
  const rows = lesson.structures
    .map(
      (s, i) => `<tr>
        <td>${i + 1}</td>
        <td class="en">${esc(s.en)}<br/><span style="font-weight:400;color:#5b6082">Ej.: ${esc(s.example)}</span></td>
        <td>${esc(s.es)}</td>
        <td class="pron">${esc(s.pron)}</td>
      </tr>`,
    )
    .join('');

  const body = `
    ${header(`Clase ${lesson.id} · Guía de estudio`)}
    <h1>${esc(lesson.title)}</h1>
    <p class="sub">${esc(lesson.goal)}</p>
    <h2>Las 5 estructuras clave</h2>
    <table>
      <tr><th>#</th><th>Inglés</th><th>Español</th><th>Truco de pronunciación</th></tr>
      ${rows}
    </table>
    <div class="box"><strong>Cómo estudiarla (5 minutos):</strong><br/>
      1) Lee cada estructura en voz alta 3 veces. 2) Cambia los huecos «___» por tus datos reales. 3) Vuelve a la app y habla con el tutor.</div>
    <h2>Mini-reto: hazlas tuyas</h2>
    ${lesson.structures
      .map((s) => `<div class="drill"><span class="chk"></span>${esc(s.en)}<div class="line"></div></div>`)
      .join('')}
    ${footer()}`;
  printHtml(body, `SpeakRuta - Guia Clase ${lesson.id}`);
}

// Convierte la frase nativa en un ejercicio de huecos (tapa la palabra más larga)
function gapFill(sentence) {
  const parts = sentence.split(' ');
  let idx = 0;
  parts.forEach((w, i) => {
    if (w.replace(/\W/g, '').length > parts[idx].replace(/\W/g, '').length) idx = i;
  });
  parts[idx] = '_'.repeat(Math.max(6, parts[idx].length));
  return parts.join(' ');
}

/** PDF 2: Fallos corregidos + práctica personalizada de la clase. */
export function downloadMistakesPdf(lesson, evaluation, analysis) {
  const fails = evaluation.rows.filter((r) => r.status !== 'ok');
  const focus = analysis?.blinds?.[0];

  const table = evaluation.rows
    .map(
      (r) => `<tr>
        <td class="${r.status === 'ok' ? 'good' : 'bad'}">${esc(r.said || '(sin respuesta)')}</td>
        <td class="en">${esc(r.native)}</td>
        <td>${r.status === 'ok' ? '✔ ' : ''}${esc(r.why)}</td>
      </tr>`,
    )
    .join('');

  const drills = (fails.length ? fails : evaluation.rows.slice(0, 3))
    .map((r) => {
      const target = r.native;
      return `<div class="drill">
        <strong>${esc(target)}</strong><br/>
        Repite en voz alta: <span class="chk"></span><span class="chk"></span><span class="chk"></span><br/>
        Completa: <em>${esc(gapFill(target))}</em>
        <div class="line"></div>
      </div>`;
    })
    .join('');

  const body = `
    ${header(`Clase ${lesson.id} · Tus fallos corregidos`)}
    <h1>Tus fallos corregidos</h1>
    <p class="sub">${esc(lesson.title)} · Resultado: <span class="tag">${evaluation.score}/${evaluation.total}</span> ${esc(evaluation.message)}</p>
    <h2>Lo que dijiste → Cómo lo dice un nativo → Por qué</h2>
    <table>
      <tr><th>Lo que dijiste</th><th>Cómo lo dice un nativo</th><th>Por qué</th></tr>
      ${table}
    </table>
    ${
      focus
        ? `<div class="box sun"><strong>Tu foco personal:</strong> ${esc(focus.title)}.<br/>${esc(focus.tip)}</div>`
        : ''
    }
    <h2>Practica ahora</h2>
    ${drills}
    <h2>Reto final</h2>
    <p>Escribe 3 frases tuyas usando las estructuras de la clase y dilas en voz alta:</p>
    <div class="line"></div><div class="line"></div><div class="line"></div>
    ${footer()}`;
  printHtml(body, `SpeakRuta - Fallos corregidos Clase ${lesson.id}`);
}
