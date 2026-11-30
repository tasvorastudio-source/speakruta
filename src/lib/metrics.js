// Métricas factuales (sin IA) de lo que el usuario ha dicho de verdad.

export const ROUTES = {
  base: {
    key: 'base',
    label: 'Ruta Paso a Paso',
    desc: 'Más apoyo en español, estructuras cortas y mucha repetición para ganar confianza.',
    support: true,
  },
  medio: {
    key: 'medio',
    label: 'Ruta Ágil',
    desc: 'Te defiendes: menos teoría y más práctica de frases completas y conectores.',
    support: false,
  },
  avanzado: {
    key: 'avanzado',
    label: 'Ruta Rápida',
    desc: 'Hablas con soltura: vamos directos a pulir fallos y a conversación libre.',
    support: false,
  },
};

const wordsOf = (s) => (s || '').toLowerCase().match(/[a-záéíóúñü']+/g) || [];

export function computeMetrics(history) {
  const counts = history.map((h) => wordsOf(h.a).length);
  const total = counts.reduce((a, b) => a + b, 0);
  return {
    total,
    avg: history.length ? total / history.length : 0,
    helpCount: history.filter((h) => h.help).length,
  };
}

export function observations(m) {
  const avg = Math.round(m.avg);
  return [
    m.helpCount === 0
      ? 'No necesitaste la traducción'
      : `Pulsaste «No entiendo» ${m.helpCount} ${m.helpCount === 1 ? 'vez' : 'veces'}`,
    `Tus respuestas tuvieron de media ${avg} ${avg === 1 ? 'palabra' : 'palabras'}`,
    `Dijiste ${m.total} ${m.total === 1 ? 'palabra' : 'palabras'} en total`,
  ];
}

/** Una letra suelta o ruido no es una respuesta (la IA valora además si tiene sentido). */
export function isUnintelligible(text) {
  const letters = ((text || '').match(/[a-záéíóúñü]/gi) || []).length;
  return letters < 3 || (wordsOf(text).length === 1 && letters <= 2);
}

/** Une la respuesta de la IA con las métricas reales para mostrar el diagnóstico. */
export function buildAnalysis(result, history) {
  const metrics = computeMetrics(history);
  return {
    strength: result.strength, // null si no hay evidencia: nunca se inventa
    blinds: result.blinds,
    route: ROUTES[result.level] || ROUTES.base,
    summary: result.summary_es,
    limited: Boolean(result.limited),
    faults: result.faults || [],
    vocab: result.vocab || [],
    observations: observations(metrics),
    metrics,
  };
}
