// PDFs A4 que se descargan directamente como archivo .pdf (jsPDF, sin diálogo de impresión).
import { goalLabel } from './session';

// jsPDF se carga bajo demanda para no engordar la carga inicial de la web.

const BRAND = [91, 61, 245];
const INK = [18, 20, 43];
const SOFT = [91, 96, 130];
const LINE = [227, 229, 242];
const BERRY = [232, 51, 109];
const MINT = [11, 159, 122];
const SUN = [255, 182, 39];

// Las fuentes estándar de PDF solo admiten Latin-1: se normalizan comillas/guiones y se quita el resto.
const clean = (s = '') =>
  String(s)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[→➔]/g, '->')
    .replace(/[^\n -~¡-ÿ]/g, '')
    .trim();

async function createBuilder(label) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const H = 297;
  const M = 15;
  const CW = W - 2 * M;
  const BOTTOM = H - 18;
  const MM = 0.3528; // 1 pt en mm
  let y = M;

  const newPage = () => {
    doc.addPage();
    y = M;
  };
  const need = (h) => {
    if (y + h > BOTTOM) newPage();
  };

  const header = () => {
    doc.setFillColor(...BRAND);
    doc.roundedRect(M, M, CW, 14, 3, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SpeakRuta', M + 5, M + 9.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const date = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.text(clean(`${label} · ${date}`), W - M - 5, M + 9, { align: 'right' });
    y = M + 22;
  };

  const text = (s, { size = 10.5, bold = false, color = INK, gap = 1.5, x = M, w = CW } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lh = size * MM * 1.4;
    for (const l of doc.splitTextToSize(clean(s), w)) {
      need(lh);
      doc.text(l, x, y + size * MM);
      y += lh;
    }
    y += gap;
  };

  const h1 = (s) => text(s, { size: 19, bold: true, gap: 2 });
  const h2 = (s) => {
    need(14);
    y += 3;
    text(s, { size: 12.5, bold: true, color: BRAND, gap: 2 });
  };

  const box = (s, { fill = [250, 249, 255], stroke = BRAND } = {}) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lh = 10 * MM * 1.4;
    const lines = doc.splitTextToSize(clean(s), CW - 8);
    const h = lines.length * lh + 6;
    need(h + 3);
    doc.setFillColor(...fill);
    doc.setDrawColor(...stroke);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.roundedRect(M, y, CW, h, 2.5, 2.5, 'FD');
    doc.setLineDashPattern([], 0);
    doc.setTextColor(...INK);
    lines.forEach((l, i) => doc.text(l, M + 4, y + 3 + 10 * MM + i * lh));
    y += h + 3;
  };

  // cols: [{label, w (fracción del ancho)}]; rows: [[{t, bold, color} | string]]
  const table = (cols, rows) => {
    const pad = 2.2;
    const size = 9.5;
    const lh = size * MM * 1.4;
    const widths = cols.map((c) => c.w * CW);

    const drawRow = (cells, head) => {
      const wrapped = cells.map((c, i) => {
        const cell = typeof c === 'string' ? { t: c } : c;
        doc.setFont('helvetica', head || cell.bold ? 'bold' : 'normal');
        doc.setFontSize(size);
        return { cell, lines: doc.splitTextToSize(clean(cell.t), widths[i] - 2 * pad) };
      });
      const h = Math.max(...wrapped.map((w) => w.lines.length)) * lh + 2 * pad;
      if (y + h > BOTTOM) {
        newPage();
        if (!head) drawRow(cols.map((c) => c.label), true);
      }
      let x = M;
      wrapped.forEach((w, i) => {
        if (head) {
          doc.setFillColor(240, 238, 255);
          doc.rect(x, y, widths[i], h, 'F');
        }
        doc.setDrawColor(...LINE);
        doc.setLineWidth(0.25);
        doc.rect(x, y, widths[i], h);
        doc.setFont('helvetica', head || w.cell.bold ? 'bold' : 'normal');
        doc.setFontSize(size);
        doc.setTextColor(...(head ? BRAND : w.cell.color || INK));
        w.lines.forEach((l, k) => doc.text(l, x + pad, y + pad + size * MM + k * lh));
        x += widths[i];
      });
      y += h;
    };

    drawRow(cols.map((c) => c.label), true);
    rows.forEach((r) => drawRow(r, false));
    y += 4;
  };

  // Tarjeta con barra de color: filas {label, text, color, bold} + lista opcional de ejemplos
  const card = ({ title, color = BRAND, rows, bullets = [], bulletsTitle = '' }) => {
    const size = 9.5;
    const lh = size * MM * 1.4;
    const innerW = CW - 9;
    const measure = (str, bold) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      return doc.splitTextToSize(clean(str), innerW);
    };
    const parts = rows.filter((r) => r.text).map((r) => ({ ...r, lines: measure(`${r.label}: ${r.text}`, r.bold) }));
    const bl = bullets.map((b) => measure(`- ${b}`, false));
    let h = 4 + lh + 1.5; // título
    parts.forEach((r) => (h += r.lines.length * lh + 0.8));
    if (bl.length) h += lh + bl.reduce((a, l) => a + l.length * lh, 0) + 1;
    h += 3;
    need(h + 3);
    doc.setFillColor(250, 249, 255);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.roundedRect(M, y, CW, h, 2, 2, 'FD');
    doc.setFillColor(...color);
    doc.rect(M, y + 0.3, 1.8, h - 0.6, 'F');
    let yy = y + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...color);
    doc.text(clean(title), M + 5, yy + 1.5);
    yy += lh + 1.5;
    parts.forEach((r) => {
      doc.setFont('helvetica', r.bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...(r.color || INK));
      r.lines.forEach((l, i) => doc.text(l, M + 5, yy + 1.2 + i * lh));
      yy += r.lines.length * lh + 0.8;
    });
    if (bl.length) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...SOFT);
      doc.text(clean(bulletsTitle), M + 5, yy + 1.2);
      yy += lh;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...INK);
      bl.forEach((lines) => {
        lines.forEach((l, i) => doc.text(l, M + 5, yy + 1.2 + i * lh));
        yy += lines.length * lh;
      });
    }
    y += h + 3;
  };

  const ruledLines = (n) => {
    for (let i = 0; i < n; i++) {
      need(9);
      doc.setDrawColor(...SOFT);
      doc.setLineWidth(0.2);
      doc.line(M, y + 7, W - M, y + 7);
      y += 9;
    }
  };

  const checkboxes = (n, x, yy) => {
    doc.setDrawColor(...BRAND);
    doc.setLineWidth(0.4);
    for (let i = 0; i < n; i++) doc.roundedRect(x + i * 6, yy, 3.4, 3.4, 0.6, 0.6);
  };

  const finish = (filename) => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...SOFT);
      doc.text('SpeakRuta · Habla inglés real, paso a paso · Sin suscripciones trampa', W / 2, H - 9, { align: 'center' });
      doc.text(`${i}/${n}`, W - M, H - 9, { align: 'right' });
    }
    doc.save(filename);
  };

  header();
  return { doc, text, h1, h2, box, card, table, ruledLines, checkboxes, finish, get y() { return y; }, set y(v) { y = v; }, need, M };
}

