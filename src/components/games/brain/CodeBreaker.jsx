import { useEffect, useState } from 'react';
import { Pill, StatBar } from '../shared/ui';
import { useBestMap } from './common';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'];
const NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple'];
const SLOTS = 4;
const ROWS = 10;

function secret(repeats) {
  if (repeats) return Array.from({ length: SLOTS }, () => Math.floor(Math.random() * COLORS.length));
  const pool = [...COLORS.keys()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, SLOTS);
}

/** Exact = right colour in the right slot; near = right colour, wrong slot. */
function score(guess, code) {
  let exact = 0;
  const gCount = Array(COLORS.length).fill(0);
  const cCount = Array(COLORS.length).fill(0);
  guess.forEach((g, i) => {
    if (g === code[i]) exact++;
    else {
      gCount[g]++;
      cCount[code[i]]++;
    }
  });
  const near = gCount.reduce((s, c, k) => s + Math.min(c, cCount[k]), 0);
  return { exact, near };
}

const Peg = ({ color, size = 'w-9 h-9', onClick, label }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    aria-label={label}
    className={`${size} rounded-full border-2 shrink-0`}
    style={{ background: color ?? 'transparent', borderColor: color ? 'rgba(0,0,0,0.25)' : 'rgba(128,128,128,0.45)' }}
  />
);

const Feedback = ({ exact, near }) => (
  <div className="grid grid-cols-2 gap-1 w-8" aria-label={`${exact} exact, ${near} right colour wrong place`}>
    {Array.from({ length: SLOTS }, (_, i) => (
      <span
        key={i}
        className="w-3 h-3 rounded-full border"
        style={{
          background: i < exact ? '#f8fafc' : i < exact + near ? '#64748b' : 'transparent',
          borderColor: 'rgba(128,128,128,0.5)',
        }}
      />
    ))}
  </div>
);

const CodeBreaker = () => {
  const [repeats, setRepeats] = useState(false);
  const [code, setCode] = useState(() => secret(false));
  const [rows, setRows] = useState([]);
  const [guess, setGuess] = useState([]);
  const [state, setState] = useState('playing');
  const [bests, submitBest] = useBestMap('minigames.codebreaker.best');
  const mode = repeats ? 'hard' : 'easy';

  const reset = (rep = repeats) => {
    setRepeats(rep);
    setCode(secret(rep));
    setRows([]);
    setGuess([]);
    setState('playing');
  };

  const add = (c) => {
    if (state !== 'playing' || guess.length >= SLOTS) return;
    if (!repeats && guess.includes(c)) return;
    setGuess([...guess, c]);
  };

  const submit = () => {
    if (state !== 'playing' || guess.length !== SLOTS) return;
    const result = score(guess, code);
    const next = [...rows, { guess, ...result }];
    setRows(next);
    setGuess([]);
    if (result.exact === SLOTS) {
      setState('won');
      submitBest(mode, next.length);
    } else if (next.length >= ROWS) setState('lost');
  };

  useEffect(() => {
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= COLORS.length) add(n - 1);
      else if (e.key === 'Backspace') setGuess((g) => g.slice(0, -1));
      else if (e.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="max-w-md mx-auto">
      <StatBar stats={[['Guess', `${Math.min(rows.length + 1, ROWS)} / ${ROWS}`], ['Best', bests[mode] != null ? `${bests[mode]} guesses` : '—']]}>
        <Pill active={!repeats} onClick={() => reset(false)}>
          Easy
        </Pill>
        <Pill active={repeats} onClick={() => reset(true)}>
          Hard (repeats)
        </Pill>
      </StatBar>

      <p className="text-sm text-gray-400 mb-4">
        Crack the hidden {SLOTS}-colour code. White peg = right colour in the right place; grey peg = right colour, wrong place.
        {repeats ? ' Colours can repeat.' : ' No colour repeats.'}
      </p>

      <ol className="space-y-2 mb-5">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-3 bg-dark-bg border border-dark-border rounded-xl px-3 py-2">
            <span className="text-xs text-gray-500 w-5">{i + 1}</span>
            <div className="flex gap-2">
              {r.guess.map((c, k) => (
                <Peg key={k} color={COLORS[c]} label={NAMES[c]} />
              ))}
            </div>
            <span className="ml-auto">
              <Feedback exact={r.exact} near={r.near} />
            </span>
          </li>
        ))}
        {state === 'playing' && (
          <li className="flex items-center gap-3 border-2 border-primary rounded-xl px-3 py-2">
            <span className="text-xs text-gray-500 w-5">{rows.length + 1}</span>
            <div className="flex gap-2">
              {Array.from({ length: SLOTS }, (_, k) => (
                <Peg
                  key={k}
                  color={guess[k] != null ? COLORS[guess[k]] : null}
                  label={guess[k] != null ? `Remove ${NAMES[guess[k]]}` : 'Empty slot'}
                  onClick={guess[k] != null ? () => setGuess(guess.filter((_, j) => j !== k)) : undefined}
                />
              ))}
            </div>
            <button type="button" onClick={submit} disabled={guess.length !== SLOTS} className="ml-auto btn-primary !px-4 !py-2 text-sm disabled:opacity-40">
              Check
            </button>
          </li>
        )}
      </ol>

      {state === 'playing' ? (
        <div className="flex flex-wrap justify-center gap-3">
          {COLORS.map((c, i) => (
            <div key={c} className="flex flex-col items-center gap-1">
              <Peg color={c} size="w-11 h-11" label={`Add ${NAMES[i]}`} onClick={() => add(i)} />
              <span className="text-xs text-gray-500">{i + 1}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center" aria-live="polite">
          <p className="text-2xl font-bold mb-3">{state === 'won' ? `Cracked in ${rows.length}! 🔓` : 'Out of guesses'}</p>
          <div className="flex justify-center gap-2 mb-5">
            {code.map((c, i) => (
              <Peg key={i} color={COLORS[c]} label={NAMES[c]} />
            ))}
          </div>
          <button type="button" onClick={() => reset()} className="btn-primary">
            New code
          </button>
        </div>
      )}
    </div>
  );
};

export default CodeBreaker;
