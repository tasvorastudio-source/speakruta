// MODO ADMIN `?demo=1`: datos de prueba realistas para recorrer TODO el mapa sin llamar a OpenAI, Groq ni Formspree (0 € de API).
// Es invisible para los usuarios normales: solo se activa si la URL incluye ?demo=1.

export const DEMO = (() => {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch {
    return false;
  }
})();

const f = (type, said, native, why, es) => ({ type, said, native, why, es });

// ── Diagnóstico ──
export const DEMO_DIAG_QUESTIONS = [
  { en: 'Hi there! Tell me about yourself and what a normal day looks like for you.', es: '¡Hola! Cuéntame sobre ti y cómo es un día normal para ti.' },
  { en: 'Nice to meet you! Why do you want to improve your English? Tell me more about it.', es: '¡Encantado! ¿Por qué quieres mejorar tu inglés? Cuéntame más.' },
  { en: 'Sounds important. Tell me about something interesting that happened to you last week.', es: 'Suena importante. Cuéntame algo interesante que te pasó la semana pasada.' },
  { en: 'What would you do if you got a job offer abroad? Explain why.', es: '¿Qué harías si te ofrecieran un trabajo en el extranjero? Explica por qué.' },
];
export const DEMO_DIAG_ANSWERS = [
  'I am Laura, I have 30 years and I work in a bank. Every day I wake up at seven and I go to the oficina by metro.',
  'Because I want a better job. Ayer I have an interview in English and I was very nervous.',
  'Last week I go to Valencia with my friends. We eat paella and was very good.',
  'If I will get a job abroad I will go because is a great opportunity for my career.',
];
export const DEMO_DIAG_RESULT = {
  strength: { title: 'Te explicas con ideas completas', detail: 'Respondes con frases largas y enlazas ideas con «because» y «and».' },
  blinds: [
    { title: 'Tiempos del pasado sin conjugar', detail: 'Dijiste «Last week I go» y «We eat paella»: usas el presente para hablar del pasado.', tip: 'Cada sesión empieza con una fórmula de pasado para automatizarlo.' },
    { title: 'Calcos del español', detail: 'Dijiste «I have 30 years» y soltaste «oficina» y «ayer» en español.', tip: 'Trabajaremos las expresiones fijas (edad, tiempo) y el vocabulario que te falta.' },
    { title: 'Condicionales mal formados', detail: 'Dijiste «If I will get a job»: tras «if» no va «will».', tip: 'Practicarás el primer condicional en situaciones reales de entrevista.' },
  ],
  faults: [
    f('grammar', 'I have 30 years', 'I am 30 years old', 'La edad se dice con «to be», no con «have».', 'Tengo 30 años'),
    f('tense', 'Last week I go to Valencia', 'Last week I went to Valencia', 'Pasado simple: go -> went.', 'La semana pasada fui a Valencia'),
    f('tense', 'We eat paella and was very good', 'We ate paella and it was very good', 'Pasado de «eat» y sujeto «it».', 'Comimos paella y estaba muy buena'),
    f('grammar', 'If I will get a job', 'If I get a job', 'Tras «if» va presente, no «will».', 'Si consigo un trabajo'),
    f('spanish_word', 'oficina', 'office', 'Palabra dicha en español.', 'Voy a la oficina'),
  ],
  vocab: [
    { es: 'oficina', en: 'office' },
    { es: 'Ayer', en: 'yesterday' },
  ],
  level: 'medio',
  summary_es: 'Te haces entender y enlazas ideas, pero conjugas poco el pasado y calcas del español. Con práctica guiada lo corregimos rápido.',
  limited: false,
};

