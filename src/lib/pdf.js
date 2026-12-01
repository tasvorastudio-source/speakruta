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
  return { doc, text, h1, h2, box, table, ruledLines, checkboxes, finish, get y() { return y; }, set y(v) { y = v; }, need, M };
}

/** PDF 1: Guía rápida personal (solo con los fallos reales del usuario). */
export async function downloadStudyGuide(plan, sessionNumber) {
  const b = await createBuilder(`Sesión #${sessionNumber} · Guía de estudio`);
  b.h1(plan.title);
  if (goalLabel()) b.text(`Objetivo: ${goalLabel()}`, { size: 9.5, bold: true, color: BRAND, gap: 0.5 });
  b.text(plan.goal, { color: SOFT, gap: 1 });
  b.text('Esta guía sale solo de tus fallos reales detectados, no de frases genéricas.', { size: 9.5, color: SOFT, gap: 3 });

  b.h2(`Las ${plan.structures.length} estructuras clave para tus fallos`);
  b.table(
    [
      { label: '#', w: 0.05 },
      { label: 'Tu fallo', w: 0.27 },
      { label: 'Inglés y ejemplo', w: 0.3 },
      { label: 'Español', w: 0.18 },
      { label: 'Pronunciación', w: 0.2 },
    ],
    plan.structures.map((s, i) => [
      String(i + 1),
      { t: s.fault || '-', color: BERRY },
      { t: `${s.en}\nEj.: ${s.example}`, bold: true },
      s.es,
      { t: s.pron, color: BRAND },
    ]),
  );

  b.box('Cómo estudiarla (5 minutos): 1) Lee cada estructura en voz alta 3 veces. 2) Cambia los huecos ___ por tus datos reales. 3) Vuelve a la app y habla con el tutor.');

  b.h2('Mini-reto: hazlas tuyas');
  plan.structures.forEach((s) => {
    b.text(s.en, { bold: true, gap: 0 });
    b.ruledLines(1);
  });
  b.finish(`SpeakRuta-Guia-Sesion-${sessionNumber}.pdf`);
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

/** PDF 2: fallos corregidos + práctica personalizada de la sesión. */
export async function downloadMistakesPdf(plan, evaluation, analysis, sessionNumber) {
  const b = await createBuilder(`Sesión #${sessionNumber} · Tus fallos corregidos`);
  const fails = evaluation.rows.filter((r) => r.status !== 'ok');

  b.h1('Tus fallos corregidos');
  if (goalLabel()) b.text(`Objetivo: ${goalLabel()}`, { size: 9.5, bold: true, color: BRAND, gap: 0.5 });
  b.text(`${plan.title} · Resultado: ${evaluation.score}/${evaluation.total}. ${evaluation.message}`, { color: SOFT, gap: 3 });

  b.h2('Lo que dijiste -> Cómo lo dice un nativo -> Por qué');
  b.table(
    [
      { label: 'Lo que dijiste', w: 0.3 },
      { label: 'Cómo lo dice un nativo', w: 0.32 },
      { label: 'Por qué', w: 0.38 },
    ],
    evaluation.rows.map((r) => [
      { t: r.said || '(sin respuesta)', color: r.status === 'ok' ? MINT : BERRY, bold: true },
      { t: r.native, bold: true },
      r.why,
    ]),
  );

  const focus = evaluation.weak_points?.length
    ? `Tus puntos débiles en esta sesión: ${evaluation.weak_points.join('; ')}.`
    : analysis?.blinds?.[0]
      ? `Tu foco personal: ${analysis.blinds[0].title}. ${analysis.blinds[0].tip}`
      : '';
  if (focus) b.box(focus, { fill: [255, 249, 236], stroke: SUN });
  if (evaluation.next_focus) b.text(`Tu próxima sesión trabajará: ${evaluation.next_focus}`, { bold: true, gap: 2 });

  const vocab = [...(evaluation.vocab || []), ...(analysis?.vocab || [])].filter((v, i, a) => a.findIndex((x) => x.es === v.es) === i);
  if (vocab.length) {
    b.h2('Palabras que dijiste en español');
    b.table(
      [
        { label: 'Dijiste', w: 0.4 },
        { label: 'En inglés se dice', w: 0.6 },
      ],
      vocab.map((v) => [{ t: v.es, color: BERRY, bold: true }, { t: v.en, bold: true }]),
    );
  }

  if (evaluation.blitz?.length) {
    b.h2('Ronda relámpago: tus reflejos');
    b.table(
      [
        { label: 'Idea en español', w: 0.34 },
        { label: 'Cómo lo dice un nativo', w: 0.46 },
        { label: 'Tú', w: 0.2 },
      ],
      evaluation.blitz.map((x) => [x.es, { t: x.native, bold: true }, { t: x.ok ? 'Bien' : 'A repasar', color: x.ok ? MINT : BERRY, bold: true }]),
    );
  }

  b.h2('Practica ahora');
  const drills = fails.length ? fails : evaluation.rows.slice(0, 3);
  drills.forEach((r) => {
    b.need(26);
    b.text(r.native, { bold: true, gap: 0.5 });
    b.text('Repite en voz alta 3 veces:', { size: 9.5, color: SOFT, gap: 0 });
    b.checkboxes(3, b.M + 52, b.y - 4);
    b.text(`Completa: ${gapFill(r.native)}`, { gap: 0 });
    b.ruledLines(1);
    b.y += 2;
  });

  b.h2('Reto final');
  b.text('Escribe 3 frases tuyas usando las estructuras de la sesión y dilas en voz alta:', { gap: 0 });
  b.ruledLines(3);
  b.finish(`SpeakRuta-Fallos-Sesion-${sessionNumber}.pdf`);
}
