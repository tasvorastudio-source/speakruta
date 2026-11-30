import { CALQUES } from '../data/blindSpots';

/**
 * Evalúa las 5 respuestas de la práctica de la Clase 1.1.
 * Devuelve una fila por turno: lo que dijo → cómo lo diría un nativo → por qué.
 */
export function evaluateLesson(lesson, answers) {
  const rows = lesson.turns.map((turn, i) => {
    const said = (answers[i] || '').trim();
    const base = { id: turn.id, structureId: turn.structureId, said };

    if (!said) {
      return { ...base, status: 'miss', native: turn.native, why: `${turn.whyMiss} (Esta parte quedó sin respuesta.)` };
    }
    const calque = CALQUES.find((c) => c.re.test(said));
    if (calque) {
      return { ...base, status: 'fix', native: said.replace(calque.re, calque.fix), why: calque.why };
    }
    if (!turn.check(said)) {
      return { ...base, status: 'miss', native: turn.native, why: turn.whyMiss };
    }
    return { ...base, status: 'ok', native: said, why: turn.whyOk };
  });

  const score = rows.filter((r) => r.status === 'ok').length;
  const total = rows.length;
  const message =
    score === total
      ? '¡Clase perfecta! Dominas las 5 estructuras.'
      : score >= 3
        ? '¡Muy bien! Solo te quedan un par de detalles por pulir.'
        : 'Buen comienzo: con el PDF de fallos lo dejarás pulido en 10 minutos.';

  return { rows, score, total, message };
}