// ── Planes de clase ──
const VOCAB1 = [
  { en: 'to apply for a job', es: 'solicitar un empleo' },
  { en: 'strengths', es: 'puntos fuertes' },
  { en: 'to hire', es: 'contratar' },
  { en: 'deadline', es: 'fecha límite' },
  { en: 'team player', es: 'persona que trabaja bien en equipo' },
  { en: 'experience', es: 'experiencia' },
];
const VOCAB2 = [
  { en: 'salary range', es: 'rango salarial' },
  { en: 'to negotiate', es: 'negociar' },
  { en: 'benefits package', es: 'paquete de beneficios' },
  { en: 'counteroffer', es: 'contraoferta' },
  { en: 'raise', es: 'aumento de sueldo' },
  { en: 'to be worth', es: 'valer la pena' },
];

export function demoPlan(n = 1) {
  const second = n > 1;
  return {
    title: second ? 'Negociar tu sueldo con seguridad' : 'Defender tu CV en una entrevista',
    goal: second ? 'Negociar y usar el pasado y el condicional con soltura.' : 'Practicar el pasado simple y presentarte con seguridad.',
    focus: second ? 'Negociación y condicionales' : 'Pasado y presentación',
    topic: second ? 'Salary negotiation' : 'Job interview at an international company',
    dynamic: second ? 'Negotiation' : 'Job interview',
    mission: second
      ? 'You received a job offer and must negotiate salary and start date with the HR manager.'
      : 'You are interviewing for a marketing role and must convince the interviewer you are the right person.',
    twist: second
      ? 'The company says the budget is lower than expected and offers a different benefit instead.'
      : 'The interviewer says the role means relocating next month and starts asking tough questions.',
    ask: n % 2 === 1,
    recheck: second
      ? [
          { target: 'Last week I went to Valencia', es: 'La semana pasada fui a Valencia', from: 'Last week I go to Valencia' },
          { target: 'I am 30 years old', es: 'Tengo 30 años', from: 'I have 30 years' },
          { target: 'office', es: 'oficina', from: 'oficina' },
        ]
      : [],
    warmup: {
      formula: {
        name: second ? 'Fórmula de contraoferta' : 'Fórmula STAR corta',
        frame: second ? 'I would accept if ___, because ___.' : 'Last year I ___, so I ___ and the result was ___.',
        steps_es: second
          ? ['Pon tu condición con «if»', 'Explica el motivo con «because»', 'Cierra con una pregunta abierta']
          : ['Cuenta qué pasó (pasado)', 'Di qué hiciste tú', 'Cierra con el resultado'],
        example: second ? 'I would accept if the salary were higher, because I have more experience.' : 'Last year I led a small team, so I organized weekly meetings and we finished early.',
      },
      connectors: [
        { en: 'As a result,', es: 'Como resultado,', example: 'As a result, our sales grew by ten percent.', why: 'Te falta cerrar tus ideas con un resultado.' },
        { en: 'That is why', es: 'Por eso', example: 'That is why I applied for this position.', why: 'Para explicar motivos sin traducir «por eso».' },
        { en: 'Even though', es: 'Aunque', example: 'Even though it was hard, I learned a lot.', why: 'Para contrastar ideas con naturalidad.' },
      ],
      activation: {
        en: second ? 'I would accept if the benefits were better, even though the salary is lower.' : 'Last year I changed jobs, so I learned a lot, even though it was hard.',
        es: second ? 'Aceptaría si los beneficios fueran mejores, aunque el sueldo sea menor.' : 'El año pasado cambié de trabajo, así que aprendí mucho, aunque fue difícil.',
      },
    },
    topic_vocab: second ? VOCAB2 : VOCAB1,
    opener: second
      ? { en: 'Congratulations, we would love to hire you! So, tell me, what did you do last week to prepare for this offer?', es: '¡Enhorabuena, nos encantaría contratarte! Cuéntame, ¿qué hiciste la semana pasada para preparar esta oferta?' }
      : { en: 'Welcome! Thanks for coming in. Tell me about a project you led last year and what happened.', es: '¡Bienvenido! Gracias por venir. Cuéntame un proyecto que lideraste el año pasado y qué pasó.' },
  };
}