const TYPE_LABEL = {
  tense: 'Tiempo verbal',
  connector: 'Conector',
  spanish_word: 'Palabra en español',
  grammar: 'Gramática',
  vocabulary: 'Vocabulario',
  fluency: 'Fluidez',
  comprehension: 'Comprensión',
};
const TYPE_COLOR = { tense: BERRY, connector: BRAND, spanish_word: [43, 168, 255], grammar: BERRY, vocabulary: MINT, fluency: SUN, comprehension: SUN };

/** PDF 1: Guía del calentamiento activo: fórmula, conectores, frase de activación, vocabulario del tema y fallos a vigilar. */
export async function downloadStudyGuide(plan, sessionNumber, profile = {}) {
  const b = await createBuilder(`Sesión #${sessionNumber} · Guía de estudio`);
  const w = plan.warmup;
  b.h1(plan.title);
  if (goalLabel()) b.text(`Objetivo: ${goalLabel()}`, { size: 9.5, bold: true, color: BRAND, gap: 0.5 });
  b.text(`Tema de la clase: ${plan.topic}`, { size: 10, bold: true, gap: 0.5 });
  b.text(plan.goal, { color: SOFT, gap: 1 });
  b.text('Esta guía se ha construido con tus fallos reales y tu objetivo, no con frases genéricas.', { size: 9.5, color: SOFT, gap: 3 });

  b.h2('1. Tu fórmula de respuesta (para no quedarte en blanco)');
  b.text(w.formula.name, { bold: true, color: BRAND, gap: 1 });
  w.formula.steps_es.forEach((st, i) => b.text(`${i + 1}. ${st}`, { gap: 0.3 }));
  b.box(`Estructura: ${w.formula.frame}\nEjemplo: ${w.formula.example}`);

  b.h2('2. Tres conectores y expresiones nativas');
  b.table(
    [
      { label: 'Expresión', w: 0.22 },
      { label: 'Significado', w: 0.2 },
      { label: 'En contexto', w: 0.38 },
      { label: 'Por qué a ti', w: 0.2 },
    ],
    w.connectors.map((c) => [{ t: c.en, bold: true, color: BRAND }, c.es, c.example, { t: c.why || '-', color: BERRY }]),
  );

  b.h2('3. Frase de activación (dila en voz alta antes de empezar)');
  b.box(`${w.activation.en}\n${w.activation.es}`, { fill: [255, 249, 236], stroke: SUN });

  if (plan.topic_vocab?.length) {
    b.h2(`4. Vocabulario clave para «${plan.topic}»`);
    b.table(
      [
        { label: 'Inglés', w: 0.5 },
        { label: 'Español', w: 0.5 },
      ],
      plan.topic_vocab.map((v) => [{ t: v.en, bold: true }, v.es]),
    );
  }

  // Fallos a vigilar: siempre con «dijiste», forma nativa y regla completas (nunca columnas vacías)
  const DEFAULT_RULE = {
    tense: 'Usa el tiempo verbal que corresponde al momento de la acción.',
    grammar: 'Revisa el orden y las palabras que exige esta estructura.',
    connector: 'Enlaza tus ideas con un conector para sonar más natural.',
    spanish_word: 'Di la palabra en inglés; si no la sabes, rodea la idea con palabras sencillas.',
    vocabulary: 'Usa la palabra o preposición que un nativo elegiría aquí.',
    fluency: 'Mantén el ritmo y acaba las frases.',
    comprehension: 'Pide que repitan o reformula lo que entendiste.',
  };
  const faults = (profile.faults || [])
    .map((f) => ({
      type: f.type,
      said: f.said || (f.type === 'connector' ? '(no usaste ningún conector)' : ''),
      native: f.correct || f.native || '',
      rule: f.note || f.why || f.explanation || DEFAULT_RULE[f.type] || DEFAULT_RULE.grammar,
    }))
    .filter((f) => f.said && f.native);
  if (faults.length) {
    b.h2(sessionNumber > 1 ? '5. Puntos a reforzar hoy (detectados en tu sesión anterior)' : '5. Puntos a vigilar hoy (detectados en tu diagnóstico inicial)');
    b.table(
      [
        { label: 'Tipo', w: 0.2 },
        { label: 'Lo que dijiste', w: 0.28 },
        { label: 'Cómo lo dice un nativo', w: 0.3 },
        { label: 'Regla', w: 0.22 },
      ],
      faults.slice(0, 10).map((f) => [{ t: TYPE_LABEL[f.type] || 'Gramática', bold: true }, { t: f.said, color: BERRY }, { t: f.native, bold: true }, f.rule]),
    );
  }

  b.h2('Cómo usar esta guía (5 minutos)');
  b.text('1) Lee en voz alta la fórmula y los 3 conectores. 2) Di tu frase de activación sin mirar. 3) Vuelve a la app y mantén la charla usando la fórmula: te corregiré sobre la marcha.', { gap: 3 });

  b.h2('Mini-reto: hazlos tuyos');
  b.text('Escribe una frase tuya con cada conector y dila en voz alta:', { gap: 0 });
  w.connectors.forEach((c) => {
    b.text(c.en, { bold: true, gap: 0 });
    b.ruledLines(1);
  });
  b.text('Ahora responde con tu fórmula a: ' + plan.opener.en, { bold: true, gap: 0 });
  b.ruledLines(3);
  b.finish(`SpeakRuta-Guia-Sesion-${sessionNumber}.pdf`);
}

