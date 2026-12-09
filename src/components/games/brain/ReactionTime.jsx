import { useEffect, useRef, useState } from 'react';
import { StatBar } from '../shared/ui';
import { useBest } from '../shared/hooks';
import { SCORE } from './common';
import { IntroPanel, ResultPanel } from './ui';

const TRIALS = 5;

const PANEL = {
  waiting: { bg: '#b91c1c', title: 'Wait for green…', sub: 'Don’t click yet' },
  go: { bg: '#16a34a', title: 'CLICK!', sub: '' },
  early: { bg: '#c2410c', title: 'Too soon!', sub: 'Click to try this one again' },
  shown: { bg: '#1e3a8a', title: '', sub: 'Click to keep going' },
};

const ReactionTime = ({ onComplete }) => {
  const [phase, setPhase] = useState('idle');
  const [trials, setTrials] = useState([]);
  const [best, submitBest] = useBest('minigames.reaction.best', { lowerIsBetter: true });
  const goAt = useRef(0);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const arm = () => {
    setPhase('waiting');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase('go');
    }, 1500 + Math.random() * 2500);
  };

  const start = () => {
    setTrials([]);
    arm();
  };

  const hit = () => {
    if (phase === 'waiting') {
      clearTimeout(timer.current);
      setPhase('early');
    } else if (phase === 'go') {
      const rt = Math.round(performance.now() - goAt.current);
      const next = [...trials, rt];
      setTrials(next);
      if (next.length >= TRIALS) {
        const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
        submitBest(avg);
        setPhase('done');
      } else setPhase('shown');
    } else if (phase === 'early' || phase === 'shown') {
      arm();
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      if (['waiting', 'go', 'early', 'shown'].includes(phase)) {
        e.preventDefault();
        if (!e.repeat) hit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const avg = trials.length ? Math.round(trials.reduce((a, b) => a + b, 0) / trials.length) : null;

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="⚡"
        title="Reaction time"
        lines={[
          `${TRIALS} trials. The panel turns from red to green after a random wait.`,
          'Click (or press Space) the instant it turns green.',
          'Clicking early doesn’t count; you just redo that trial.',
          'Most adults average 250–300 ms. Under 200 ms is elite.',
        ]}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const score = SCORE.reaction(avg);
    return (
      <ResultPanel
        headline="Average reaction time"
        value={`${avg} ms`}
        sub={`Fastest ${Math.min(...trials)} ms · slowest ${Math.max(...trials)} ms`}
        score={score}
        details={[
          ...trials.map((t, i) => [`Trial ${i + 1}`, `${t} ms`]),
          ['Best average', best != null ? `${best} ms` : '—'],
        ]}
        onRetry={start}
        onNext={onComplete ? () => onComplete({ score, display: `${avg} ms` }) : undefined}
      />
    );
  }

  const p = PANEL[phase];
  return (
    <div>
      <StatBar stats={[['Trial', `${Math.min(trials.length + 1, TRIALS)} / ${TRIALS}`], ['Average', avg ? `${avg} ms` : '—'], ['Best', best != null ? `${best} ms` : '—']]} />
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          hit();
        }}
        className="w-full h-72 md:h-80 rounded-xl flex flex-col items-center justify-center select-none touch-none transition-colors duration-75"
        style={{ background: p.bg, color: '#fff' }}
        aria-live="assertive"
      >
        <span className="text-4xl md:text-5xl font-bold mb-2">{phase === 'shown' ? `${trials[trials.length - 1]} ms` : p.title}</span>
        <span className="text-lg" style={{ color: 'rgba(255,255,255,0.8)' }}>
          {p.sub}
        </span>
      </button>
    </div>
  );
};

export default ReactionTime;