// ── Conversación de clase (8 turnos) ──
export const DEMO_TURNS = [
  { tutor: 'Welcome! Tell me about a project you led last year and what happened.', learner: 'Last year I lead a project about new clients and was very good.', faults: [f('tense', 'I lead a project', 'I led a project', 'Pasado irregular: lead -> led.', 'Lideré un proyecto'), f('grammar', 'and was very good', 'and it went very well', 'Falta el sujeto «it».', 'Y salió muy bien')] },
  { tutor: 'That sounds great. How did your team feel about it?', learner: 'They were happy. Mi jefe said that we are the best team of the office.', faults: [f('spanish_word', 'Mi jefe', 'My boss', 'Palabra dicha en español.', 'Mi jefe dijo que éramos el mejor equipo'), f('vocabulary', 'the best team of the office', 'the best team in the office', 'Tras superlativo va «in».', 'El mejor equipo de la oficina')] },
  { tutor: 'Wow, high praise. What was the hardest part?', learner: 'The deadline because we have only two weeks.', faults: [f('tense', 'we have only two weeks', 'we only had two weeks', 'Pasado: have -> had.', 'Solo teníamos dos semanas')] },
  { tutor: 'Two weeks is tight! How did you manage the stress?', learner: 'I make a list every morning and I ask for help when I need it.', faults: [f('tense', 'I make a list', 'I made a list', 'Seguimos hablando del pasado.', 'Hacía una lista cada mañana')] },
  { tutor: 'Now, imagine this job means moving to London next month. Would that be a problem?', learner: 'No problem, I am agree with moving.', faults: [f('grammar', 'I am agree', 'I agree', '«Agree» es un verbo, no lleva «am».', 'Estoy de acuerdo')] },
  { tutor: 'Now ask me two questions about the company.', learner: 'What is the salary? And how many days of holidays I have?', faults: [f('grammar', 'how many days of holidays I have', 'how many days of holiday do I have', 'Orden de pregunta: auxiliar + sujeto.', '¿Cuántos días de vacaciones tengo?')] },
  { tutor: 'The salary is competitive, and you get 25 days. Why should we choose you?', learner: 'Because I have much experience and I am very responsible person.', faults: [f('grammar', 'I have much experience', 'I have a lot of experience', '«Much» no se usa en afirmativas.', 'Tengo mucha experiencia'), f('grammar', 'very responsible person', 'a very responsible person', 'Falta el artículo «a».', 'Una persona muy responsable')] },
  { tutor: 'Great answer. Where do you see yourself in five years?', learner: 'In five years I would like to be a manager, and I will work hard to get there.', faults: [] },
].map((t, i) => ({
  ...t,
  correction: t.faults.length ? { ...t.faults[0], native: t.faults[0].native, why: t.faults[0].why } : null,
  vocab: t.faults.filter((x) => x.type === 'spanish_word').map((x) => ({ es: x.said, en: x.native })),
  signals: { confidence: 0.84, secondsBeforeSpeaking: 1.8 + (i % 3), speakingSeconds: 6 + i },
}));

export const DEMO_CHAT_LINES = [
  { en: 'Easy fix: "I led". And what did your team think about it?', es: 'Fácil de arreglar: «I led». ¿Y qué pensó tu equipo?' },
  { en: 'Ha, "my boss" is the one! What was the hardest part?', es: 'Ja, «my boss». ¿Cuál fue la parte más difícil?' },
  { en: 'Two weeks is tight! "We only had", by the way. How did you manage the stress?', es: '¡Dos semanas es poco! «We only had», por cierto. ¿Cómo llevaste el estrés?' },
  { en: 'Smart. Now a twist: this job means moving to London next month. Would you take it, and what would you need?', es: 'Lista. Ahora un giro: este trabajo implica mudarte a Londres el mes que viene. ¿Lo aceptarías y qué necesitarías?' },
  { en: 'Great. Now ask me two questions about the company.', es: 'Muy bien. Ahora hazme dos preguntas sobre la empresa.' },
  { en: 'The pay is competitive and you get 25 days. Tell me, why should we choose you?', es: 'El sueldo es competitivo y tienes 25 días. ¿Por qué deberíamos elegirte?' },
  { en: 'Convincing. Where do you see yourself in five years, and what will you do to get there?', es: 'Convincente. ¿Dónde te ves en cinco años y qué harás para llegar?' },
  { en: 'That was a strong interview. See you next class!', es: 'Ha sido una gran entrevista. ¡Hasta la próxima clase!' },
];

