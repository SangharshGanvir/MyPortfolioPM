import { useEffect, useRef, useState } from 'react';
import { Pill, StatBar } from '../shared/ui';
import { useBestMap } from './common';
import { IntroPanel, ResultPanel } from './ui';

const STEP = 2500; // ms per stimulus
const SHOW = 1000; // ms the square stays lit
const LETTERS = 'CHKLQRST';
const MATCH_RATE = 0.3;

function sequence(n, length, values) {
  const out = [];
  for (let i = 0; i < length; i++) {
    if (i >= n && Math.random() < MATCH_RATE) out.push(out[i - n]);
    else {
      let v;
      do v = Math.floor(Math.random() * values);
      while (i >= n && v === out[i - n]);
      out.push(v);
    }
  }
  return out;
}

/** Hits, misses, false alarms and accuracy for one stream. */
function grade(seq, presses, n) {
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;
  let correctRejections = 0;
  for (let i = n; i < seq.length; i++) {
    const match = seq[i] === seq[i - n];
    const pressed = presses.has(i);
    if (match && pressed) hits++;
    else if (match) misses++;
    else if (pressed) falseAlarms++;
    else correctRejections++;
  }
  const total = seq.length - n;
  return { hits, misses, falseAlarms, accuracy: total ? (hits + correctRejections) / total : 0 };
}

const NBack = () => {
  const [n, setN] = useState(2);
  const [dual, setDual] = useState(false);
  const [phase, setPhase] = useState('idle');
  const [index, setIndex] = useState(-1);
  const [lit, setLit] = useState(false);
  const [feedback, setFeedback] = useState({ pos: null, letter: null });
  const [result, setResult] = useState(null);
  const [cfg, setCfg] = useState(null); // sequences for rendering; presses live in the ref
  const [bests, submitBest] = useBestMap('minigames.nback.best', { lowerIsBetter: false });
  const run = useRef(null);
  const timers = useRef([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const finish = () => {
    const r = run.current;
    const pos = grade(r.pos, r.posPresses, r.n);
    const letter = r.dual ? grade(r.letters, r.letterPresses, r.n) : null;
    const accuracy = letter ? (pos.accuracy + letter.accuracy) / 2 : pos.accuracy;
    const key = `${r.dual ? 'dual' : 'single'}-${r.n}`;
    submitBest(key, Math.round(accuracy * 100));
    setResult({ pos, letter, accuracy, key, n: r.n, dual: r.dual });
    setPhase('done');
  };

  const step = (i) => {
    const r = run.current;
    if (i >= r.length) {
      finish();
      return;
    }
    setIndex(i);
    setLit(true);
    setFeedback({ pos: null, letter: null });
    timers.current.push(setTimeout(() => setLit(false), SHOW));
    timers.current.push(setTimeout(() => step(i + 1), STEP));
  };

  const start = () => {
    clearTimers();
    const length = 20 + n;
    run.current = {
      n,
      dual,
      length,
      pos: sequence(n, length, 9),
      letters: sequence(n, length, LETTERS.length),
      posPresses: new Set(),
      letterPresses: new Set(),
      index: -1,
    };
    setCfg(run.current);
    setResult(null);
    setIndex(-1);
    setPhase('playing');
    timers.current.push(setTimeout(() => step(0), 800));
  };

  const press = (kind) => {
    const r = run.current;
    if (phase !== 'playing' || index < 0 || (kind === 'letter' && !r.dual)) return;
    const presses = kind === 'pos' ? r.posPresses : r.letterPresses;
    if (presses.has(index)) return;
    presses.add(index);
    const seq = kind === 'pos' ? r.pos : r.letters;
    const ok = index >= r.n && seq[index] === seq[index - r.n];
    setFeedback((f) => ({ ...f, [kind]: ok ? 'ok' : 'bad' }));
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyA') press('pos');
      if (e.code === 'KeyL') press('letter');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🧠"
        title="N-back"
        lines={[
          'A square lights up on a 3×3 grid every 2.5 seconds.',
          `Press A (or the Position button) when the square is in the same place as ${n} step${n === 1 ? '' : 's'} back.`,
          'Dual mode also shows a letter: press L when the letter matches N steps back.',
          'Working-memory training used in cognitive research. Score 80%+ and move up a level.',
        ]}
        onStart={start}
      >
        <div className="flex flex-wrap justify-center gap-2 mb-3">
          {[1, 2, 3, 4].map((k) => (
            <Pill key={k} active={n === k} onClick={() => setN(k)}>
              {k}-back
            </Pill>
          ))}
        </div>
        <div className="flex justify-center gap-2 mb-6">
          <Pill active={!dual} onClick={() => setDual(false)}>
            Position
          </Pill>
          <Pill active={dual} onClick={() => setDual(true)}>
            Dual: position + letter
          </Pill>
        </div>
      </IntroPanel>
    );
  }

  if (phase === 'done' && result) {
    const pct = Math.round(result.accuracy * 100);
    const line = (label, g) => [label, `${g.hits} hit · ${g.misses} missed · ${g.falseAlarms} false`];
    return (
      <ResultPanel
        headline={`${result.dual ? 'Dual ' : ''}${result.n}-back`}
        value={`${pct}%`}
        sub={pct >= 80 ? `Great! Try ${result.n + 1}-back next.` : pct < 50 ? `Tough one. Try ${Math.max(1, result.n - 1)}-back to build up.` : 'Keep practising at this level.'}
        details={[line('Position', result.pos), ...(result.letter ? [line('Letter', result.letter)] : []), ['Best at this level', `${bests[result.key]}%`]]}
        onRetry={() => setPhase('idle')}
      />
    );
  }

  const r = cfg;
  if (!r) return null;
  const pos = index >= 0 ? r.pos[index] : -1;
  const color = (f) => (f === 'ok' ? '#22c55e' : f === 'bad' ? '#ef4444' : undefined);
  return (
    <div className="max-w-sm mx-auto">
      <StatBar stats={[['Level', `${r.dual ? 'Dual ' : ''}${r.n}-back`], ['Trial', `${Math.max(0, index + 1)} / ${r.length}`]]} />
      <div className="grid grid-cols-3 gap-2 aspect-square mb-5">
        {Array.from({ length: 9 }, (_, i) => (
          <div
            key={i}
            className="rounded-xl flex items-center justify-center text-4xl font-black transition-colors duration-150"
            style={{ background: lit && i === pos ? '#135bec' : 'rgba(128,128,128,0.18)', color: '#fff' }}
          >
            {lit && i === pos && r.dual ? LETTERS[r.letters[index]] : ''}
          </div>
        ))}
      </div>
      <div className={`grid gap-3 ${r.dual ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          onClick={() => press('pos')}
          className="py-4 rounded-xl border-2 bg-dark-bg font-semibold"
          style={{ borderColor: color(feedback.pos) ?? 'rgba(128,128,128,0.35)' }}
        >
          Position match <span className="text-xs text-gray-500">A</span>
        </button>
        {r.dual && (
          <button
            type="button"
            onClick={() => press('letter')}
            className="py-4 rounded-xl border-2 bg-dark-bg font-semibold"
            style={{ borderColor: color(feedback.letter) ?? 'rgba(128,128,128,0.35)' }}
          >
            Letter match <span className="text-xs text-gray-500">L</span>
          </button>
        )}
      </div>
      <p className="text-center text-xs text-gray-400 mt-4">The first {r.n} trial{r.n === 1 ? '' : 's'} can’t match. Just watch.</p>
    </div>
  );
};

export default NBack;
