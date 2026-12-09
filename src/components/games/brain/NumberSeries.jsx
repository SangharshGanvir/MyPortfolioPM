import { useEffect, useState } from 'react';
import { Pill, StatBar } from '../shared/ui';
import { pick, randInt, shuffle } from '../shared/utils';
import { fmtSecs, useBestMap } from './common';
import { ResultPanel } from './ui';

const QUESTIONS = 10;
const BEST_SCALE = 10_000;
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71];

// Each pattern returns the visible terms, the answer and the rule in words.
const PATTERNS = {
  arithmetic: () => {
    const a = randInt(1, 30);
    const d = pick([-7, -5, -3, 2, 3, 4, 5, 6, 7, 9, 11]);
    const t = Array.from({ length: 6 }, (_, i) => a + d * i);
    return { terms: t.slice(0, 5), answer: t[5], rule: `Add ${d} each time` };
  },
  geometric: () => {
    const a = randInt(1, 5);
    const r = pick([2, 3]);
    const t = Array.from({ length: 6 }, (_, i) => a * r ** i);
    return { terms: t.slice(0, 5), answer: t[5], rule: `Multiply by ${r} each time` };
  },
  squares: () => {
    const s = randInt(1, 6);
    const c = pick([0, 0, 1, -1, 2]);
    const t = Array.from({ length: 6 }, (_, i) => (s + i) ** 2 + c);
    return { terms: t.slice(0, 5), answer: t[5], rule: `Square numbers ${c ? `${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}` : ''}`.trim() };
  },
  growingGap: () => {
    const a = randInt(1, 10);
    const d0 = randInt(1, 4);
    const k = pick([1, 2, 3]);
    const t = [a];
    for (let i = 0; i < 5; i++) t.push(t[i] + d0 + k * i);
    return { terms: t.slice(0, 5), answer: t[5], rule: `The gap grows by ${k} each step (+${d0}, +${d0 + k}, +${d0 + 2 * k}…)` };
  },
  fibonacci: () => {
    const t = [randInt(1, 5), randInt(1, 6)];
    while (t.length < 7) t.push(t[t.length - 1] + t[t.length - 2]);
    return { terms: t.slice(0, 6), answer: t[6], rule: 'Each term is the sum of the two before it' };
  },
  interleaved: () => {
    const a = randInt(1, 10);
    const b = randInt(20, 40);
    const da = pick([2, 3, 4]);
    const db = pick([-2, -3, 5]);
    const t = Array.from({ length: 7 }, (_, i) => (i % 2 === 0 ? a + da * (i / 2) : b + db * ((i - 1) / 2)));
    return { terms: t.slice(0, 6), answer: t[6], rule: `Two series take turns: one adds ${da}, the other adds ${db}` };
  },
  triangular: () => {
    const s = randInt(1, 4);
    const t = Array.from({ length: 6 }, (_, i) => ((s + i) * (s + i + 1)) / 2);
    return { terms: t.slice(0, 5), answer: t[5], rule: 'Triangular numbers: add 1 more each step' };
  },
  doubleAdd: () => {
    const a = randInt(1, 5);
    const c = pick([1, 2, 3, -1]);
    const t = [a];
    for (let i = 0; i < 5; i++) t.push(t[i] * 2 + c);
    return { terms: t.slice(0, 5), answer: t[5], rule: `Double it, then ${c > 0 ? 'add' : 'subtract'} ${Math.abs(c)}` };
  },
  alternatingOps: () => {
    const a = randInt(2, 8);
    const add = randInt(2, 6);
    const mul = pick([2, 3]);
    const t = [a];
    for (let i = 0; i < 6; i++) t.push(i % 2 === 0 ? t[i] + add : t[i] * mul);
    return { terms: t.slice(0, 6), answer: t[6], rule: `Alternate: add ${add}, then multiply by ${mul}` };
  },
  primes: () => {
    const s = randInt(0, 12);
    const c = pick([0, 0, 1, 2]);
    const t = PRIMES.slice(s, s + 6).map((p) => p + c);
    return { terms: t.slice(0, 5), answer: t[5], rule: `Consecutive prime numbers${c ? ` plus ${c}` : ''}` };
  },
  doublingGap: () => {
    const a = randInt(1, 20);
    const t = [a];
    for (let i = 0; i < 5; i++) t.push(t[i] + 2 ** i);
    return { terms: t.slice(0, 5), answer: t[5], rule: 'The gap doubles each step (+1, +2, +4, +8…)' };
  },
  cubes: () => {
    const s = randInt(1, 3);
    const t = Array.from({ length: 6 }, (_, i) => (s + i) ** 3);
    return { terms: t.slice(0, 5), answer: t[5], rule: 'Cube numbers (n × n × n)' };
  },
};

const POOLS = {
  easy: ['arithmetic', 'arithmetic', 'geometric', 'squares', 'triangular', 'growingGap'],
  medium: ['arithmetic', 'geometric', 'squares', 'growingGap', 'fibonacci', 'interleaved', 'triangular', 'doublingGap'],
  hard: ['growingGap', 'fibonacci', 'interleaved', 'doubleAdd', 'alternatingOps', 'primes', 'doublingGap', 'cubes'],
};

function question(level) {
  const q = PATTERNS[pick(POOLS[level])]();
  const t = q.terms;
  // Distractors: plausible wrong continuations
  const lastGap = t[t.length - 1] - t[t.length - 2];
  const options = new Set([q.answer, t[t.length - 1] + lastGap]);
  while (options.size < 4) {
    const delta = randInt(1, Math.max(3, Math.round(Math.abs(q.answer) * 0.12)));
    options.add(q.answer + pick([-1, 1]) * delta);
  }
  return { ...q, options: shuffle([...options]) };
}

