import { useState } from 'react';
import { Pill, StatBar } from '../shared/ui';
import { SCORE, fmtSecs, useBestMap, useNow } from './common';
import { IntroPanel, ResultPanel } from './ui';

const SIZES = [4, 5, 6];

function board(n) {
  const nums = Array.from({ length: n * n }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

const SchulteTable = ({ onComplete }) => {
  const [size, setSize] = useState(5);
  const [phase, setPhase] = useState('idle');
  const [nums, setNums] = useState([]);
  const [next, setNext] = useState(1);
  const [startAt, setStartAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState(null);
  const [bests, submitBest] = useBestMap('minigames.schulte.best');
  const now = useNow(phase === 'playing');
  const n = onComplete ? 5 : size;

  const start = () => {
    setNums(board(n));
    setNext(1);
    setErrors(0);
    setWrong(null);
    setStartAt(performance.now());
    setPhase('playing');
  };

  const click = (v, at) => {
    if (phase !== 'playing') return;
    if (v !== next) {
      setErrors((e) => e + 1);
      setWrong(v);
      return;
    }
    setWrong(null);
    if (v === n * n) {
      const t = at - startAt;
      setElapsed(t);
      submitBest(String(n), Math.round(t));
      setPhase('done');
    } else setNext(v + 1);
  };

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🔍"
        title="Schulte table"
        lines={[
          `Click the numbers from 1 to ${n * n} in order, as fast as you can.`,
          'Try to keep your eyes on the centre and find numbers with your peripheral vision.',
          'Used in speed-reading and attention training. Wrong clicks are counted.',
        ]}
        onStart={start}
      >
        {!onComplete && (
          <div className="flex justify-center gap-2 mb-6">
            {SIZES.map((s) => (
              <Pill key={s} active={size === s} onClick={() => setSize(s)}>
                {s}×{s}
              </Pill>
            ))}
          </div>
        )}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const score = n === 5 ? SCORE.schulte(elapsed) : null;
    const best = bests[String(n)];
    return (
      <ResultPanel
        headline={`${n}×${n} table`}
        value={fmtSecs(elapsed)}
        sub={`${errors} wrong click${errors === 1 ? '' : 's'} · ${(elapsed / (n * n) / 1000).toFixed(2)} s per number`}
        score={score}
        details={[['Best', best != null ? fmtSecs(best) : '—']]}
        onRetry={start}
        onNext={onComplete ? () => onComplete({ score, display: fmtSecs(elapsed) }) : undefined}
      />
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <StatBar stats={[['Find', next], ['Time', fmtSecs(Math.max(0, now - startAt))], ['Errors', errors]]} />
      <div className="relative grid gap-1.5 aspect-square" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {nums.map((v) => (
          <button
            key={v}
            type="button"
            onClick={(e) => click(v, e.timeStamp)}
            className={`rounded-lg bg-dark-bg border font-bold tabular-nums transition-colors ${wrong === v ? '' : 'border-dark-border'}`}
            style={{
              fontSize: n >= 6 ? '1.1rem' : '1.4rem',
              ...(wrong === v ? { borderColor: '#ef4444' } : {}),
              opacity: v < next ? 0.35 : 1,
            }}
          >
            {v}
          </button>
        ))}
        <span className="pointer-events-none absolute left-1/2 top-1/2 w-2 h-2 -ml-1 -mt-1 rounded-full bg-primary" aria-hidden="true" />
      </div>
    </div>
  );
};

export default SchulteTable;
