import { useEffect, useState } from 'react';
import { lesson } from './data/lesson1_1';
import { analyzeAnswers } from './lib/analyzeAnswers';
import { evaluateLesson } from './lib/evaluateLesson';
import { downloadMistakesPdf, downloadStudyGuide } from './lib/pdf';
import { flushPending } from './lib/contacts';
import { KEYS } from './config';

import MissionBar from './components/MissionBar';
import DiagnosisChat from './components/DiagnosisChat';
import EmailGate from './components/EmailGate';
import DiagnosisResult from './components/DiagnosisResult';
import LessonStepper from './components/LessonStepper';
import StudyGuide from './components/StudyGuide';
import GuidedPractice from './components/GuidedPractice';
import FinalEvaluation from './components/FinalEvaluation';
import ProPaywallCard from './components/ProPaywallCard';
import { Arrow, Bolt, Globe, Lock } from './components/Icons';

// Progreso de la barra superior (la Misión 1 vale el 20 %)
const PROGRESS = { intro: 0, diagnosis: 0, email: 0, result: 2, A: 6, B: 12, C: 20 };

function Intro({ onStart }) {
  const promises = [
    { icon: <Globe />, title: 'Primero las bases', text: 'Te enseñamos las estructuras antes de pedirte que hables.' },
    { icon: <Bolt />, title: 'Rápida y sin fallos', text: 'Voz nativa del navegador, y si hay ruido puedes escribir.' },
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
          Responde 4 preguntas por voz y descubre tus 3 puntos ciegos al hablar. Sin registro para empezar.
        </p>
        <button type="button" onClick={onStart} className="btn-primary mx-auto w-full max-w-sm text-base">
          Empezar mi diagnóstico <Arrow width={18} height={18} />
        </button>
        <p className="text-xs text-soft">Usa Chrome, Edge o Safari para hablar. También puedes escribir tus respuestas.</p>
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
  const [phase, setPhase] = useState('intro'); // intro | diagnosis | email | result | lesson
  const [step, setStep] = useState('A'); // A | B | C
  const [analysis, setAnalysis] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [practiceKey, setPracticeKey] = useState(0);
  const [paywall, setPaywall] = useState(false);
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

  const onDiagnosisDone = ({ answers, helps }) => {
    setAnalysis(analyzeAnswers(answers, helps));
    setPhase('email');
  };

  const onPracticeDone = ({ answers }) => {
    setEvaluation(evaluateLesson(lesson, answers));
    setStep('C');
  };

  const retry = () => {
    setEvaluation(null);
    setPracticeKey((k) => k + 1);
    setStep('B');
  };

  const route = phase === 'result' || phase === 'lesson' ? analysis?.route : null;
  const progress = phase === 'lesson' ? PROGRESS[step] : PROGRESS[phase];

  return (
    <div className="min-h-screen">
      <MissionBar
        route={route}
        progress={progress}
        onLockedClick={() => setPaywall(true)}
        dark={dark}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 pb-16 sm:py-10">
        {phase === 'intro' && <Intro onStart={() => setPhase('diagnosis')} />}

        {phase === 'diagnosis' && <DiagnosisChat onComplete={onDiagnosisDone} />}

        {phase === 'email' && <EmailGate analysis={analysis} onDone={() => setPhase('result')} />}

        {phase === 'result' && <DiagnosisResult analysis={analysis} onStart={() => { setStep('A'); setPhase('lesson'); }} />}

        {phase === 'lesson' && (
          <>
            <LessonStepper step={step} lessonId={lesson.id} title={lesson.title} />
            {step === 'A' && (
              <StudyGuide lesson={lesson} onDownload={() => downloadStudyGuide(lesson)} onNext={() => setStep('B')} />
            )}
            {step === 'B' && (
              <GuidedPractice key={practiceKey} lesson={lesson} support={analysis.route.support} onFinish={onPracticeDone} />
            )}
            {step === 'C' && evaluation && (
              <FinalEvaluation
                evaluation={evaluation}
                onDownload={() => downloadMistakesPdf(lesson, evaluation, analysis)}
                onRetry={retry}
                onNext={() => setPaywall(true)}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-soft">
        © {new Date().getFullYear()} SpeakRuta · Habla inglés real, paso a paso
      </footer>

      {paywall && <ProPaywallCard routeLabel={analysis?.route.label} onClose={() => setPaywall(false)} />}
    </div>
  );
}
