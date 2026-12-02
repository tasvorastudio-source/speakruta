// MODO ADMIN `?demo=1`: datos de prueba realistas para recorrer TODO el mapa sin llamar a OpenAI, Groq ni Formspree (0 € de API).
// Es invisible para los usuarios normales: solo se activa si la URL incluye ?demo=1.

export const DEMO = (() => {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch {
    return false;
  }
})();

// correct/note: mismos campos que devuelve el diagnóstico real (para la guía PDF); explain: explicación concreta con contexto
const f = (type, said, native, why, es, explain = '') => ({ type, said, native, why, es, explain, correct: native, note: why });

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
    block2_opener: second
      ? { en: 'Good start! Now a twist: the company says the budget is lower than expected, but they can offer other benefits. Tell me in detail what you would ask for instead, and why it matters to you.', es: '¡Buen comienzo! Ahora un giro: la empresa dice que el presupuesto es menor, pero ofrece otros beneficios. Cuéntame con detalle qué pedirías y por qué es importante para ti.' }
      : { en: 'Good first part! Now a twist: the role means relocating to London next month. Tell me in detail how you would handle that move, and what you would need from the company.', es: '¡Buena primera parte! Ahora un giro: el puesto implica mudarte a Londres el mes que viene. Cuéntame con detalle cómo llevarías esa mudanza y qué necesitarías de la empresa.' },
    closings: {
      block1: { say: '¡Muy bien esta primera parte! Hacemos un respiro de 10 segundos para que veas los fallos clave de ahora antes de pasar al Bloque 2.' },
      block2: { say: '¡Gran trabajo en esta segunda parte! Pasamos ahora a la Ronda Relámpago para fijar tus fallos en voz alta antes de entregarte tus apuntes en PDF.' },
    },
    topic_vocab: second ? VOCAB2 : VOCAB1,
    opener: second
      ? { en: 'Congratulations, we would love to hire you! So, tell me, what did you do last week to prepare for this offer?', es: '¡Enhorabuena, nos encantaría contratarte! Cuéntame, ¿qué hiciste la semana pasada para preparar esta oferta?' }
      : { en: 'Welcome! Thanks for coming in. Tell me about a project you led last year and what happened.', es: '¡Bienvenido! Gracias por venir. Cuéntame un proyecto que lideraste el año pasado y qué pasó.' },
  };
}

// ── Conversación de clase (8 turnos) ──
export const DEMO_TURNS = [
  { tutor: 'Welcome! Tell me about a project you led last year and what happened.', learner: 'Last year I lead a project about new clients and was very good.', faults: [f('tense', 'I lead a project', 'I led a project', 'Pasado irregular: lead -> led.', 'Lideré un proyecto', "Cuando contabas el proyecto que lideraste el año pasado dijiste «I lead a project», pero al hablar de una acción ya terminada se usa el irregular «I led a project»."), f('grammar', 'and was very good', 'and it went very well', 'Falta el sujeto «it».', 'Y salió muy bien', "Al valorar cómo salió el proyecto dijiste «and was very good»: en inglés la frase necesita sujeto, así que se dice «and it went very well».")] },
  { tutor: 'That sounds great. How did your team feel about it?', learner: 'They were happy. Mi jefe said that we are the best team of the office.', faults: [f('spanish_word', 'Mi jefe', 'My boss', 'Palabra dicha en español.', 'Mi jefe dijo que éramos el mejor equipo', "Al hablar de cómo se sintió tu equipo soltaste «Mi jefe» en español; en inglés es «my boss»."), f('vocabulary', 'the best team of the office', 'the best team in the office', 'Tras superlativo va «in».', 'El mejor equipo de la oficina', "Al presumir de tu equipo dijiste «the best team of the office»; tras un superlativo con lugar se usa «in»: «the best team in the office».")] },
  { tutor: 'Wow, high praise. What was the hardest part?', learner: 'The deadline because we have only two weeks.', faults: [f('tense', 'we have only two weeks', 'we only had two weeks', 'Pasado: have -> had.', 'Solo teníamos dos semanas', "Cuando explicabas lo más difícil del proyecto dijiste «we have only two weeks», pero era algo ya pasado: «we only had two weeks».")] },
  { tutor: 'Two weeks is tight! How did you manage the stress?', learner: 'I make a list every morning and I ask for help when I need it.', faults: [f('tense', 'I make a list', 'I made a list', 'Seguimos hablando del pasado.', 'Hacía una lista cada mañana', "Cuando contabas cómo manejabas el estrés en tu anterior proyecto dijiste «I make a list», pero al hablar de una acción ya terminada se usa el irregular «I made a list».")] },
  { tutor: 'Now, imagine this job means moving to London next month. Would that be a problem?', learner: 'No problem, I am agree with moving.', faults: [f('grammar', 'I am agree', 'I agree', '«Agree» es un verbo, no lleva «am».', 'Estoy de acuerdo', "Al responder si te mudarías a Londres dijiste «I am agree»: «agree» ya es un verbo, así que se dice «I agree» sin «am».")] },
  { tutor: 'Now ask me two questions about the company.', learner: 'What is the salary? And how many days of holidays I have?', faults: [f('grammar', 'how many days of holidays I have', 'how many days of holiday do I have', 'Orden de pregunta: auxiliar + sujeto.', '¿Cuántos días de vacaciones tengo?', "En tu pregunta sobre las vacaciones el orden fue de afirmación; en preguntas va auxiliar + sujeto: «how many days of holiday do I have».")] },
  { tutor: 'The salary is competitive, and you get 25 days. Why should we choose you?', learner: 'Because I have much experience and I am very responsible person.', faults: [f('grammar', 'I have much experience', 'I have a lot of experience', '«Much» no se usa en afirmativas.', 'Tengo mucha experiencia', "Al explicar por qué deberían elegirte dijiste «I have much experience»; en afirmativas se usa «a lot of»: «I have a lot of experience»."), f('grammar', 'very responsible person', 'a very responsible person', 'Falta el artículo «a».', 'Una persona muy responsable', "Al describirte dijiste «very responsible person»: con un singular contable hace falta artículo, «a very responsible person».")] },
  { tutor: 'Great answer. Where do you see yourself in five years?', learner: 'In five years I would like to be a manager, and I will work hard to get there.', faults: [] },
].map((t, i) => ({
  ...t,
  correction: t.faults.length ? { ...t.faults[0], native: t.faults[0].native, why: t.faults[0].why } : null,
  vocab: t.faults.filter((x) => x.type === 'spanish_word').map((x) => ({ es: x.said, en: x.native })),
  signals: { confidence: 0.84, secondsBeforeSpeaking: 1.8 + (i % 3), speakingSeconds: 6 + i },
}));

