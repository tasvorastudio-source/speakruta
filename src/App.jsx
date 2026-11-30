import { useEffect, useRef, useState } from 'react';
import { buildAnalysis } from './lib/metrics';
import { callTutor } from './lib/tutorApi';
import { prepareAudio } from './lib/audio';
import { downloadMistakesPdf, downloadStudyGuide } from './lib/pdf';
import { flushPending } from './lib/contacts';
import { KEYS, UNLOCK_ALL } from './config';
import { supportsRecognition } from './hooks/useVoiceTurn';

import SessionBar from './components/SessionBar';
import DiagnosisChat from './components/DiagnosisChat';
import EmailGate from './components/EmailGate';
import DiagnosisResult from './components/DiagnosisResult';
import LessonStepper from './components/LessonStepper';
import StudyGuide from './components/StudyGuide';
import GuidedPractice from './components/GuidedPractice';
import FinalEvaluation from './components/FinalEvaluation';
import ProPaywallCard from './components/ProPaywallCard';
import PrivacyModal from './components/PrivacyModal';
import MicGate from './components/MicGate';
import TutorErrorCard from './components/TutorErrorCard';
import { ThinkingBubble } from './components/TutorBubble';
import { Arrow, Bolt, Globe, Lock } from './components/Icons';

// Progreso dentro de la sesión actual (la barra se reinicia en cada sesión nueva: la ruta no termina)
const STEP_PROGRESS = { loading: 8, A: 33, B: 66, C: 100 };
const STEP_SUB = { A: 'Paso A de C · Guía rápida', B: 'Paso B de C · Praxis por voz', C: 'Paso C de C · Evaluación' };

const dedupe = (arr, key) => arr.filter((x, i) => arr.findIndex((y) => y[key].toLowerCase() === x[key].toLowerCase()) === i);

function Intro({ onStart, busy }) {
  const promises = [
    { icon: <Globe />, title: 'Tus fallos reales', text: 'Cada guía y cada sesión se construyen con lo que de verdad dices.' },
    { icon: <Bolt />, title: 'Conversación real', text: 'Habla y el tutor te escucha solo, sin pulsar botones entre turnos.' },
    { icon: <Lock />, title: 'Sin trampas', text: '5,99 €/mes, cancela en 1 clic. Cero suscripciones anuales sorpresa.' },
  ];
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
        <button type="button" onClick={onStart} disabled={busy} className="btn-primary mx-auto w-full max-w-sm text-base">
          {busy ? 'Preparando el micro…' : 'Empezar a hablar'} {!busy && <Arrow width={18} height={18} />}
        </button>
        <p className="text-xs text-soft">
          Necesitas un micrófono: hablar es lo que mide tu nivel real. Funciona en Chrome, Edge y Safari.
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
  const [step, setStep] = useState('loading'); // loading | A | B | C
  const [startingAudio, setStartingAudio] = useState(false);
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
  const [evaluation, setEvaluation] = useState(null);
  const [evalError, setEvalError] = useState(null);
  const lastPractice = useRef(null);
  const sessionCtx = useRef({ past: [], profile: null });
  const [practiceKey, setPracticeKey] = useState(0);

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

  // ── Micrófono OBLIGATORIO ────────────────────────────────
  const startTalking = async () => {
    if (!supportsRecognition) {
      setGate('unsupported');
      return;
    }
    setStartingAudio(true);
    const r = await prepareAudio(); // dentro del clic del usuario
    setStartingAudio(false);
    if (r.mic === 'denied' || r.mic === 'none') {
      setGate(r.mic);
      return;
    }
    setPhase('diagnosis');
  };

  const onMicGranted = () => {
    setGate(null);
    setMicEpoch((e) => e + 1);
    setPhase((p) => (p === 'intro' ? 'diagnosis' : p));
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

  // Plan = SOLO fallos reales del usuario (diagnóstico y sesiones anteriores)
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
    setPracticeKey((k) => k + 1);
    const first = prefetched || (n === 1 ? planPromise.current : null);
    try {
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

  const runEvaluation = (practice) => {
    lastPractice.current = practice;
    setEvaluation(null);
    setEvalError(null);
    callTutor('lesson_eval', {
      turns: plan.turns.map(({ tutorEn, hintEn, native }) => ({ tutorEn, hintEn, native })),
      answers: practice.answers,
      helps: practice.helps,
      signals: practice.signals,
    })
      .then(setEvaluation)
      .catch(setEvalError);
  };

  const onPracticeDone = (practice) => {
    setStep('C');
    runEvaluation(practice);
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

  const retryPractice = () => {
    nextPlanRef.current = null;
    setNextPlan(null);
    setEvaluation(null);
    setPracticeKey((k) => k + 1);
    setStep('B');
  };

  const nextSession = () => {
    if (!UNLOCK_ALL) {
      setPaywall(true);
      return;
    }
    const np = nextPlanRef.current;
    if (!np) return;
    setSessions(np.past);
    setSessionNumber(np.n);
    openSession(np.n, np.past, np.profile, np.promise);
  };

  const inSession = phase === 'session';
  const barLabel = phase === 'result' || inSession ? '' : 'Diagnóstico';
  const progress = inSession ? STEP_PROGRESS[step] : 0;

  return (
    <div className="min-h-screen">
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
        {phase === 'intro' && <Intro onStart={startTalking} busy={startingAudio} />}

        {phase === 'diagnosis' && (
          <DiagnosisChat onComplete={onDiagnosisDone} onMicBlocked={() => setGate('denied')} micEpoch={micEpoch} />
        )}

        {phase === 'email' && (
          <EmailGate
            getAnalysis={() => analysisPromise.current}
            onDone={() => setPhase('result')}
            onPrivacy={() => setPrivacy(true)}
          />
        )}

        {phase === 'result' &&
          (analysis ? (
            <DiagnosisResult analysis={analysis} onStart={() => openSession(1, [], baseProfile(analysis))} />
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
                <TutorErrorCard
                  error={planError}
                  onRetry={() => openSession(sessionNumber, sessionCtx.current.past, sessionCtx.current.profile)}
                />
              ) : (
                <div className="card space-y-3 animate-fade-up">
                  <ThinkingBubble label={`Preparando tu Sesión #${sessionNumber} personalizada…`} />
                  <p className="text-sm text-soft">La IA está diseñando ejercicios con tus fallos reales.</p>
                </div>
              ))}

            {plan && step !== 'loading' && (
              <>
                <LessonStepper step={step} sessionNumber={sessionNumber} title={plan.title} free={sessionNumber === 1} />
                {step === 'A' && (
                  <StudyGuide
                    plan={plan}
                    onDownload={() => downloadStudyGuide(plan, sessionNumber)}
                    onNext={() => setStep('B')}
                  />
                )}
                {step === 'B' && (
                  <GuidedPractice
                    key={practiceKey}
                    plan={plan}
                    support={Boolean(analysis?.route.support)}
                    onMicBlocked={() => setGate('denied')}
                    micEpoch={micEpoch}
                    onFinish={onPracticeDone}
                  />
                )}
                {step === 'C' &&
                  (evaluation ? (
                    <FinalEvaluation
                      evaluation={evaluation}
                      sessionNumber={sessionNumber}
                      locked={!UNLOCK_ALL}
                      nextPlan={nextPlan}
                      onDownload={() => downloadMistakesPdf(plan, evaluation, analysis, sessionNumber)}
                      onRetry={retryPractice}
                      onNext={nextSession}
                    />
                  ) : evalError ? (
                    <TutorErrorCard error={evalError} onRetry={() => runEvaluation(lastPractice.current)} />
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
