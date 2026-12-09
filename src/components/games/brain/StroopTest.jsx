import { useEffect, useRef, useState } from 'react';
import { StatBar } from '../shared/ui';
import { useBest } from '../shared/hooks';
import { SCORE } from './common';
import { IntroPanel, ResultPanel } from './ui';

const DURATION = 30_000;
const COLORS = [
  { name: 'RED', hex: '#ef4444', key: 'KeyR' },
  { name: 'BLUE', hex: '#3b82f6', key: 'KeyB' },
  { name: 'GREEN', hex: '#22c55e', key: 'KeyG' },
  { name: 'YELLOW', hex: '#eab308', key: 'KeyY' },
];

function makeTrial(prev) {
  let word;
  let ink;
  do {
    word = Math.floor(Math.random() * 4);
    // About a third of trials match (congruent), the rest conflict
    ink = Math.random() < 0.35 ? word : (word + 1 + Math.floor(Math.random() * 3)) % 4;
  } while (prev && prev.word === word && prev.ink === ink);
  return { word, ink, shownAt: performance.now() };
}

const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);

const StroopTest = ({ onComplete }) => {
  const [phase, setPhase] = useState('idle');
  const [trial, setTrial] = useState(null);
  const [log, setLog] = useState([]);
  const [left, setLeft] = useState(DURATION);
  const [flash, setFlash] = useState(null);
  const [best, submitBest] = useBest('minigames.stroop.best');
  const endAt = useRef(0);
  const logRef = useRef([]);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = setInterval(() => {
      const remaining = Math.max(0, endAt.current - performance.now());
      setLeft(remaining);
      if (remaining === 0) {
        setPhase('done');
        submitBest(logRef.current.filter((t) => t.ok).length);
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, submitBest]);

  const start = () => {
    logRef.current = [];
    setLog([]);
    setLeft(DURATION);
    setFlash(null);
    endAt.current = performance.now() + DURATION;
    setTrial(makeTrial(null));
    setPhase('playing');
  };

  const answer = (i) => {
    if (phase !== 'playing' || !trial) return;
    const entry = { ok: i === trial.ink, rt: performance.now() - trial.shownAt, congruent: trial.word === trial.ink };
    logRef.current = [...logRef.current, entry];
    setLog(logRef.current);
    setFlash(entry.ok ? 'ok' : 'bad');
    setTrial(makeTrial(trial));
  };

  useEffect(() => {
    const onKey = (e) => {
      const byLetter = COLORS.findIndex((c) => c.key === e.code);
      const byNum = Number(e.key) - 1;
      const i = byLetter >= 0 ? byLetter : byNum >= 0 && byNum < 4 ? byNum : -1;
      if (i >= 0 && !e.repeat) answer(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🎨"
        title="Stroop test"
        lines={[
          'Name the INK colour of the word, not the word itself. “BLUE” printed in red → answer red.',
          'Answer as many as you can in 30 seconds.',
          'Click the buttons, press R, B, G, Y, or press 1–4.',
          'Your brain reads automatically, so mismatched words are slower. That delay is the Stroop effect.',
        ]}
        onStart={start}
      />
    );
  }

  const correct = log.filter((t) => t.ok).length;

  if (phase === 'done') {
    const accuracy = log.length ? correct / log.length : 0;
    const perMinute = correct * (60_000 / DURATION);
    const score = SCORE.stroop(perMinute, accuracy);
    const con = avg(log.filter((t) => t.ok && t.congruent).map((t) => t.rt));
    const inc = avg(log.filter((t) => t.ok && !t.congruent).map((t) => t.rt));
    return (
      <ResultPanel
        headline="Correct answers in 30 s"
        value={correct}
        sub={`${Math.round(accuracy * 100)}% accuracy · ${perMinute} per minute`}
        score={score}
        details={[
          ['Matching words', con != null ? `${con} ms` : '—'],
          ['Mismatched words', inc != null ? `${inc} ms` : '—'],
          ['Stroop effect', con != null && inc != null ? `${inc - con >= 0 ? '+' : ''}${inc - con} ms` : '—'],
          ['Mistakes', log.length - correct],
          ['Best', best != null ? best : '—'],
        ]}
        onRetry={start}
        onNext={onComplete ? () => onComplete({ score, display: `${correct} correct` }) : undefined}
      />
    );
  }

  const secs = Math.ceil(left / 1000);
  return (
    <div className="max-w-xl mx-auto">
      <StatBar stats={[['Correct', correct], ['Mistakes', log.length - correct], ['Time', `${secs}s`]]} />
      <div className="h-2 rounded-full overflow-hidden mb-8" style={{ background: 'rgba(128,128,128,0.25)' }}>
        <div className="h-full bg-primary transition-all duration-100" style={{ width: `${(left / DURATION) * 100}%` }} />
      </div>
      <div
        className="h-40 flex items-center justify-center rounded-xl mb-6 bg-dark-bg border-2 transition-colors"
        style={{ borderColor: flash === 'ok' ? '#22c55e' : flash === 'bad' ? '#ef4444' : 'transparent' }}
      >
        {trial && (
          <span className="text-6xl md:text-7xl font-black tracking-wide select-none" style={{ color: COLORS[trial.ink].hex }}>
            {COLORS[trial.word].name}
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {COLORS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            onClick={() => answer(i)}
            className="py-4 rounded-xl border border-dark-border bg-dark-bg hover:border-primary font-semibold flex items-center justify-center gap-2"
          >
            <span className="w-4 h-4 rounded-full" style={{ background: c.hex }} aria-hidden="true" />
            {c.name.charAt(0) + c.name.slice(1).toLowerCase()}
            <span className="text-xs text-gray-500">{c.name.charAt(0)}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default StroopTest;