export const DEMO_CHAT_LINES = [
  { en: 'A project about new clients, that sounds like a real challenge, and it went well, great! Quick tweak: we say "I led a project", because lead becomes led in the past. How did your team react to the results?', es: 'Un proyecto sobre nuevos clientes, ¡qué reto, y salió bien! Pequeño ajuste: decimos «I led a project», porque lead pasa a led en pasado. ¿Cómo reaccionó tu equipo a los resultados?' },
  { en: 'Ha, "mi jefe" is "my boss" in English, no stress at all! And we say "the best team in the office", with "in". It sounds like a proud moment. What was the hardest part of that project?', es: 'Ja, «mi jefe» es «my boss» en inglés, ¡sin problema! Y decimos «the best team in the office», con «in». Suena a momento de orgullo. ¿Cuál fue la parte más difícil de ese proyecto?' },
  { en: 'Two weeks is really tight, I can feel that pressure! Since it is already finished, we say "we only had two weeks", with had. That sounds more natural, do not worry. How did you manage the stress while the deadline got closer?', es: 'Dos semanas es muy poco, ¡noto esa presión! Como ya terminó, decimos «we only had two weeks», con had. Suena más natural, tranquilo. ¿Cómo manejaste el estrés mientras se acercaba la fecha límite?' },
  { en: 'Making a list every morning is such a smart habit! Just a tiny fix: for something you did back then, say "I made a list". Now a twist: this job means moving to London next month. Would you take it, and what would you need?', es: '¡Hacer una lista cada mañana es un gran hábito! Un pequeño arreglo: para algo que hacías entonces, «I made a list». Ahora un giro: este trabajo implica mudarte a Londres el mes que viene. ¿Lo aceptarías y qué necesitarías?' },
  { en: 'I love that confidence! Small thing: "agree" is a verb on its own, so we simply say "I agree", no "am". Now let us switch roles: ask me two questions in English about the company, anything you would like to know.', es: '¡Me encanta esa seguridad! Detalle: «agree» ya es un verbo, así que se dice «I agree», sin «am». Cambiamos de papeles: hazme dos preguntas en inglés sobre la empresa, lo que quieras saber.' },
  { en: 'Good questions! The salary is competitive and you get twenty-five days of holiday. One fix: in questions the helper comes first, "how many days do I have". Now tell me, why should we choose you for this role?', es: '¡Buenas preguntas! El sueldo es competitivo y tienes veinticinco días de vacaciones. Un arreglo: en las preguntas va primero el auxiliar, «how many days do I have». Ahora dime, ¿por qué deberíamos elegirte?' },
  { en: 'That is a strong answer, I can see you are serious about it! Two quick fixes: "a lot of experience" and "a very responsible person", with the article. Where do you see yourself in five years, and how will you get there?', es: '¡Una respuesta sólida, se nota que vas en serio! Dos arreglos rápidos: «a lot of experience» y «a very responsible person», con el artículo. ¿Dónde te ves en cinco años y cómo llegarás?' },
  { en: 'That was a strong interview, you handled the pressure really well. See you in the next class!', es: 'Ha sido una gran entrevista, has llevado muy bien la presión. ¡Hasta la próxima clase!' },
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
          when_es: 'Para acciones terminadas en un momento concreto del pasado (last year, yesterday, two weeks ago). Si la acción sigue o es un hábito actual, usa Present Simple.',
          structures: [
            { kind: 'Afirmativa', formula: 'Sujeto + verbo en pasado', explain: 'Los regulares añaden -ed; los irregulares cambian (lead -> led, have -> had, make -> made).', examples: ['I led a project last year.', 'She made a list every morning.'] },
            { kind: 'Negativa', formula: "Sujeto + didn't + verbo en infinitivo", explain: "El auxiliar «didn't» ya marca el pasado, por eso el verbo vuelve al infinitivo (no «didn't led»).", examples: ["I didn't lead that project.", "We didn't have much time."] },
            { kind: 'Interrogativa', formula: 'Did + sujeto + verbo en infinitivo?', explain: '«Did» lleva el pasado; el verbo principal queda en infinitivo.', examples: ['Did you lead the project?', 'Did she make a list?'] },
          ],
          exception: { title: 'Verbo To Be: was / were', text: "«To be» no usa «did»: afirmativa «I was / you were», negativa «I wasn't», pregunta «Was it good?»." },
          short_answers: "Yes, I did. / No, I didn't.  (con To Be: Yes, it was. / No, it wasn't.)",
          example: 'Tú dijiste «I lead a project» y «we have only two weeks»; en pasado: «I led a project» y «we only had two weeks».',
        },
        {
          name: 'Present Simple (agree / do-does)',
          when_es: 'Para verbos normales en presente. «Agree» es un verbo, así que no lleva «am/is/are» delante.',
          structures: [
            { kind: 'Afirmativa', formula: 'Sujeto + verbo (+ s con he/she/it)', explain: 'Sin «am»: el verbo ya expresa la acción.', examples: ['I agree with you.', 'She agrees with the plan.'] },
            { kind: 'Negativa', formula: "Sujeto + don't / doesn't + infinitivo", explain: "«Doesn't» lleva la -s de he/she/it; el verbo queda en infinitivo.", examples: ["I don't agree.", "He doesn't agree."] },
            { kind: 'Interrogativa', formula: 'Do / Does + sujeto + infinitivo?', explain: 'Do con I/you/we/they; does con he/she/it.', examples: ['Do you agree?', 'Does she agree?'] },
          ],
          exception: null,
          short_answers: "Yes, I do. / No, I don't.",
          example: 'Tú dijiste «I am agree»; correcto: «I agree».',
        },
      ],
      rules: [
        { title: 'Orden en las preguntas', formula: 'Palabra interrogativa + auxiliar + sujeto + verbo', why_es: 'En español el sujeto puede quedarse donde está («¿Cuántos días tengo?»); en inglés el auxiliar (do/does/did) se coloca antes del sujeto.', contrast: [{ wrong: 'How many days I have?', right: 'How many days do I have?' }, { wrong: 'Where you live?', right: 'Where do you live?' }] },
        { title: 'Superlativos y «in»', formula: 'the + superlativo + in + lugar o grupo', why_es: 'El español usa «de» («el mejor equipo de la oficina»), pero en inglés tras un superlativo con lugar o grupo se usa «in».', contrast: [{ wrong: 'the best team of the office', right: 'the best team in the office' }, { wrong: 'the biggest city of Spain', right: 'the biggest city in Spain' }] },
        { title: 'Primer condicional', formula: 'If + presente simple, will + infinitivo', why_es: 'En español se usa presente en la condición con «si», pero al traducir se cuela «will»: en inglés «will» va solo en la parte del resultado.', contrast: [{ wrong: 'if I will work hard', right: 'if I work hard, I will...' }, { wrong: 'If it will rain, we stay', right: "If it rains, we'll stay" }] },
      ],
      exercises: [
        { prompt: 'Last year I ___ a project about new clients.', answer: 'led', hint: 'pasado de lead' },
        { prompt: 'I ___ with moving to London.', answer: 'agree', hint: 'sin «am»' },
        { prompt: 'How many days of holiday ___ I have?', answer: 'do', hint: 'auxiliar en preguntas' },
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

// ── Dudas escritas («¿cómo se dice…?»): respuesta coherente con lo que se escribió, sin llamar a la IA ──
const DICT = {
  casa: ['house', 'I live in a small house near the beach.', 'Vivo en una casa pequeña cerca de la playa.', 'Para el lugar donde vives también se usa «home».'],
  perro: ['dog', 'My dog sleeps in the living room.', 'Mi perro duerme en el salón.', ''],
  gato: ['cat', 'We have a cat called Luna.', 'Tenemos un gato llamado Luna.', ''],
  coche: ['car', 'I go to work by car.', 'Voy al trabajo en coche.', ''],
  trabajo: ['job / work', 'I love my job, but I have a lot of work today.', 'Me encanta mi trabajo, pero hoy tengo mucho trabajo.', '«Job» es el empleo (contable); «work» es la tarea o el trabajo en general.'],
  jefe: ['boss', 'My boss is very supportive.', 'Mi jefe me apoya mucho.', ''],
  oficina: ['office', 'I get to the office at eight.', 'Llego a la oficina a las ocho.', ''],
  reunion: ['meeting', 'I have a meeting at ten.', 'Tengo una reunión a las diez.', ''],
  sueldo: ['salary', 'I would like to discuss the salary.', 'Me gustaría hablar del sueldo.', ''],
  vacaciones: ['holiday / vacation', 'I am going on holiday next week.', 'Me voy de vacaciones la semana que viene.', '«Holiday» en inglés británico, «vacation» en americano.'],
  viaje: ['trip', 'The trip to London was amazing.', 'El viaje a Londres fue increíble.', ''],
  billete: ['ticket', 'I need to buy a train ticket.', 'Necesito comprar un billete de tren.', ''],
  hotel: ['hotel', 'We stayed in a small hotel.', 'Nos alojamos en un hotel pequeño.', ''],
  comida: ['food / meal', 'The food was delicious.', 'La comida estaba deliciosa.', ''],
  amigo: ['friend', 'My best friend lives in Madrid.', 'Mi mejor amigo vive en Madrid.', ''],
  familia: ['family', 'My family is very close.', 'Mi familia es muy unida.', ''],
  dinero: ['money', 'I do not have much money.', 'No tengo mucho dinero.', ''],
  tiempo: ['time / weather', 'I do not have time. The weather is nice.', 'No tengo tiempo. Hace buen tiempo.', 'Según el contexto: «time» (tiempo libre) o «weather» (clima).'],
  entrevista: ['interview', 'I have a job interview tomorrow.', 'Mañana tengo una entrevista de trabajo.', ''],
  empresa: ['company', 'I work for a big company.', 'Trabajo para una empresa grande.', ''],
  ayer: ['yesterday', 'Yesterday I went to the gym.', 'Ayer fui al gimnasio.', ''],
  manana: ['tomorrow / morning', 'See you tomorrow morning.', 'Nos vemos mañana por la mañana.', '«Tomorrow» = el día siguiente; «morning» = la mañana.'],
};
const unaccent = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function demoHelp(question = '') {
  const clean = unaccent(question).replace(/[¿?¡!.,]/g, ' ').replace(/\b(como|se|dice|decir|en|ingles|english|que|significa|la|el|los|las|un|una|palabra|expresion|quiero)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const key = clean.split(' ').find((w) => DICT[w]);
  if (key) {
    const [en, example, exampleEs, note] = DICT[key];
    return {
      answer_es: `«${key}» en inglés se dice «${en}».${note ? ` ${note}` : ''}`,
      phrases: [{ en: example, es: exampleEs }],
      vocab: [{ es: key, en: en.split(' / ')[0] }],
      back_es: 'Ahora úsala tú en tu respuesta.',
    };
  }
  const shown = clean || String(question).trim() || 'eso';
  return {
    answer_es: `Sobre «${shown}»: si no sabes la palabra exacta, rodea la idea con palabras sencillas y sigue hablando.`,
    phrases: [{ en: "I don't know the exact word, but it is something like...", es: 'No sé la palabra exacta, pero es algo como...' }],
    vocab: [],
    back_es: 'Prueba a decirlo con otras palabras.',
  };
}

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
      return demoHelp(payload.question);
    default:
      return {};
  }
}
