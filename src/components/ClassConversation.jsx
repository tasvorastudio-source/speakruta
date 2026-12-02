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
export const MAX_MS = 10 * 60 * 1000; // ~10 minutos (8 turnos en 2 bloques de 4)
const BLOCK = 4;

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function Closing({ line, correction, vocab, onContinue }) {
  const { speak } = useSpeechSynthesis();
  useEffect(() => {
    speak(line.en, 'en-US');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-4 animate-fade-up">
      <CorrectionChip correction={correction} />
      <VocabNote items={vocab} />
      <TutorBubble en={line.en} />
      <button type="button" onClick={onContinue} className="btn-primary w-full text-base" data-testid="to-blitz">
        Continuar <Arrow width={18} height={18} />
      </button>
    </div>
  );
}

// Fase 2 · Conversación real: 8 turnos / ~10 minutos en 2 bloques de 4 (respiro con los fallos clave entre ambos). El tutor reacciona distinto cada vez, sigue el hilo
// y corrige al vuelo. TODOS los fallos de cada respuesta se guardan para la evaluación y el PDF.
export default function ClassConversation({ plan, profile, onFinish, onMicBlocked, micEpoch, demoStart }) {
  const [turns, setTurns] = useState(() => (demoStart ? DEMO_TURNS.slice(0, BLOCK) : [])); // turnos aceptados [{tutor, learner, faults, correction, vocab, signals}]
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
  const turnClock = useRef(demoStart ? 4 * 60 * 1000 : 0); // ms de clase transcurridos cuando empezó el turno actual
  const [remaining, setRemaining] = useState(demoStart ? MAX_MS - 4 * 60 * 1000 : MAX_MS);
  const startRef = useRef(Date.now() - (demoStart ? 4 * 60 * 1000 : 0));
  const retryRef = useRef(null);
  const extraVocab = useRef([]); // palabras que preguntó en sus dudas escritas

  useEffect(() => {
    const id = setInterval(() => {
      if (breakStart.current) return; // reloj congelado durante el respiro visual
      setRemaining(Math.max(0, MAX_MS - (Date.now() - startRef.current)));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const phrases = [plan.warmup.formula.frame, ...plan.warmup.connectors.map((c) => c.en)].slice(0, 4);

  const request = async (params, history) => {
    retryRef.current = () => request(params, history);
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
        setClosing({ en: r.en, es: r.es });
        setLoading(false);
        return;
      }
      if (history.length + 1 === BLOCK) {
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
      setError(e);
    }
  };

  const answer = (a, help, meta) => {
    setLastAnswer(a);
    const turnNumber = turns.length + 1;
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
    setBreakInfo(null);
    setBase(next);
    setSay({ ...next, clarify: false });
    setAttempt((a) => a + 1);
  };

  const n = Math.min(turns.length + 1, MAX_TURNS);
  const block = n <= BLOCK ? 1 : 2;
  const lowTime = remaining <= 60000;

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
              Bloque {closing ? 2 : breakInfo ? 1 : block}/2 · Turno {closing ? MAX_TURNS : breakInfo ? BLOCK : n} de {MAX_TURNS}
            </span>
            <span className={`chip ${lowTime ? '!bg-coral/15 !text-coral' : ''}`} data-testid="timer">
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
        <Closing line={closing} correction={lastCorrection} vocab={vocabNote} onContinue={() => onFinish({ turns, vocab: extraVocab.current })} />
      ) : breakInfo ? (
        <BlockBreak faults={breakInfo.faults} onContinue={continueToBlock2} />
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
                  Queda menos de un minuto: la clase se cerrará tras tu próxima respuesta.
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