// ── Evaluación final con cuaderno de apuntes ──
const DETAIL = {
  tense: { rule: 'Pasado simple irregular', explanation: 'Cuando cuentas algo que ya pasó, el verbo va en pasado. Los irregulares no llevan -ed: lead -> led, have -> had, make -> made.', examples: ['Last month I led a workshop for forty people.', 'We had a meeting yesterday and I made the notes.'] },
  grammar: { rule: 'Estructura de la frase', explanation: 'En inglés la frase necesita sujeto y el orden es sujeto + verbo. En preguntas, el auxiliar va antes del sujeto.', examples: ['It went very well, so everyone was happy.', 'How many days of holiday do I have?'] },
  spanish_word: { rule: 'Vocabulario', explanation: 'Si te quedas en blanco, di una palabra parecida en inglés o rodea la idea; así no cortas el ritmo.', examples: ['My boss is very supportive.', 'I told my boss about the plan.'] },
  vocabulary: { rule: 'Preposición con superlativos', explanation: 'Tras un superlativo se usa «in» con lugares o grupos: the best team in the office.', examples: ['She is the fastest runner in the school.', 'It is the oldest building in town.'] },
};
export const DEMO_EVAL = (() => {
  const faults = [];
  DEMO_TURNS.forEach((t, ti) =>
    t.faults.forEach((x) =>
      faults.push({ type: x.type, said: x.said, native: x.native, correct: x.native, why: x.why, note: x.why, es: x.es, turn: ti, ...(DETAIL[x.type] || DETAIL.grammar) }),
    ),
  );
  const rows = [];
  DEMO_TURNS.forEach((t, ti) => {
    const mine = faults.filter((x) => x.turn === ti);
    if (!mine.length) rows.push({ status: 'ok', said: t.learner, native: t.learner, why: 'Sin fallos detectados en esta frase.', rule: '', examples: [] });
    else mine.forEach((x) => rows.push({ status: 'fix', said: x.said, native: x.native, why: x.explanation, rule: x.rule, examples: x.examples, type: x.type }));
  });
  return {
    rows,
    score: 0,
    total: DEMO_TURNS.length,
    message: 'Hablaste con mucha fluidez; el pasado irregular y las estructuras fijas son tu mejora más rápida.',
    weak_points: ['Pasado irregular', 'Falta de sujeto en la frase', 'Orden en las preguntas'],
    faults,
    vocab: [{ es: 'Mi jefe', en: 'My boss' }, { es: 'oficina', en: 'office' }],
    next_focus: 'Pasado irregular y condicionales reales',
    notebook: {
      vocab: [
        { es: 'Mi jefe', en: 'my boss', usage: 'Se usa para hablar de la persona que te dirige; «manager» es más formal.', examples: ['My boss gave me great feedback.', 'I talked to my boss about a raise.'] },
        { es: 'oficina', en: 'office', usage: 'Lugar de trabajo; se dice «at the office» o «in the office».', examples: ['I usually get to the office at eight.', 'Our office is close to the metro.'] },
      ],
      tenses: [
        {
          name: 'Past Simple',
          when_es: 'Para acciones terminadas en un momento del pasado (last year, yesterday, two weeks ago).',
          forms: { affirmative: 'I led / She made a list', negative: "I didn't lead / She didn't make a list", question: 'Did you lead the project?' },
          example: 'Tú dijiste «I lead a project»; en pasado: «I led a project».',
        },
        {
          name: 'Present Simple (to be / agree)',
          when_es: '«Agree» es un verbo normal: no se combina con «am/is/are».',
          forms: { affirmative: 'I agree / She agrees', negative: "I don't agree / She doesn't agree", question: 'Do you agree?' },
          example: 'Tú dijiste «I am agree»; correcto: «I agree».',
        },
      ],
      rules: [
        { title: 'Orden en las preguntas', rule_es: 'En preguntas va: palabra interrogativa + auxiliar + sujeto + verbo.', contrast: [{ wrong: 'How many days I have?', right: 'How many days do I have?' }] },
        { title: 'Superlativos y «in»', rule_es: 'Tras un superlativo con lugar o grupo se usa «in», no «of».', contrast: [{ wrong: 'the best team of the office', right: 'the best team in the office' }] },
        { title: 'Primer condicional', rule_es: 'Después de «if» va presente simple; «will» solo en la otra parte de la frase.', contrast: [{ wrong: 'if I will work hard', right: 'if I work hard, I will...' }] },
      ],
      fluency_tips: [
        'Respondiste casi sin pausas (1-3 s): mantén ese ritmo y haz una micro-pausa antes de conjugar el verbo en pasado.',
        'Tu mayor calco es soltar palabras en español («mi jefe», «oficina»): ten a mano una palabra comodín como «the person I work for».',
        'Varias frases empiezan sin sujeto («and was very good»): empieza siempre con I / it / we.',
      ],
    },
    blitz: [
      { es: 'Lideré un proyecto', native: 'I led a project', ok: false },
      { es: 'Solo teníamos dos semanas', native: 'We only had two weeks', ok: true },
      { es: 'Estoy de acuerdo', native: 'I agree', ok: false },
      { es: 'Si trabajo duro', native: 'If I work hard', ok: false },
      { es: 'Tengo mucha experiencia', native: 'I have a lot of experience', ok: true },
    ],
  };
})();

