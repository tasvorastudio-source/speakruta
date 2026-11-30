import { BLIND_SPOTS, CALQUES } from '../data/blindSpots';

// Análisis local (sin servidor) de las 4 respuestas del diagnóstico.
// Es una simulación heurística pensada para el modo demo.

const CONNECTORS = ['and', 'but', 'because', 'so', 'then', 'also', 'however', 'after', 'when', 'while', 'first', 'finally', 'although'];
const ES_WORDS = new Set([
  'pero', 'porque', 'trabajo', 'estudio', 'casa', 'también', 'muy', 'yo', 'vivo', 'soy', 'estoy',
  'quiero', 'tengo', 'hola', 'mucho', 'poco', 'semana', 'nosotros', 'amigos', 'una', 'el', 'los', 'las',
]);
const PAST_RE = /\b(went|was|were|did|had|saw|ate|met|played|visited|watched|stayed|cooked|walked|worked|studied|\w{3,}ed)\b/i;
const FILLER_RE = /\b(eh|em|um|uh|erm)\b|\.\.\./i;

const words = (s) => (s.toLowerCase().match(/[a-záéíóúñü']+/g) || []).filter(Boolean);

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
    desc: 'Ya te defiendes: menos teoría, más práctica de frases completas y conectores.',
    support: false,
  },
  avanzado: {
    key: 'avanzado',
    label: 'Ruta Rápida',
    desc: 'Hablas con soltura: vamos directos a pulir fallos y a conversación libre.',
    support: false,
  },
};

export function analyzeAnswers(answers, helps) {
  const clean = answers.map((a) => (a || '').trim());
  const answered = clean.filter(Boolean);
  const helpCount = helps.filter(Boolean).length;
  const empties = clean.length - answered.length;

  const wordCounts = answered.map((a) => words(a).length);
  const avgWords = answered.length ? wordCounts.reduce((x, y) => x + y, 0) / answered.length : 0;
  const shortAnswers = wordCounts.filter((n) => n <= 3).length;

  const all = answered.join(' ');
  const tokens = words(all);
  const connectorTotal = tokens.filter((w) => CONNECTORS.includes(w)).length;
  const spanishTotal = tokens.filter((w) => ES_WORDS.has(w)).length;
  const calqueTotal = CALQUES.filter((c) => c.re.test(all)).length;
  const fillers = answered.filter((a) => FILLER_RE.test(a)).length;
  const lastAnswer = clean[clean.length - 1] || '';
  const noPast = lastAnswer.length > 0 && !PAST_RE.test(lastAnswer);

  // Puntuación de cada freno (más alto = más problema)
  const scores = {
    literal: calqueTotal * 3 + (spanishTotal > 0 ? 1 : 0),
    connectors: avgWords >= 5 ? (connectorTotal <= 1 ? 3 : connectorTotal <= 2 ? 1.5 : 0) : connectorTotal === 0 ? 2 : 0.5,
    hesitation: helpCount * 2 + shortAnswers * 1.5 + empties * 2 + fillers,
    past: noPast || !lastAnswer ? 2.5 : 0,
    vocab: spanishTotal * 2,
  };

  const order = ['connectors', 'literal', 'hesitation', 'past', 'vocab'];
  const ranked = order
    .map((id, i) => ({ id, score: scores[id], i }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const blinds = ranked.slice(0, 3).map((r) => BLIND_SPOTS[r.id]);

  // Nivel interno → ruta (sin etiquetas académicas)
  let routeKey = 'medio';
  if (helpCount >= 2 || avgWords < 4) routeKey = 'base';
  else if (helpCount === 0 && avgWords >= 10 && connectorTotal >= 3) routeKey = 'avanzado';

  // Punto fuerte real
  let strength;
  if (answered.length && helpCount === 0) {
    strength = {
      title: 'Entiendes las preguntas sin ayuda',
      detail: 'No necesitaste la traducción en ninguna pregunta: tu comprensión es una base sólida para hablar.',
    };
  } else if (avgWords >= 8) {
    strength = {
      title: 'Te atreves con frases largas',
      detail: 'Construyes respuestas con bastantes palabras y no te quedas en el «sí / no». Eso es lo más difícil de ganar.',
    };
  } else if (connectorTotal >= 2) {
    strength = {
      title: 'Ya enlazas ideas',
      detail: 'Usas conectores como and o because: tu discurso empieza a sonar como una conversación.',
    };
  } else {
    strength = {
      title: 'Has dado el paso de hablar',
      detail: 'Contestaste las 4 preguntas. Lo más difícil al aprender idiomas es empezar, y tú ya lo hiciste.',
    };
  }

  const observations = [
    helpCount === 0 ? 'No necesitaste la traducción' : `Pulsaste «No entiendo» ${helpCount} ${helpCount === 1 ? 'vez' : 'veces'}`,
    `Tus respuestas tuvieron de media ${Math.round(avgWords)} ${Math.round(avgWords) === 1 ? 'palabra' : 'palabras'}`,
    connectorTotal === 0 ? 'No usaste conectores' : `Usaste ${connectorTotal} ${connectorTotal === 1 ? 'conector' : 'conectores'}`,
  ];

  return {
    strength,
    blinds,
    route: ROUTES[routeKey],
    observations,
    metrics: { helpCount, avgWords, connectorTotal, calqueTotal },
  };
}
