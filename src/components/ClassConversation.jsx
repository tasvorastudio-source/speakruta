import { useEffect, useRef, useState } from 'react';
import { callTutor } from '../lib/tutorApi';
import { DEMO_CHAT_LINES, DEMO_TURNS } from '../lib/demo';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import ConversationTurn from './ConversationTurn';
import CorrectionChip from './CorrectionChip';
import VocabNote from './VocabNote';
import TurnIndicator from './TurnIndicator';
import TutorBubble, { ThinkingBubble } from './TutorBubble';
import TutorErrorCard from './TutorErrorCard';
import BlockBreak, { topFaults } from './BlockBreak';
import { Arrow } from './Icons';

export const MAX_TURNS = 8;
export const MAX_MS = 10 * 60 * 1000; // un único reloj continuo de 10:00 para toda la clase
const BLOCK = 4; // turnos por bloque
const BLOCK1_MS = 5 * 60 * 1000; // al llegar a 5:00 de clase se cierra el Bloque 1 aunque falten turnos

// Despedidas de cada bloque (texto fijo: coste 0 € de IA). La voz sale firmada en plan.closings.
const CLOSE1 = '¡Muy bien esta primera parte! Hacemos un respiro de 10 segundos para que veas los fallos clave de ahora antes de pasar al Bloque 2.';
const CLOSE2 = '¡Gran trabajo en esta segunda parte! Pasamos ahora a la Ronda Relámpago para fijar tus fallos en voz alta antes de entregarte tus apuntes en PDF.';
const FALLBACK_B2 = {
  en: 'Okay, part two! Something just changed in the situation, so tell me in detail how you would handle it.',
  es: '¡Segunda parte! Algo acaba de cambiar en la situación: cuéntame con detalle cómo lo manejarías.',
};

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function Closing({ say, correction, vocab, onContinue }) {
  const { speak } = useSpeechSynthesis();
  useEffect(() => {
    speak(say, 'es-ES');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-4 animate-fade-up" data-testid="class-closing">
      <CorrectionChip correction={correction} />
      <VocabNote items={vocab} />
      <TutorBubble en={say} onReplay={() => speak(say, 'es-ES')} />
      <button type="button" onClick={onContinue} className="btn-primary w-full text-base" data-testid="to-blitz">
        Continuar <Arrow width={18} height={18} />
      </button>
    </div>
  );
}

// Fase 2 · Conversación real: 2 bloques de 4 turnos con un único reloj de 10:00 (congelado en el respiro entre bloques).
// Si el Bloque 1 llega a 5:00 se cierra solo y pasa al respiro; si el Bloque 2 llega a 0:00 se cierra y pasa a la Ronda Relámpago.
// TODOS los fallos de cada respuesta se guardan para la evaluación y el PDF.
export default function ClassConversation({ plan, profile, onFinish, onMicBlocked, micEpoch, demoStart }) {
  const demoElapsed = demoStart ? BLOCK1_MS : 0; // en la demo, "Respiro" y "Bloque 2" arrancan con 5:00 de clase gastados
  const b2Line = plan.block2_opener || FALLBACK_B2;
  const [turns, setTurns] = useState(() => (demoStart ? DEMO_TURNS.slice(0, BLOCK) : [])); // turnos aceptados [{tutor, learner, faults, correction, vocab, signals}]
  const [block2Start, setBlock2Start] = useState(demoStart === 'block2' ? BLOCK : null); // nº de turnos aceptados al abrirse el Bloque 2
  const demoNext = DEMO_CHAT_LINES[BLOCK - 1];
  const [base, setBase] = useState(demoStart === 'block2' ? demoNext : plan.opener); // la línea del tutor que se está contestando
  const [say, setSay] = useState({ ...(demoStart === 'block2' ? demoNext : plan.opener), clarify: false });
  const [lastCorrection, setLastCorrection] = useState(null);
  const [vocabNote, setVocabNote] = useState([]);
  const [lastAnswer, setLastAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [closing, setClosing] = useState(null);
  const [breakInfo, setBreakInfo] = useState(() => (demoStart === 'break' ? { faults: topFaults(DEMO_TURNS.slice(0, BLOCK)), next: DEMO_CHAT_LINES[BLOCK - 1] } : null)); // respiro entre bloques {faults, next}
  const breakStart = useRef(demoStart === 'break' ? Date.now() : 0); // !=0 = reloj congelado (respiro)
  const turnClock = useRef(demoElapsed); // ms de clase transcurridos cuando empezó el turno actual
  const [remaining, setRemaining] = useState(MAX_MS - demoElapsed);
  const startRef = useRef(Date.now() - demoElapsed);
  const retryRef = useRef(null);
  const reqGen = useRef(0); // invalida respuestas de la IA que llegan tras un cierre por tiempo
  const extraVocab = useRef([]); // palabras que preguntó en sus dudas escritas

  const inBlock2 = block2Start !== null;
  const closings = plan.closings || {};
  const say1 = closings.block1?.say || CLOSE1;
  const say2 = closings.block2?.say || CLOSE2;

  // Cierre por tiempo agotado (se lee siempre del último render para no usar estado antiguo)
  const live = useRef({});
  live.current = { turns, inBlock2, breakInfo, closing, say2, b2Line };

  const closeBlock1 = () => {
    reqGen.current += 1; // cualquier respuesta de la IA en vuelo se descarta
    breakStart.current = Date.now(); // congela el reloj
    setLoading(false);
    setError(null);
    setBreakInfo({ faults: topFaults(live.current.turns), next: live.current.b2Line });
  };
  const closeBlock2 = () => {
    reqGen.current += 1;
    setLoading(false);
    setError(null);
    setClosing({ say: live.current.say2 });
  };

  useEffect(() => {
    const id = setInterval(() => {
      if (breakStart.current) return; // reloj congelado durante el respiro visual
      const elapsed = Date.now() - startRef.current;
      setRemaining(Math.max(0, MAX_MS - elapsed));
      const s = live.current;
      if (s.closing || s.breakInfo) return;
      if (!s.inBlock2 && elapsed >= BLOCK1_MS) closeBlock1();
      else if (s.inBlock2 && elapsed >= MAX_MS) closeBlock2();
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const phrases = [plan.warmup.formula.frame, ...plan.warmup.connectors.map((c) => c.en)].slice(0, 4);

  const request = async (params, history) => {
    retryRef.current = () => request(params, history);
    const gen = ++reqGen.current;
    setLoading(true);
    setError(null);
    setSay(null);
    try {
      const r = await callTutor('chat_turn', {
        plan: { title: plan.title, topic: plan.topic, phrases, mission: plan.mission, twist: plan.twist, ask: plan.ask, recheck: plan.recheck },
        history: history.slice(-6).map((t) => ({ tutor: t.tutor, learner: t.learner, faults: t.faults })),
        faults: profile.faults.slice(0, 6),
        ...params,
      });
      if (gen !== reqGen.current) return; // el bloque ya se cerró por tiempo
      if (!r.understood) {
        // Respuesta absurda o ininteligible: no se cuenta el turno, el tutor pide repetir
        setSay({ en: r.en, es: r.es, clarify: true });
        setAttempt((a) => a + 1);
        setLoading(false);
        return;
      }
      const accepted = {
        tutor: params.pending.tutor,
        learner: params.pending.a,
        faults: r.faults || [],
        correction: r.correction,
        vocab: r.vocab,
        signals: params.pending.signals,
      };
      setTurns([...history, accepted]);
      setLastCorrection(r.correction);
      setVocabNote(r.vocab);
      if (r.done) {
        setClosing({ say: say2 }); // despedida del Bloque 2 (la corrección final se muestra aparte)
        setLoading(false);
        return;
      }
      if (!inBlock2 && history.length + 1 === BLOCK) {
        // Respiro visual (coste 0 €): los fallos clave del Bloque 1 antes de abrir el Bloque 2
        breakStart.current = Date.now(); // congela el reloj
        setBreakInfo({ faults: topFaults([...history, accepted]), next: { en: r.en, es: r.es } });
        setLoading(false);
        return;
      }
      turnClock.current = Date.now() - startRef.current; // el nuevo turno empieza en este segundo del reloj
      setBase({ en: r.en, es: r.es });
      setSay({ en: r.en, es: r.es, clarify: false });
      setAttempt((a) => a + 1);
      setLoading(false);
    } catch (e) {
      if (gen === reqGen.current) setError(e);
    }
  };

  // Turno dentro del bloque (1-4) y número "virtual" 1-8 que entiende el servidor (el Bloque 2 siempre cuenta 5-8)
  const turnInBlock = inBlock2 ? turns.length - block2Start + 1 : turns.length + 1;
  const turnNumber = inBlock2 ? BLOCK + turnInBlock : turnInBlock;

  const answer = (a, help, meta) => {
    setLastAnswer(a);
    const final = turnNumber >= MAX_TURNS || Date.now() - startRef.current >= MAX_MS;
    request({ pending: { tutor: base.en, a, help, signals: meta }, turnNumber, final }, turns);
  };

  // «Me interrumpieron»: el reloj vuelve al segundo exacto en que empezó este turno (sin botón de pausa)
  const restartTurn = () => {
    startRef.current = Date.now() - turnClock.current;
    setRemaining(Math.max(0, MAX_MS - turnClock.current));
  };

  const continueToBlock2 = () => {
    startRef.current += Date.now() - breakStart.current; // el respiro no gasta tiempo de clase
    breakStart.current = 0;
    turnClock.current = Date.now() - startRef.current;
    setRemaining(Math.max(0, MAX_MS - turnClock.current));
    const next = breakInfo.next;
    setBlock2Start(turns.length);
    setBreakInfo(null);
    setBase(next);
    setSay({ ...next, clarify: false });
    setAttempt((a) => a + 1);
  };

  const shownBlock = closing ? 2 : breakInfo ? 1 : inBlock2 ? 2 : 1;
  const shownTurn = closing || breakInfo ? Math.min(BLOCK, closing ? BLOCK : Math.max(1, turns.length)) : Math.min(BLOCK, Math.max(1, turnInBlock));
  const blockLeft = inBlock2 ? remaining : remaining - (MAX_MS - BLOCK1_MS); // tiempo que queda para cerrar el bloque actual
  const lowTime = blockLeft <= 60000;

  return (
    <section className="card space-y-5 animate-fade-up" aria-labelledby="conv-title">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="conv-title" className="text-xl font-bold">
              Fase 2 · Conversación real
            </h3>
            <p className="text-sm text-soft">Tema: {plan.topic}. Habla con naturalidad: te corregiré sobre la marcha.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip" data-testid="turn-chip">
              Bloque {shownBlock}/2 · Turno {shownTurn} de {BLOCK}
            </span>
            <span className={`chip ${lowTime && !breakInfo && !closing ? '!bg-coral/15 !text-coral' : ''}`} data-testid="timer">
              ⏱ {fmt(remaining)}
            </span>
          </div>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: MAX_TURNS }, (_, k) => (
            <span key={k} className={`h-2 flex-1 rounded-full transition-colors ${k === BLOCK ? 'ml-2' : ''} ${k < turns.length ? 'bg-mint' : k === turns.length ? 'bg-primary' : 'bg-line'}`} />
          ))}
        </div>
      </header>

      {closing ? (
        <Closing say={closing.say} correction={lastCorrection} vocab={vocabNote} onContinue={() => onFinish({ turns, vocab: extraVocab.current })} />
      ) : breakInfo ? (
        <BlockBreak faults={breakInfo.faults} say={say1} onContinue={continueToBlock2} />
      ) : error ? (
        <TutorErrorCard error={error} onRetry={() => retryRef.current?.()} />
      ) : loading || !say ? (
        <div className="space-y-4">
          <TurnIndicator state="thinking" />
          {lastAnswer && <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-white animate-fade-up">{lastAnswer}</p>}
          <ThinkingBubble label="Pensando respuesta…" />
        </div>
      ) : (
        <div key={attempt}>
          <ConversationTurn
            tutorEn={say.en}
            tutorEs={say.clarify ? `${say.es} · La pregunta era: ${base.es}` : say.es}
            top={
              <>
                <CorrectionChip correction={lastCorrection} />
                <VocabNote items={vocabNote} />
              </>
            }
            mid={
              say.clarify ? (
                <p className="rounded-2xl border border-line bg-bg px-4 py-3 text-sm">
                  <span className="font-semibold">La pregunta: </span>
                  {base.en}
                </p>
              ) : lowTime ? (
                <p className="rounded-2xl border border-coral/30 bg-coral/10 px-4 py-2 text-sm font-medium text-coral">
                  Queda menos de un minuto: el Bloque {inBlock2 ? 2 : 1} se cerrará solo al llegar el tiempo.
                </p>
              ) : null
            }
            onAnswer={answer}
            onRestart={restartTurn}
            demoAnswer={DEMO_TURNS[turns.length]?.learner}
            onMicBlocked={onMicBlocked}
            resumeKey={micEpoch}
            onVocab={(items) => {
              extraVocab.current = [...extraVocab.current, ...items];
            }}
          />
        </div>
      )}
    </section>
  );
}
