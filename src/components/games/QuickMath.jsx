import { useEffect, useRef, useState } from 'react';
import { StatBar } from './shared/ui';
import { useBest } from './shared/hooks';
import { pick, randInt, shuffle } from './shared/utils';

const DURATION = 60_000;

function makeQuestion(score) {
  const tier = Math.min(4, Math.floor(score / 5));
  const ops = tier === 0 ? ['+', '−'] : tier === 1 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
  const op = pick(ops);
  const max = [10, 20, 50, 100, 200][tier];
  let a;
  let b;
  let ans;
  if (op === '+') {
    a = randInt(1, max);
    b = randInt(1, max);
    ans = a + b;
  } else if (op === '−') {
    a = randInt(1, max);
    b = randInt(1, a);
    ans = a - b;
  } else if (op === '×') {
    a = randInt(2, 5 + tier * 3);
    b = randInt(2, 9 + tier);
    ans = a * b;
  } else {
    b = randInt(2, 9 + tier);
    ans = randInt(2, 6 + tier * 2);
    a = b * ans;
  }
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const d = ans + pick([-1, 1]) * randInt(1, Math.max(3, Math.round(ans * 0.2)));
    if (d >= 0) opts.add(d);
  }
  return { text: `${a} ${op} ${b}`, ans, options: shuffle([...opts]) };
}

const QuickMath = () => {
  const [phase, setPhase] = useState('idle');
  const [q, setQ] = useState(() => makeQuestion(0));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [feedback, setFeedback] = useState(null);
  const [best, submitBest] = useBest('minigames.math.best');
  const endRef = useRef(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      const remaining = Math.max(0, endRef.current - Date.now());
      setLeft(remaining);
      if (remaining === 0) {
        setPhase('done');
        submitBest(scoreRef.current);
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, submitBest]);

  const start = () => {
    endRef.current = Date.now() + DURATION;
    scoreRef.current = 0;
    setScore(0);
    setStreak(0);
    setLeft(DURATION);
    setQ(makeQuestion(0));
    setFeedback(null);
    setPhase('playing');
  };

  const answer = (v) => {
    if (phase !== 'playing') return;
    if (v === q.ans) {
      const nextStreak = streak + 1;
      const gained = nextStreak % 5 === 0 ? 2 : 1;
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setStreak(nextStreak);
      setFeedback({ ok: true, text: gained > 1 ? 'Streak bonus +2!' : 'Correct!' });
      setQ(makeQuestion(scoreRef.current));
    } else {
      endRef.current -= 3000;
      setStreak(0);
      setFeedback({ ok: false, text: `${q.text} = ${q.ans} (−3s)` });
      setQ(makeQuestion(scoreRef.current));
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      const n = Number(e.key);
      if (phase === 'playing' && n >= 1 && n <= 4) answer(q.options[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const secs = Math.ceil(left / 1000);
  return (
    <div className="max-w-lg mx-auto">
      <StatBar stats={[['Score', score], ['Streak', streak], ['Best', best ?? '–']]} />
      <div className="h-2 rounded-full overflow-hidden mb-8" style={{ background: 'rgba(128,128,128,0.25)' }}>
        <div className="h-full transition-all duration-100" style={{ width: `${(left / DURATION) * 100}%`, background: secs <= 10 ? '#ef4444' : '#135bec' }} />
      </div>

      {phase === 'playing' ? (
        <>
          <p className="text-center text-sm text-gray-400 mb-2">{secs}s left</p>
          <p className="text-center text-5xl md:text-6xl font-bold mb-8 tabular-nums">{q.text}</p>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {q.options.map((o, i) => (
              <button
                key={`${q.text}-${o}`}
                type="button"
                onClick={() => answer(o)}
                className="py-5 rounded-xl bg-dark-bg border border-dark-border hover:border-primary text-2xl font-semibold tabular-nums relative"
              >
                <span className="absolute left-3 top-2 text-xs text-gray-500">{i + 1}</span>
                {o}
              </button>
            ))}
          </div>
          <p className="text-center text-sm h-5" style={{ color: feedback?.ok ? '#22c55e' : '#ef4444' }} aria-live="polite">
            {feedback?.text}
          </p>
        </>
      ) : (
        <div className="text-center py-6">
          {phase === 'done' && (
            <p className="text-2xl font-bold mb-2">
              Time! You scored {score} {best !== null && score >= best ? '🏆' : ''}
            </p>
          )}
          <p className="text-gray-400 mb-6">
            Solve as many as you can in 60 seconds. Every 5 in a row earns a bonus point, wrong answers cost 3 seconds.
          </p>
          <button type="button" onClick={start} className="btn-primary">
            {phase === 'done' ? 'Play again' : 'Start'}
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickMath;
