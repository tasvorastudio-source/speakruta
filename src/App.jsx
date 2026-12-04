import { useEffect, useRef, useState } from 'react';
import { buildAnalysis } from './lib/metrics';
import { callTutor, startSession, friendlyError } from './lib/tutorApi';
import { initAudio, prefetchSpeech, supportsRecording, resetTtsBudget } from './lib/audioEngine';
import { getGoal, hasAudioConsent, resetDoubts, saveAudioConsent, setGoal } from './lib/session';
import { downloadMistakesPdf, downloadStudyGuide } from './lib/pdf';
import { flushPending } from './lib/contacts';
import { KEYS, PRO_PRICE, PRO_SESSIONS, UNLOCK_ALL } from './config';
import { notifyProInterest } from './lib/contacts';

import SessionBar from './components/SessionBar';
import GoalPicker from './components/GoalPicker';
import GoalChip from './components/GoalChip';
import AdminPreview from './components/AdminPreview';
import { DEMO, DEMO_DIAG_ANSWERS, DEMO_DIAG_QUESTIONS, DEMO_DIAG_RESULT, DEMO_EVAL, DEMO_TURNS, demoPlan } from './lib/demo';
import DiagnosisChat from './components/DiagnosisChat';
import EmailGate from './components/EmailGate';
import DiagnosisResult from './components/DiagnosisResult';
import LessonStepper from './components/LessonStepper';
import StudyGuide from './components/StudyGuide';
import ClassConversation from './components/ClassConversation';
import BlitzRound, { buildBlitzItems } from './components/BlitzRound';
import FinalEvaluation from './components/FinalEvaluation';
import ProPaywallCard from './components/ProPaywallCard';
import PrivacyModal from './components/PrivacyModal';
import MicGate from './components/MicGate';
import TutorErrorCard from './components/TutorErrorCard';
import QuotaNotice from './components/QuotaNotice';
import { ThinkingBubble } from './components/TutorBubble';
import { Arrow, Bolt, Globe, Lock } from './components/Icons';

// Progreso dentro de la sesión actual (la barra se reinicia en cada sesión nueva: la ruta no termina)
const STEP_PROGRESS = { loading: 6, A: 22, B: 55, C: 82, D: 100 };
const STEP_SUB = {
  A: 'Fase 1 de 3 · Calentamiento',
  B: 'Fase 2 de 3 · Conversación real',
  C: 'Fase 3 de 3 · Ronda Relámpago',
  D: 'Evaluación final',
};

const dedupe = (arr, key) => arr.filter((x, i) => arr.findIndex((y) => y[key].toLowerCase() === x[key].toLowerCase()) === i);

