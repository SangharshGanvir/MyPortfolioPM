import { useEffect, useRef, useState } from 'react';
import { StatBar } from '../shared/ui';
import { useBest } from '../shared/hooks';
import { SCORE } from './common';
import { IntroPanel, ResultPanel } from './ui';

const LIVES = 3;
const MISSES_PER_LEVEL = 3;
const gridFor = (level) => (level <= 2 ? 3 : level <= 5 ? 4 : level <= 9 ? 5 : level <= 13 ? 6 : 7);
const tilesFor = (level) => level + 2;

function pattern(level) {
  const n = gridFor(level);
  const cells = [...Array(n * n).keys()];
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return new Set(cells.slice(0, tilesFor(level)));
}

const VisualMemory = ({ onComplete }) => {
  const [phase, setPhase] = useState('idle');
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(LIVES);
  const [target, setTarget] = useState(new Set());
  const [found, setFound] = useState(new Set());
  const [missed, setMissed] = useState(new Set());
  const [best, submitBest] = useBest('minigames.visual.best');
  const timers = useRef([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const begin = (lvl) => {
    setLevel(lvl);
    setTarget(pattern(lvl));
    setFound(new Set());
    setMissed(new Set());
    setPhase('show');
    later(() => setPhase('input'), 1200);
  };

  const start = () => {
    setLives(LIVES);
    begin(1);
  };

  const click = (i) => {
    if (phase !== 'input' || found.has(i) || missed.has(i)) return;
    if (target.has(i)) {
      const f = new Set(found).add(i);
      setFound(f);
      if (f.size === target.size) {
        setPhase('cleared');
        later(() => begin(level + 1), 700);
      }
    } else {
      const m = new Set(missed).add(i);
      setMissed(m);
      if (m.size >= MISSES_PER_LEVEL) {
        const remaining = lives - 1;
        setLives(remaining);
        setPhase('failed');
        if (remaining <= 0) {
          submitBest(level - 1);
          later(() => setPhase('done'), 1200);
        } else later(() => begin(level), 1400);
      }
    }
  };

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🟦"
        title="Visual memory"
        lines={[
          'Some tiles light up for a moment. Click the same tiles once they go dark.',
          'Each level adds a tile, and the grid grows as you go.',
          `Three wrong tiles costs a life. You have ${LIVES} lives.`,
          'Most people reach level 8 or 9.',
        ]}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const levels = level - 1;
    const score = SCORE.visual(levels);
    return (
      <ResultPanel
        headline="Levels cleared"
        value={levels}
        sub={`You remembered up to ${tilesFor(Math.max(1, levels))} tiles on a ${gridFor(Math.max(1, levels))}×${gridFor(Math.max(1, levels))} grid`}
        score={score}
        details={[['Best', best != null ? best : '—']]}
        onRetry={start}
        onNext={onComplete ? () => onComplete({ score, display: `Level ${levels}` }) : undefined}
      />
    );
  }

  const n = gridFor(level);
  const reveal = phase === 'show' || phase === 'failed';
  return (
    <div className="max-w-md mx-auto">
      <StatBar stats={[['Level', level], ['Lives', '❤️'.repeat(lives) || '—'], ['Misses', `${missed.size} / ${MISSES_PER_LEVEL}`]]} />
      <p className="text-center text-gray-400 mb-4 h-6" aria-live="polite">
        {phase === 'show' ? 'Memorise the pattern…' : phase === 'failed' ? 'Missed it. Here was the pattern.' : phase === 'cleared' ? 'Level cleared!' : `Find ${target.size - found.size} more`}
      </p>
      <div className="grid gap-2 aspect-square" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n * n }, (_, i) => {
          const isTarget = target.has(i);
          const bg = found.has(i) ? '#f8fafc' : missed.has(i) ? '#0f172a' : reveal && isTarget ? '#f8fafc' : '#1d4ed8';
          return (
            <button
              key={i}
              type="button"
              onClick={() => click(i)}
              aria-label={`Tile ${i + 1}`}
              className="rounded-lg transition-colors duration-150"
              style={{ background: bg, opacity: missed.has(i) ? 0.6 : 1, cursor: phase === 'input' ? 'pointer' : 'default' }}
            />
          );
        })}
      </div>
    </div>
  );
};

export default VisualMemory;
