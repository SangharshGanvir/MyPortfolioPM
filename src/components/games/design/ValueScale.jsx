import { useEffect, useState } from 'react';
import { rand, shuffle } from '../shared/utils';
import { useBest } from '../shared/hooks';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { css, oklab, oklchInGamut, toGrey } from './color';
import { RoundBar, RoundResult } from './ui';
import { avg } from './score';

// Lightness gap (OKLab L) between neighbouring swatches: shrinks every round
const ROUNDS = [
  { n: 5, gap: 0.09 },
  { n: 6, gap: 0.065 },
  { n: 6, gap: 0.05 },
  { n: 7, gap: 0.04 },
  { n: 8, gap: 0.03 },
];

function makeRound({ n, gap }) {
  const span = gap * (n - 1);
  const top = rand(0.42 + span, 0.93);
  const hues = shuffle(Array.from({ length: n }, (_, i) => (i * 360) / n + rand(-15, 15)));
  // Mix strong and muted colours so saturation can't be used as a cue
  const swatches = hues.map((h, i) => {
    const rgb = oklchInGamut(top - i * gap, rand(0.05, 0.2), (h + 360) % 360);
    return { id: i, rgb, L: oklab(rgb)[0] };
  });
  return shuffle(swatches);
}

/** 100 = perfect order, 0 = no better than random (from pairwise agreement). */
function orderScore(list) {
  let good = 0;
  let total = 0;
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      total++;
      if (list[i].L > list[j].L) good++;
    }
  return Math.max(0, Math.round((2 * good / total - 1) * 100));
}

const ValueScale = () => {
  const [phase, setPhase] = useState('idle');
  const [round, setRound] = useState(0);
  const [list, setList] = useState([]);
  const [sel, setSel] = useState(null);
  const [scores, setScores] = useState([]);
  const [best, submitBest] = useBest('minigames.value.best');

  const load = (r) => {
    setList(makeRound(ROUNDS[r]));
    setSel(null);
    setRound(r);
    setPhase('play');
  };

  const start = () => {
    setScores([]);
    load(0);
  };

  const swap = (a, b) =>
    setList((l) => {
      const c = [...l];
      [c[a], c[b]] = [c[b], c[a]];
      return c;
    });

  const click = (i) => {
    if (phase !== 'play') return;
    if (sel == null) setSel(i);
    else {
      if (sel !== i) swap(sel, i);
      setSel(null);
    }
  };

  const submit = () => {
    if (phase !== 'play') return;
    setScores((s) => [...s, orderScore(list)]);
    setSel(null);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= ROUNDS.length) {
      submitBest(avg(scores));
      setPhase('done');
    } else load(round + 1);
  };

  useEffect(() => {
    if (phase !== 'play' || sel == null) return undefined;
    const onKey = (e) => {
      const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!d) return;
      e.preventDefault();
      const to = sel + d;
      if (to < 0 || to >= list.length) return;
      swap(sel, to);
      setSel(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🌗"
        title="Value scale"
        lines={[
          'Value (how light or dark a colour is) carries hierarchy and contrast more than hue does. Painters train this for years.',
          `${ROUNDS.length} rounds of coloured swatches. Put them in order from lightest to darkest.`,
          'Click a swatch, then another to swap them (or use ← → after selecting one).',
          'Each round has more swatches, closer in value. Saturated colours tend to look lighter than they really are, so squint.',
        ]}
        onStart={start}
      >
        {best != null && <p className="text-sm text-gray-400 mb-5">Best average: {best} / 100</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const s = avg(scores);
    return (
      <ResultPanel headline="Value scale" value={`${s} / 100`} score={s} details={[...scores.map((v, i) => [`Round ${i + 1}`, v]), ['Best average', best ?? s]]} onRetry={start} />
    );
  }

  const scored = phase === 'scored';
  const sorted = [...list].sort((a, b) => b.L - a.L);

  return (
    <div className="max-w-3xl mx-auto">
      <RoundBar round={round + 1} rounds={ROUNDS.length} total={avg(scores)} />
      <p className="text-center font-semibold mb-4">Lightest on the left, darkest on the right.</p>
      <div className="flex gap-2 md:gap-3 justify-center">
        {list.map((s, i) => {
          const correctHere = scored && sorted[i].id === s.id;
          return (
            <div key={s.id} className="flex-1 min-w-0 max-w-24">
              <button
                type="button"
                onClick={() => click(i)}
                aria-label={`Swatch ${i + 1}${sel === i ? ', selected' : ''}`}
                aria-pressed={sel === i}
                className="w-full aspect-[1/2] rounded-lg transition-transform"
                style={{
                  background: css(s.rgb),
                  transform: sel === i ? 'translateY(-8px)' : 'none',
                  boxShadow: sel === i ? '0 0 0 3px #135bec' : '0 0 0 1px rgba(128,128,128,0.3)',
                }}
              />
              {scored && (
                <>
                  <div className="w-full aspect-square rounded-lg mt-2" style={{ background: css(toGrey(s.rgb)), boxShadow: '0 0 0 1px rgba(128,128,128,0.3)' }} />
                  <p className="text-center text-xs mt-1 font-semibold" style={{ color: correctHere ? '#16a34a' : '#dc2626' }}>
                    {correctHere ? '✓' : `✗ ${sorted.findIndex((x) => x.id === s.id) + 1}`}
                  </p>
                </>
              )}
            </div>
          );
        })}
      </div>
      {scored ? (
        <RoundResult score={scores[scores.length - 1]} onNext={next} last={round + 1 >= ROUNDS.length}>
          The grey squares show each colour’s lightness with the hue removed. A ✗ shows the position where that swatch belongs.
        </RoundResult>
      ) : (
        <div className="text-center mt-6">
          <button type="button" onClick={submit} className="btn-primary">
            Check order
          </button>
        </div>
      )}
    </div>
  );
};

export default ValueScale;