function Intro({ onStart, busy, slow, error, errorCode, onPro, onPrivacy }) {
  const [goal, setGoalState] = useState(getGoal().id);
  const [custom, setCustom] = useState(getGoal().custom);
  const [consent, setConsent] = useState(hasAudioConsent());
  const promises = [
    { icon: <Globe />, title: 'Tus fallos reales', text: 'Cada guía y cada sesión se construyen con lo que de verdad dices.' },
    { icon: <Bolt />, title: 'Conversación real', text: 'Habla y el tutor te escucha solo, sin pulsar botones entre turnos.' },
    { icon: <Lock />, title: 'Sin trampas', text: `${PRO_PRICE} con bono flexible de ${PRO_SESSIONS} sesiones al mes. Cancela en 1 clic, cero suscripciones anuales sorpresa.` },
  ];
  const ready = Boolean(goal) && consent;

  const start = () => {
    setGoal({ id: goal, custom });
    saveAudioConsent();
    onStart();
  };

  return (
    <section className="space-y-6 animate-fade-up">
      <div className="card space-y-5 text-center">
        <p className="chip mx-auto">Diagnóstico gratis · 60 segundos</p>
        <h1 className="text-4xl font-extrabold leading-[1.1] sm:text-5xl">
          Habla inglés real,
          <br />
          <span className="text-gradient">paso a paso.</span>
        </h1>
        <p className="mx-auto max-w-md text-lg text-soft">
          Mantén una charla de 4 preguntas con tu tutor IA y descubre tus 3 puntos ciegos al hablar. Sin registro para empezar.
        </p>
        <p className="mx-auto max-w-md text-sm font-medium" data-testid="value-prop">
          Como tener el mejor profesor particular disponible 24/7, sin vergüenza ni juicios para contarle lo que quieras, por menos de lo que cuesta media clase presencial ({PRO_PRICE}).
        </p>

        <GoalPicker value={goal} custom={custom} onChange={setGoalState} onCustomChange={setCustom} />

        <label className="mx-auto flex max-w-md cursor-pointer items-start gap-3 rounded-2xl border border-line bg-bg p-3 text-left text-xs text-soft">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#5B3DF5]"
            data-testid="consent"
          />
          <span>
            Acepto que SpeakRuta grabe mi voz mientras hablo con el tutor y la envíe a sus proveedores (Groq y OpenAI) para transcribirla y responderme. No se guardan
            los audios. Más información en la{' '}
            <button type="button" onClick={onPrivacy} className="font-semibold text-primary underline underline-offset-2">
              Política de Privacidad
            </button>
            .
          </span>
        </label>

        {busy && (
          <div role="status" aria-live="polite" className="mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-left" data-testid="preparing">
            <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true" />
            <span className="text-sm">
              <strong>Preparando micrófono y tu tutor...</strong>
              {slow && <span className="block text-soft">{slow}</span>}
            </span>
          </div>
        )}

        {error && !busy && (
          <div role="alert" className="mx-auto max-w-md space-y-2 rounded-2xl bg-berry/10 px-4 py-3 text-sm" data-testid="start-error">
            {errorCode !== 'upstream_quota' && <p className="font-medium text-berry">{error}</p>}
            {errorCode === 'upstream_quota' ? (
              <QuotaNotice />
            ) : String(errorCode || '').startsWith('limit_') ? (
              <button type="button" onClick={onPro} className="btn-primary !min-h-[40px] !px-4 !py-2 text-sm" data-testid="unlock-pro">
                Desbloquear Plan Pro · {PRO_PRICE}
              </button>
            ) : (
              <button type="button" onClick={onStart} className="btn-ghost !min-h-[40px] !px-4 !py-2 text-sm" data-testid="retry-start">
                Reintentar
              </button>
            )}
          </div>
        )}

        <button type="button" onClick={start} disabled={busy || !ready} className="btn-primary mx-auto w-full max-w-sm text-base" data-testid="start">
          {busy ? 'Preparando micrófono y tu tutor...' : 'Empezar a hablar'} {!busy && <Arrow width={18} height={18} />}
        </button>
        <p className="text-xs text-soft">
          {ready ? 'Necesitas un micrófono: hablar es lo que mide tu nivel real.' : 'Elige tu objetivo y acepta el aviso de audio para empezar.'}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {promises.map((p) => (
          <li key={p.title} className="rounded-2xl border border-line bg-surface p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">{p.icon}</span>
            <h2 className="mt-3 text-base font-bold">{p.title}</h2>
            <p className="mt-1 text-sm text-soft">{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [phase, setPhase] = useState('intro'); // intro | diagnosis | email | result | session
  const [step, setStep] = useState('loading'); // loading | A | B | C | D
  const [startingAudio, setStartingAudio] = useState(false);
  const [startError, setStartError] = useState('');
  const [startSlow, setStartSlow] = useState('');
  const [startCode, setStartCode] = useState('');
  const [firstQuestion, setFirstQuestion] = useState(null);
  const bootRef = useRef(null); // sesión de diagnóstico + primera pregunta, lanzadas en paralelo al micro
  const [gate, setGate] = useState(null); // null | 'denied' | 'none' | 'unsupported' → pantalla bloqueante de micro
  const [micEpoch, setMicEpoch] = useState(0);

  const [analysis, setAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);
  const analysisPromise = useRef(null);
  const planPromise = useRef(null);
  const diagnosisHistory = useRef([]);

  const [sessions, setSessions] = useState([]); // resumen de sesiones ya completadas
  const [sessionNumber, setSessionNumber] = useState(1);
  const [plan, setPlan] = useState(null);
  const [planError, setPlanError] = useState(null);
  const [turns, setTurns] = useState([]); // turnos aceptados de la conversación
  const [blitzItems, setBlitzItems] = useState([]);
  const [classVocab, setClassVocab] = useState([]); // palabras de las dudas escritas de la clase
  const [evaluation, setEvaluation] = useState(null);
  const [evalError, setEvalError] = useState(null);
  const lastEval = useRef(null);
  const sessionCtx = useRef({ past: [], profile: null });
  const classStarted = useRef(null); // nº de sesión cuyo token de clase ya se abrió (no contar dos veces)
  const [convKey, setConvKey] = useState(0);
  const [demoStart, setDemoStart] = useState(''); // modo admin: dónde empieza la conversación
  const [demoAt, setDemoAt] = useState('');
  const [diagKey, setDiagKey] = useState(0);

  // Sesión siguiente, generada con los fallos que acaba de tener el usuario
  const nextPlanRef = useRef(null);
  const [nextPlan, setNextPlan] = useState(null); // {state:'loading'|'ready'|'error', plan?}

  const [paywall, setPaywall] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    flushPending(); // reintenta enviar contactos que quedaron pendientes
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase, step]);

  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(KEYS.theme, next ? 'dark' : 'light');
    } catch {
      /* nada */
    }
    setDark(next);
  };

  // ── Arranque: micrófono OBLIGATORIO + sesión + primera pregunta, TODO EN PARALELO ────────
  // La sesión (topes) y la primera pregunta se piden a la vez que el micro, sin esperarse unas a otras.
  const bootDiagnosis = () => {
    const boot = bootRef.current || (bootRef.current = { sess: null, q: null });
    if (!boot.sess) {
      boot.sess = startSession('diag');
      // La prueba gratuita queda consumida desde el inicio (no al terminar)
      boot.sess.then(() => {
        if (DEMO) return;
        try {
          localStorage.setItem(KEYS.freeUsed, new Date().toISOString());
        } catch {
          /* nada */
        }
      }).catch(() => {});
      boot.sess.catch(() => {
        if (bootRef.current === boot) bootRef.current = null; // la sesión falló: se vuelve a pedir en el reintento
      });
    }
    if (!boot.q) {
      const q = boot.sess
        .then(() => callTutor('diagnosis_turn', { history: [], pending: null }))
        .then((r) => {
          prefetchSpeech(r.en); // la voz de la 1ª pregunta se descarga mientras tanto
          return r;
        });
      boot.q = q;
      q.catch(() => {
        if (boot.q === q) boot.q = null; // solo la pregunta falló: se reintenta sin gastar otro diagnóstico
      });
    }
    return boot;
  };

  const openPaywall = () => {
    notifyProInterest(); // aviso silencioso: interés en el Plan Pro
    setPaywall(true);
  };

  const startTalking = async () => {
    setStartError('');
    setStartCode('');
    setStartSlow('');
    // Respaldo local del candado: la prueba gratuita ya se consumió en este navegador (el servidor lo comprueba además por IP y dispositivo)
    try {
      if (!DEMO && !UNLOCK_ALL && !bootRef.current && localStorage.getItem(KEYS.freeUsed)) {
        setStartCode('limit_diagnosis');
        setStartError(friendlyError('limit_diagnosis'));
        return;
      }
    } catch {
      /* sin almacenamiento: manda el servidor */
    }
    if (!DEMO && !supportsRecording) {
      setGate('unsupported');
      return;
    }
    setStartingAudio(true); // feedback visual inmediato (síncrono, antes de cualquier espera)
    resetDoubts();
    const audioP = DEMO ? Promise.resolve('ok') : initAudio({
      onSlow: (why) =>
        setStartSlow(why === 'permission' ? 'Esperando tu permiso: pulsa «Permitir» en el aviso del navegador.' : 'El micrófono tarda en responder…'),
    }); // dentro del toque del usuario
    const boot = bootDiagnosis();
    const [a, q] = await Promise.allSettled([audioP, boot.q]);
    setStartingAudio(false);
    setStartSlow('');
    const audio = a.status === 'fulfilled' ? a.value : 'none';
    if (audio === 'timeout') {
      setStartError('El micrófono no responde. Cierra otras apps que lo usen (o desconecta y reconecta los auriculares) y pulsa Reintentar.');
      return;
    }
    if (audio !== 'ok') {
      setGate(audio);
      return;
    }
    if (q.status === 'rejected') {
      setStartCode(q.reason?.code || '');
      setStartError(friendlyError(q.reason?.code));
      return;
    }
    setFirstQuestion(q.value);
    setPhase('diagnosis');
  };

  const onMicGranted = async () => {
    setGate(null);
    setMicEpoch((e) => e + 1);
    if (phase !== 'intro') return;
    try {
      const q = await bootDiagnosis().q; // la sesión y la pregunta ya estaban en marcha
      setFirstQuestion(q);
      setPhase('diagnosis');
    } catch (e) {
      setStartCode(e?.code || '');
      setStartError(friendlyError(e?.code));
    }
  };

  // ── Diagnóstico ──────────────────────────────────────────
  const runAnalysis = (history) => {
    setAnalysis(null);
    setAnalysisError(null);
    planPromise.current = null;
    const p = callTutor('diagnosis_result', { history }).then((r) => buildAnalysis(r, history));
    analysisPromise.current = p;
    p.then(setAnalysis).catch(setAnalysisError);
  };

  const onDiagnosisDone = (history) => {
    diagnosisHistory.current = history;
    runAnalysis(history);
    setPhase('email');
  };

  // Plan = SOLO fallos reales del usuario (diagnóstico y sesiones anteriores) + su objetivo
  const baseProfile = (a) => ({ faults: a.faults, vocab: a.vocab });
  const nextProfile = (a, ev) => ({
    faults: dedupe([...(ev.faults || []), ...a.faults].map((f) => ({ ...f, k: f.said || f.correct })), 'k')
      .map(({ k, ...f }) => f)
      .slice(0, 10),
    vocab: dedupe([...(ev.vocab || []), ...a.vocab], 'es').slice(0, 8),
  });
  const loadPlan = (n, a, past, profile) =>
    callTutor('lesson_plan', {
      sessionNumber: n,
      level: a.route.key,
      blinds: a.blinds.map((b) => b.title),
      faults: profile.faults,
      vocab: profile.vocab,
      previous: past.slice(-3),
    });

  // En cuanto el diagnóstico está listo, se prepara la Sesión #1 en segundo plano.
  useEffect(() => {
    if (analysis && !planPromise.current) {
      planPromise.current = loadPlan(1, analysis, [], baseProfile(analysis));
      planPromise.current.catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis]);

  // ── Sesiones (evolución infinita) ────────────────────────
  const openSession = async (n, past, profile, prefetched) => {
    sessionCtx.current = { past, profile };
    nextPlanRef.current = null;
    setNextPlan(null);
    setPhase('session');
    setStep('loading');
    setPlan(null);
    setPlanError(null);
    setEvaluation(null);
    setEvalError(null);
    setTurns([]);
    setBlitzItems([]);
    setClassVocab([]);
    setConvKey((k) => k + 1);
    resetTtsBudget();
    resetDoubts();
    try {
      if (classStarted.current !== n) {
        await startSession('class'); // topes: 2 sesiones/día y 60/mes
        classStarted.current = n;
      }
      const first = prefetched || (n === 1 ? planPromise.current : null);
      let result;
      try {
        result = await (first || loadPlan(n, analysis, past, profile));
      } catch (e) {
        if (!first) throw e;
        if (n === 1) planPromise.current = null;
        result = await loadPlan(n, analysis, past, profile);
      }
      setPlan(result);
      setStep('A');
    } catch (e) {
      setPlanError(e);
    }
  };

  // Fase 2 → Fase 3: la ronda usa los fallos reales de la conversación; si no hubo fallos, se salta
  const onConversationDone = ({ turns: done, vocab }) => {
    setTurns(done);
    setClassVocab(vocab || []);
    const items = buildBlitzItems(done);
    setBlitzItems(items);
    if (items.length) setStep('C');
    else runEvaluation(done, [], vocab || []);
  };

  const runEvaluation = (done, blitz, extraVocab = classVocab) => {
    lastEval.current = { done, blitz, extraVocab };
    setStep('D');
    setEvaluation(null);
    setEvalError(null);
    callTutor('lesson_eval', {
      level: analysis?.route.key,
      // TODOS los fallos de cada turno (no solo el que se dijo en voz alta)
      turns: done.map((t) => ({ tutor: t.tutor, said: t.learner, faults: t.faults, signals: t.signals })),
      blitz,
      vocab: dedupe(
        [...done.flatMap((t) => t.vocab || []), ...extraVocab],
        'es',
      ),
    })
      .then((ev) => setEvaluation({ ...ev, blitz }))
      .catch(setEvalError);
  };

  // Con la evaluación lista, se genera YA la sesión siguiente con los fallos que acaba de tener.
  useEffect(() => {
    if (!evaluation || !plan || !analysis) return;
    const n = sessionNumber + 1;
    const summary = {
      n: sessionNumber,
      title: plan.title,
      score: evaluation.score,
      total: evaluation.total,
      weak_points: evaluation.weak_points,
      next_focus: evaluation.next_focus,
      dynamic: plan.dynamic,
      // lo que falló o no supo decir: la sesión siguiente lo comprueba de forma natural
      faults: (evaluation.faults || []).slice(0, 6).map((f) => ({ said: f.said, native: f.native || f.correct, type: f.type })),
      vocab: (evaluation.vocab || []).slice(0, 5),
    };
    const past = [...sessions, summary];
    const profile = nextProfile(analysis, evaluation);
    const promise = loadPlan(n, analysis, past, profile);
    nextPlanRef.current = { n, past, profile, promise };
    setNextPlan({ state: 'loading' });
    promise
      .then((p) => nextPlanRef.current?.promise === promise && setNextPlan({ state: 'ready', plan: p }))
      .catch(() => nextPlanRef.current?.promise === promise && setNextPlan({ state: 'error' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation]);

  const retryClass = () => {
    nextPlanRef.current = null;
    setNextPlan(null);
    setEvaluation(null);
    setTurns([]);
    setBlitzItems([]);
    setConvKey((k) => k + 1);
    resetTtsBudget();
    setStep('B');
  };

  const nextSession = () => {
    if (!UNLOCK_ALL) {
      openPaywall();
      return;
    }
    const np = nextPlanRef.current;
    if (!np) return;
    setSessions(np.past);
    setSessionNumber(np.n);
    openSession(np.n, np.past, np.profile, np.promise);
  };

  // Cambio de objetivo dentro de la sesión: se descartan los planes preparados con el objetivo anterior
  // y se vuelve a generar esta misma sesión con el nuevo.
  const changeGoal = () => {
    planPromise.current = null;
    openSession(sessionNumber, sessionCtx.current.past, sessionCtx.current.profile);
  };

  // ── Modo admin ?demo=1: salta a cualquier fase con datos de prueba (0 € de API) ──
  const demoJump = (target) => {
    setDemoAt(target);
    setGate(null);
    setPaywall(false);
    if (target === 'diag') {
      diagnosisHistory.current = [];
      setFirstQuestion(DEMO_DIAG_QUESTIONS[0]);
      setDiagKey((k) => k + 1);
      setPhase('diagnosis');
      return;
    }
    const a = buildAnalysis(
      DEMO_DIAG_RESULT,
      DEMO_DIAG_ANSWERS.map((x, i) => ({ q: DEMO_DIAG_QUESTIONS[i].en, a: x, help: false, vocab: [] })),
    );
    setAnalysis(a);
    planPromise.current = null;
    const second = target === 'session2';
    const n = second ? 2 : 1;
    const p = demoPlan(n);
    sessionCtx.current = { past: second ? [{ n: 1, title: demoPlan(1).title, score: 1, total: 8, weak_points: DEMO_EVAL.weak_points, next_focus: DEMO_EVAL.next_focus }] : [], profile: second ? { faults: DEMO_EVAL.faults.slice(0, 10), vocab: DEMO_EVAL.vocab } : baseProfile(a) };
    nextPlanRef.current = null;
    setNextPlan(null);
    setSessionNumber(n);
    setPlan(p);
    setPlanError(null);
    setTurns(target === 'blitz' || target === 'pdf' ? DEMO_TURNS : []);
    setBlitzItems(target === 'blitz' ? buildBlitzItems(DEMO_TURNS) : []);
    setClassVocab([]);
    setEvaluation(target === 'pdf' ? DEMO_EVAL : null);
    setEvalError(null);
    setDemoStart(target === 'break' ? 'break' : target === 'block2' ? 'block2' : '');
    setConvKey((k) => k + 1);
    setPhase(target === 'pro' ? 'result' : 'session');
    if (target === 'pro') {
      setPaywall(true);
      return;
    }
    setStep({ warmup: 'A', block1: 'B', break: 'B', block2: 'B', blitz: 'C', pdf: 'D', session2: 'A' }[target] || 'A');
  };

  const inSession = phase === 'session';
  const barLabel = phase === 'result' || inSession ? '' : 'Diagnóstico';
  const progress = inSession ? STEP_PROGRESS[step] : 0;
  const profileNow = sessionCtx.current.profile || (analysis ? baseProfile(analysis) : { faults: [], vocab: [] });

  return (
    <div className="min-h-screen">
      {DEMO && <AdminPreview onJump={demoJump} current={demoAt} />}
      <div className={DEMO ? 'pt-8' : ''} />
      <SessionBar
        label={barLabel}
        sessionNumber={phase === 'result' || inSession ? sessionNumber : null}
        focus={inSession ? plan?.focus : ''}
        sub={inSession ? STEP_SUB[step] : ''}
        progress={progress}
        dark={dark}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 pb-16 sm:py-10">
        {phase === 'intro' && <Intro onStart={startTalking} busy={startingAudio} slow={startSlow} error={startError} errorCode={startCode} onPro={openPaywall} onPrivacy={() => setPrivacy(true)} />}

        {phase === 'diagnosis' && <DiagnosisChat key={diagKey} onComplete={onDiagnosisDone} onMicBlocked={() => setGate('denied')} micEpoch={micEpoch} initialQuestion={firstQuestion} />}

        {phase === 'email' && (
          <EmailGate getAnalysis={() => analysisPromise.current} onDone={() => setPhase('result')} onPrivacy={() => setPrivacy(true)} />
        )}

        {phase === 'result' &&
          (analysis ? (
            <>
              <GoalChip onApply={() => (planPromise.current = null)} />
              <DiagnosisResult analysis={analysis} onStart={() => openSession(1, [], baseProfile(analysis))} />
            </>
          ) : analysisError ? (
            <TutorErrorCard error={analysisError} onRetry={() => runAnalysis(diagnosisHistory.current)} />
          ) : (
            <div className="card">
              <ThinkingBubble label="Analizando tus respuestas…" />
            </div>
          ))}

        {inSession && (
          <>
            {step === 'loading' &&
              (planError ? (
                <TutorErrorCard error={planError} onPro={openPaywall} onRetry={() => openSession(sessionNumber, sessionCtx.current.past, sessionCtx.current.profile)} />
              ) : (
                <div className="card space-y-3 animate-fade-up">
                  <ThinkingBubble label={`Preparando tu Sesión #${sessionNumber} personalizada…`} />
                  <p className="text-sm text-soft">La IA está diseñando tu calentamiento con tus fallos reales y tu objetivo.</p>
                </div>
              ))}

            {(plan || step === 'loading') && (
              <GoalChip applyLabel="Guardar y recargar la sesión" onApply={changeGoal} />
            )}

            {plan && step !== 'loading' && (
              <>
                <LessonStepper step={step} sessionNumber={sessionNumber} title={plan.title} free={sessionNumber === 1} />
                {step === 'A' && (
                  <StudyGuide plan={plan} onDownload={() => downloadStudyGuide(plan, sessionNumber, profileNow)} onNext={() => setStep('B')} />
                )}
                {step === 'B' && (
                  <ClassConversation
                    key={convKey}
                    plan={plan}
                    profile={profileNow}
                    onFinish={onConversationDone}
                    onMicBlocked={() => setGate('denied')}
                    micEpoch={micEpoch}
                    demoStart={demoStart}
                  />
                )}
                {step === 'C' && <BlitzRound items={blitzItems} onFinish={(results) => runEvaluation(turns, results, classVocab)} />}
                {step === 'D' &&
                  (evaluation ? (
                    <FinalEvaluation
                      evaluation={evaluation}
                      sessionNumber={sessionNumber}
                      locked={!UNLOCK_ALL}
                      nextPlan={nextPlan}
                      onDownload={() => downloadMistakesPdf(plan, evaluation, analysis, sessionNumber)}
                      onRetry={retryClass}
                      onNext={nextSession}
                    />
                  ) : evalError ? (
                    <TutorErrorCard error={evalError} onRetry={() => runEvaluation(lastEval.current.done, lastEval.current.blitz, lastEval.current.extraVocab)} />
                  ) : (
                    <div className="card">
                      <ThinkingBubble label="Evaluando tu sesión…" />
                    </div>
                  ))}
              </>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-soft">
        © {new Date().getFullYear()} SpeakRuta · Habla inglés real, paso a paso ·{' '}
        <button type="button" onClick={() => setPrivacy(true)} className="underline underline-offset-2 hover:text-primary">
          Política de Privacidad
        </button>
      </footer>

      {paywall && (
        <ProPaywallCard
          routeLabel={analysis?.route.label}
          nextSession={sessionNumber + 1}
          nextTitle={nextPlan?.state === 'ready' ? nextPlan.plan.title : null}
          onPrivacy={() => setPrivacy(true)}
          onClose={() => setPaywall(false)}
        />
      )}
      {privacy && <PrivacyModal onClose={() => setPrivacy(false)} />}
      {gate && <MicGate reason={gate} onGranted={onMicGranted} />}
    </div>
  );
}