const NumberSeries = () => {
  const [level, setLevel] = useState('medium');
  const [phase, setPhase] = useState('idle');
  const [q, setQ] = useState(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState(null);
  const [startAt, setStartAt] = useState(0);
  const [time, setTime] = useState(0);
  const [bests, submitBest] = useBestMap('minigames.series.best', { lowerIsBetter: false });

  const start = (e) => {
    setQ(question(level));
    setCount(0);
    setCorrect(0);
    setPicked(null);
    setStartAt(e.timeStamp);
    setPhase('playing');
  };

  const choose = (v) => {
    if (phase !== 'playing' || picked != null) return;
    setPicked(v);
    if (v === q.answer) setCorrect((c) => c + 1);
  };

  const next = (e) => {
    const n = count + 1;
    if (n >= QUESTIONS) {
      const t = e.timeStamp - startAt;
      setTime(t);
      // More correct first, then faster: correct × 10 000 minus seconds taken
      submitBest(level, correct * BEST_SCALE - Math.min(BEST_SCALE - 1, Math.round(t / 1000)));
      setPhase('done');
      return;
    }
    setCount(n);
    setPicked(null);
    setQ(question(level));
  };

  useEffect(() => {
    const onKey = (e) => {
      if (phase !== 'playing') return;
      const n = Number(e.key);
      if (picked == null && n >= 1 && n <= 4) choose(q.options[n - 1]);
      // A focused button handles Enter itself (the Next button is auto-focused)
      else if (picked != null && e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        next(e);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle' || phase === 'done') {
    const best = bests[level];
    return phase === 'done' ? (
      <ResultPanel
        headline={`Number series · ${level}`}
        value={`${correct} / ${QUESTIONS}`}
        sub={`Finished in ${fmtSecs(time)}`}
        details={[['Best score', best != null ? `${Math.max(0, Math.ceil(best / BEST_SCALE))} / ${QUESTIONS}` : '—']]}
        onRetry={() => setPhase('idle')}
      />
    ) : (
      <div className="text-center py-6 max-w-xl mx-auto">
        <p className="text-5xl mb-3" aria-hidden="true">
          🧮
        </p>
        <h2 className="text-2xl font-bold mb-3">What comes next?</h2>
        <p className="text-gray-400 mb-6">
          {QUESTIONS} number sequences, like the ones in aptitude and IQ-style tests. Spot the rule and pick the next number. The rule is
          explained after each answer.
        </p>
        <div className="flex justify-center gap-2 mb-6">
          {Object.keys(POOLS).map((l) => (
            <Pill key={l} active={level === l} onClick={() => setLevel(l)}>
              {l[0].toUpperCase() + l.slice(1)}
            </Pill>
          ))}
        </div>
        <button type="button" onClick={start} className="btn-primary">
          Start
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <StatBar stats={[['Question', `${count + 1} / ${QUESTIONS}`], ['Correct', correct]]} />
      <div className="flex flex-wrap justify-center items-center gap-2 md:gap-3 mb-8">
        {q.terms.map((t, i) => (
          <span key={i} className="min-w-14 px-3 py-3 rounded-xl bg-dark-bg border border-dark-border text-xl md:text-2xl font-bold tabular-nums text-center">
            {t}
          </span>
        ))}
        <span className="min-w-14 px-3 py-3 rounded-xl border-2 border-dashed border-primary text-xl md:text-2xl font-bold text-center text-primary">
          {picked != null ? q.answer : '?'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-5">
        {q.options.map((o, i) => {
          // Answer feedback sets its own border and fill, so the theme classes are dropped for it
          const mark = picked == null ? null : o === q.answer ? 'right' : o === picked ? 'wrong' : 'other';
          const style =
            mark === 'right'
              ? { borderColor: '#22c55e', background: 'rgba(34,197,94,0.14)' }
              : mark === 'wrong'
                ? { borderColor: '#ef4444', background: 'rgba(239,68,68,0.14)' }
                : mark === 'other'
                  ? { opacity: 0.5 }
                  : undefined;
          const themed = mark === 'right' || mark === 'wrong' ? '' : 'bg-dark-bg border-dark-border hover:border-primary';
          return (
            <button
              key={o}
              type="button"
              onClick={() => choose(o)}
              className={`py-4 rounded-xl border-2 text-xl font-semibold tabular-nums relative ${themed}`}
              style={style}
            >
              <span className="absolute left-3 top-2 text-xs text-gray-500">{i + 1}</span>
              {o}
              {(mark === 'right' || mark === 'wrong') && (
                <span className="absolute right-3 top-2 text-sm" style={{ color: mark === 'right' ? '#16a34a' : '#dc2626' }} aria-label={mark === 'right' ? 'correct answer' : 'your answer'}>
                  {mark === 'right' ? '✓' : '✗'}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className="text-center" aria-live="polite">
          <p className="font-semibold mb-1" style={{ color: picked === q.answer ? '#22c55e' : '#ef4444' }}>
            {picked === q.answer ? 'Correct!' : `Not quite. It was ${q.answer}.`}
          </p>
          <p className="text-gray-400 mb-4">Rule: {q.rule}</p>
          <button type="button" onClick={next} className="btn-primary" autoFocus>
            {count + 1 >= QUESTIONS ? 'See results' : 'Next'}
          </button>
        </div>
      )}
    </div>
  );
};

export default NumberSeries;