// ── Respuestas simuladas del tutor (sustituyen a /api/tutor) ──
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export async function demoTutor(action, payload = {}) {
  await delay();
  switch (action) {
    case 'session_start':
      return { token: 'demo-token', exp: Math.floor(Date.now() / 1000) + 3600, limits: 'off' };
    case 'diagnosis_turn': {
      const accepted = (payload.history || []).length;
      if (!payload.pending) return { understood: true, ...DEMO_DIAG_QUESTIONS[0], difficulty: 'same', vocab: [], done: false };
      if (accepted + 1 >= 4) return { understood: true, en: '', es: '', difficulty: 'same', vocab: [], done: true };
      return { understood: true, ...DEMO_DIAG_QUESTIONS[accepted + 1], difficulty: 'same', vocab: accepted === 0 ? [{ es: 'oficina', en: 'office' }] : [], done: false };
    }
    case 'diagnosis_result':
      return DEMO_DIAG_RESULT;
    case 'lesson_plan':
      return demoPlan(Number(payload.sessionNumber) || 1);
    case 'chat_turn': {
      const n = Math.max(1, Math.min(8, Number(payload.turnNumber) || 1));
      const t = DEMO_TURNS[n - 1];
      const line = DEMO_CHAT_LINES[n - 1];
      const faults = t?.faults || [];
      return {
        understood: true,
        en: line.en,
        es: line.es,
        faults,
        correction: faults[0] || null,
        difficulty: 'up',
        vocab: t?.vocab || [],
        done: n >= 8 || Boolean(payload.final),
      };
    }
    case 'lesson_eval':
      return DEMO_EVAL;
    case 'help_question':
      return {
        answer_es: 'Puedes decirlo así: es una expresión muy común en entrevistas.',
        phrases: [{ en: 'I would like to ask about the salary range.', es: 'Me gustaría preguntar por el rango salarial.' }],
        vocab: [],
        back_es: 'Ahora dilo tú en voz alta.',
      };
    default:
      return {};
  }
}
