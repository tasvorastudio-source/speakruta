// Catálogo de "puntos ciegos" al hablar. Nunca se usan etiquetas académicas de nivel.
export const BLIND_SPOTS = {
  literal: {
    id: 'literal',
    title: 'Traduces literal del español',
    detail:
      'Algunas frases salen con el molde del español (por ejemplo «I have 30 years»). El inglés tiene sus propios moldes y hay que aprenderlos como bloques.',
    tip: 'En la Clase 1.1 aprendes bloques listos (I’m…, I work as…, I’d like to…) para dejar de traducir palabra por palabra.',
    color: 'berry',
  },
  connectors: {
    id: 'connectors',
    title: 'Te faltan conectores naturales',
    detail:
      'Tus frases suenan sueltas, como piezas sin pegamento. Faltan puentes como and, but, because o so que dan ritmo al discurso.',
    tip: 'Iremos añadiendo 4 conectores básicos a cada respuesta hasta que te salgan solos.',
    color: 'coral',
  },
  hesitation: {
    id: 'hesitation',
    title: 'Dudas al responder rápido',
    detail:
      'Te cuesta arrancar: respuestas muy cortas, pausas o necesidad de ver la traducción antes de contestar.',
    tip: 'Practicarás con respuestas-molde que te dan un arranque seguro en menos de 3 segundos.',
    color: 'sun',
  },
  past: {
    id: 'past',
    title: 'El pasado se te atasca',
    detail:
      'Al contar lo que hiciste sigues en presente (go en vez de went). Es de los fallos más comunes y se arregla con práctica corta.',
    tip: 'Trabajaremos los 10 verbos pasados más usados dentro de mini-historias tuyas.',
    color: 'sky',
  },
  vocab: {
    id: 'vocab',
    title: 'Saltas al español cuando te falta una palabra',
    detail:
      'Cuando no sale una palabra, la dices en español en vez de rodearla con otras palabras sencillas en inglés.',
    tip: 'Aprenderás el truco «explícalo con palabras fáciles» para no bloquearte nunca.',
    color: 'mint',
  },
};

// Calcos típicos del español. Se usan para detectar fallos y para corregirlos.
// `fix` admite $1 para reutilizar el texto capturado.
export const CALQUES = [
  {
    re: /\bi have (\d{1,2}) years?( old)?\b/i,
    fix: "I'm $1 years old",
    why: 'En inglés la edad se dice con «to be» (I’m 30), no con «tener».',
  },
  {
    re: /\bi(?:'m| am) agree\b/i,
    fix: 'I agree',
    why: '«Agree» ya es un verbo: no lleva «am». Es «I agree».',
  },
  {
    re: /\bdepends? of\b/i,
    fix: 'depends on',
    why: 'En inglés «depender» va con «on», no con «of».',
  },
  {
    re: /\bin home\b/i,
    fix: 'at home',
    why: 'Con «casa» se usa «at home» (en casa), no «in home».',
  },
  {
    re: /\bgo to home\b/i,
    fix: 'go home',
    why: '«Home» funciona como lugar: «go home», sin «to».',
  },
  {
    re: /\bmore better\b/i,
    fix: 'better',
    why: '«Better» ya es comparativo: no necesita «more».',
  },
  {
    re: /\bi want that you\b/i,
    fix: 'I want you to',
    why: 'En inglés se dice «want + persona + to + verbo», no «want that».',
  },
  {
    re: /\bmake (?:the )?homework\b/i,
    fix: 'do homework',
    why: 'Los deberes se «hacen» con do, no con make.',
  },
  {
    re: /\bi(?:'m| am) from of\b/i,
    fix: "I'm from",
    why: '«From» ya significa «de»: no necesita «of».',
  },
  {
    re: /\bi (?:no|not) (understand|know|speak)\b/i,
    fix: "I don't $1",
    why: 'La negación necesita «do + not»: «I don’t understand», no «I no understand».',
  },
  {
    re: /\bi work of\b/i,
    fix: 'I work as',
    why: 'Para decir tu profesión usa «I work as…», no «of».',
  },
];