// Huecos de práctica si la IA no los dio: se tapa la palabra más larga de la forma nativa
function gapExercise(sentence) {
  const parts = String(sentence).split(' ');
  let idx = 0;
  parts.forEach((w, i) => {
    if (w.replace(/\W/g, '').length > parts[idx].replace(/\W/g, '').length) idx = i;
  });
  const answer = parts[idx].replace(/[^\w'-]/g, '');
  parts[idx] = parts[idx].replace(answer, '___');
  return { prompt: parts.join(' '), answer, hint: '' };
}

/** PDF 2 · Apuntes de la clase, limpios y sin relleno: 1) fallos corregidos, 2) palabras en español (si hay), 3) apuntes personalizados con 3 ejercicios, 4) consejos de fluidez. */
export async function downloadMistakesPdf(plan, evaluation, analysis, sessionNumber) {
  const b = await createBuilder(`Sesión #${sessionNumber} · Tus apuntes`);
  const faults = evaluation.faults || [];
  const nb = evaluation.notebook || {};
  let n = 0;

  b.h1('Tus apuntes de la clase');
  if (goalLabel()) b.text(`Objetivo: ${goalLabel()}`, { size: 9.5, bold: true, color: BRAND, gap: 0.5 });
  b.text(`${plan.title}. ${evaluation.message || ''}`, { color: SOFT, gap: 2 });

  // 1. Tus fallos corregidos: una sola tabla con TODOS los errores de la clase
  b.h2(`${++n}. Tus fallos corregidos`);
  if (faults.length) {
    b.table(
      [
        { label: 'Lo que dijiste', w: 0.5 },
        { label: 'Cómo lo dice un nativo', w: 0.5 },
      ],
      faults.map((f) => [{ t: f.said || '(falta una palabra clave)', color: BERRY }, { t: f.native || f.correct, bold: true, color: MINT }]),
    );
  } else {
    b.box('No se detectó ningún fallo en esta clase. ¡Muy bien! La próxima sesión subirá la exigencia.', { fill: [236, 252, 247], stroke: MINT });
  }

  // 2. Palabras dichas en español: solo si hubo alguna
  const vocab = (evaluation.vocab || []).filter((v, i, a) => v?.es && v?.en && a.findIndex((x) => x.es.toLowerCase() === v.es.toLowerCase()) === i);
  if (vocab.length) {
    b.h2(`${++n}. Palabras que dijiste en español`);
    b.table(
      [
        { label: 'Dijiste en español', w: 0.5 },
        { label: 'Cómo se dice en inglés', w: 0.5 },
      ],
      vocab.map((v) => [{ t: v.es, color: BERRY }, { t: v.en, bold: true, color: MINT }]),
    );
  }

  // 3. Apuntes personalizados: tiempos verbales + reglas de lo que falló, con tabla y 3 ejercicios
  const tenses = nb.tenses || [];
  const rules = nb.rules || [];
  const exercises = (nb.exercises?.length ? nb.exercises : faults.slice(0, 3).map((f) => gapExercise(f.native || f.correct || ''))).filter((e) => e.prompt?.includes('___')).slice(0, 3);
  if (tenses.length || rules.length || exercises.length) {
    b.h2(`${++n}. Tus apuntes personalizados (solo de lo que fallaste hoy)`);
    tenses.forEach((t) => {
      b.need(95); // la tabla didáctica no se parte entre páginas
      b.text(t.name, { size: 11.5, bold: true, color: BERRY, gap: 0.5 });
      if (t.when_es) b.text(`Cuándo se usa: ${t.when_es}`, { size: 9.5, gap: 1.5 });
      if (t.structures.length) {
        b.table(
          [
            { label: 'Tipo', w: 0.14 },
            { label: 'Estructura / Fórmula', w: 0.27 },
            { label: 'Explicación clave', w: 0.31 },
            { label: 'Ejemplos reales', w: 0.28 },
          ],
          t.structures.map((x) => [{ t: x.kind, bold: true, color: BRAND }, { t: x.formula, bold: true }, x.explain, x.examples.join('\n')]),
        );
      }
      if (t.exception) b.box(`Excepción importante${t.exception.title ? ` - ${t.exception.title}` : ''}: ${t.exception.text}`, { fill: [255, 249, 236], stroke: SUN });
      if (t.short_answers) b.text(`Respuestas cortas: ${t.short_answers}`, { size: 9.5, bold: true, color: MINT, gap: 1 });
      if (t.example) b.text(`Tu caso: ${t.example}`, { size: 9.5, color: SOFT, gap: 3 });
    });
    rules.forEach((r) => {
      b.need(60);
      b.card({
        title: r.title,
        color: BRAND,
        rows: [
          { label: 'Fórmula / Regla de oro', text: r.formula, bold: true, color: BRAND },
          { label: 'Por qué fallamos en español', text: r.why_es },
        ],
      });
      if (r.contrast?.length) {
        b.table(
          [
            { label: 'Incorrecto', w: 0.5 },
            { label: 'Nativo', w: 0.5 },
          ],
          r.contrast.map((c) => [{ t: c.wrong || '-', color: BERRY }, { t: c.right, bold: true, color: MINT }]),
        );
      }
    });
    if (exercises.length) {
      b.text('Practica: completa los huecos', { bold: true, color: BRAND, gap: 1 });
      exercises.forEach((e, i) => b.text(`${i + 1}. ${e.prompt}${e.hint ? `  (${e.hint})` : ''}`, { gap: 0.8 }));
      b.text(`Soluciones: ${exercises.map((e, i) => `${i + 1}) ${e.answer}`).join('   ')}`, { size: 8.5, color: SOFT, gap: 2 });
    }
  }

  // 4. Consejos de expresión oral y fluidez: siempre al final
  const tips = nb.fluency_tips?.length
    ? nb.fluency_tips
    : ['Empieza cada frase con sujeto + verbo (I / it / we) y haz una micro-pausa antes de conjugar el verbo.', 'Si te quedas en blanco, rodea la idea con palabras sencillas en inglés en vez de pararte.'];
  b.h2(`${++n}. Consejos de expresión oral y fluidez`);
  tips.forEach((tip) => b.text(`- ${tip}`, { gap: 1 }));
  b.finish(`SpeakRuta-Fallos-Sesion-${sessionNumber}.pdf`);
}
