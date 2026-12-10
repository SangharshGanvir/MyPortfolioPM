import { useEffect, useState } from 'react';
import { shuffle } from '../shared/utils';
import { useBest } from '../shared/hooks';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { CRITIQUES } from './critiques';

const ROUNDS = 12;

const DesignCritic = () => {
  const [phase, setPhase] = useState('idle'); // idle | play | done
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState(null); // 0 | 1
  const [log, setLog] = useState([]);
  const [best, submitBest] = useBest('minigames.critic.best');

  const start = () => {
    setQueue(shuffle(CRITIQUES).slice(0, ROUNDS).map((c) => ({ ...c, goodSide: Math.random() < 0.5 ? 0 : 1 })));
    setRound(0);
    setPicked(null);
    setLog([]);
    setPhase('play');
  };

  const q = queue[round];

  const choose = (side) => {
    if (phase !== 'play' || picked != null) return;
    setPicked(side);
    setLog((l) => [...l, { id: q.id, principle: q.principle, ok: side === q.goodSide }]);
  };

  const next = () => {
    if (round + 1 >= queue.length) {
      submitBest(log.filter((x) => x.ok).length);
      setPhase('done');
      return;
    }
    setRound(round + 1);
    setPicked(null);
  };

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      if (picked != null) return;
      if (['a', 'A', '1', 'ArrowLeft'].includes(e.key)) choose(0);
      if (['b', 'B', '2', 'ArrowRight'].includes(e.key)) choose(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🧐"
        title="Design critic"
        lines={[
          `${ROUNDS} pairs of interface details. One follows a design principle, the other breaks it, sometimes by only a pixel or two.`,
          'Pick the better one: click it, or press A / B (← →).',
          'Each answer explains the principle, from optical centring and concentric radii to accessible contrast.',
        ]}
        onStart={start}
      >
        {best != null && <p className="text-sm text-gray-400 mb-5">Best: {best} / {ROUNDS}</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const correct = log.filter((x) => x.ok).length;
    const missed = log.filter((x) => !x.ok).map((x) => x.principle);
    return (
      <ResultPanel
        headline="Design critic"
        value={`${correct} / ${log.length}`}
        sub={missed.length ? `Worth a second look: ${missed.join(', ')}` : 'A flawless eye. Every detail spotted.'}
        score={Math.round((correct / log.length) * 100)}
        details={[['Best', best != null ? `${best} / ${ROUNDS}` : '—']]}
        onRetry={start}
      />
    );
  }

  const answered = picked != null;
  const ok = answered && picked === q.goodSide;

  return (
    <div>
      <div className="flex flex-wrap justify-between gap-3 mb-4 text-sm">
        <span className="text-gray-400">
          Round: <strong className="text-white">{round + 1} / {queue.length}</strong>
        </span>
        <span className="text-gray-400">
          Correct: <strong className="text-white">{log.filter((x) => x.ok).length}</strong>
        </span>
      </div>
      <p className="text-center font-semibold mb-4">Which is better designed?</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {[0, 1].map((side) => {
          const good = side === q.goodSide;
          const ring = answered ? (good ? '0 0 0 3px #16a34a' : side === picked ? '0 0 0 3px #dc2626' : '0 0 0 1px rgba(128,128,128,0.3)') : '0 0 0 1px rgba(128,128,128,0.3)';
          return (
            <button
              key={side}
              type="button"
              onClick={() => choose(side)}
              className="relative rounded-xl flex items-center justify-center p-6 text-left transition-transform hover:-translate-y-0.5"
              style={{ background: '#f9fafb', minHeight: 250, boxShadow: ring, cursor: answered ? 'default' : 'pointer' }}
              aria-label={`Option ${side === 0 ? 'A' : 'B'}${answered ? (good ? ', the better design' : ', the flawed design') : ''}`}
            >
              <span className="absolute top-3 left-3 text-xs font-bold px-2 py-0.5 rounded" style={{ background: '#e5e7eb', color: '#374151' }}>
                {side === 0 ? 'A' : 'B'}
              </span>
              {answered && (
                <span className="absolute top-3 right-3 text-xs font-bold px-2 py-0.5 rounded" style={{ background: good ? '#dcfce7' : '#fee2e2', color: good ? '#166534' : '#991b1b' }}>
                  {good ? '✓ Better' : '✗ Flawed'}
                </span>
              )}
              {q.render(good)}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="text-center mt-5" aria-live="polite">
          <p className="text-lg font-bold mb-1" style={{ color: ok ? '#16a34a' : '#dc2626' }}>
            {ok ? 'Correct' : 'Not this time'} · {q.principle}
          </p>
          <p className="text-gray-400 max-w-2xl mx-auto mb-4">{q.explain}</p>
          <button type="button" onClick={next} className="btn-primary" autoFocus>
            {round + 1 >= queue.length ? 'See results' : 'Next'}
          </button>
        </div>
      )}
    </div>
  );
};

export default DesignCritic;
