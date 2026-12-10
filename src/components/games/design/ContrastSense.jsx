import { useEffect, useState } from 'react';
import { Pill } from '../shared/ui';
import { pick, rand, randInt } from '../shared/utils';
import { useBestMap } from '../brain/common';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { contrast, css, hslToRgb, rgbToHex } from './color';
import { RoundBar, RoundResult } from './ui';
import { avg } from './score';

const JUDGE_ROUNDS = 12;
const TUNE_ROUNDS = 8;

const LEVELS = [
  { id: 'fail', label: 'Fails', sub: 'under 3:1', range: [1.5, 2.9] },
  { id: 'large', label: 'Large text only', sub: '3:1 to 4.5:1', range: [3.1, 4.4] },
  { id: 'aa', label: 'AA', sub: '4.5:1 to 7:1', range: [4.6, 6.8] },
  { id: 'aaa', label: 'AAA', sub: '7:1 and up', range: [7.2, 12] },
];
const levelOf = (r) => (r >= 7 ? 'aaa' : r >= 4.5 ? 'aa' : r >= 3 ? 'large' : 'fail');

function background() {
  const light = Math.random() < 0.6;
  return { rgb: hslToRgb(randInt(0, 359), randInt(0, 45), light ? randInt(86, 98) : randInt(7, 22)), light };
}

/** HSL lightness of a hue/saturation that gives the wanted contrast against bg (binary search). */
function lightnessFor(bg, h, s, ratio, darker) {
  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const r = contrast(hslToRgb(h, s, mid), bg);
    // Darker text: contrast rises as lightness falls
    if (darker ? r > ratio : r < ratio) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function judgeRound() {
  for (;;) {
    const bg = background();
    const lvl = pick(LEVELS);
    const ratio = rand(...lvl.range);
    const max = contrast(bg.rgb, bg.light ? [0, 0, 0] : [255, 255, 255]);
    if (max < ratio + 0.3) continue;
    const h = randInt(0, 359);
    const s = randInt(0, 80);
    const L = lightnessFor(bg.rgb, h, s, ratio, bg.light);
    const fg = hslToRgb(h, s, L);
    return { bg: bg.rgb, fg, ratio: contrast(fg, bg.rgb) };
  }
}

function tuneRound() {
  for (;;) {
    const bg = background();
    const h = randInt(0, 359);
    const s = randInt(55, 90);
    const ideal = lightnessFor(bg.rgb, h, s, 4.5, bg.light);
    if (ideal < 8 || ideal > 92) continue;
    // Start in a low-contrast spot so the player has to search
    const L0 = bg.light ? randInt(Math.round(ideal) + 12, 90) : randInt(10, Math.round(ideal) - 12);
    if (L0 < 0 || L0 > 100) continue;
    return { bg: bg.rgb, light: bg.light, h, s, ideal, L0 };
  }
}

const tuneScore = (r) => (r < 4.5 ? Math.max(0, Math.round(45 - (4.5 - r) * 60)) : Math.max(0, Math.round(100 - (r - 4.5) * 30)));

const Sample = ({ fg, bg }) => (
  <div className="rounded-xl p-6 md:p-8" style={{ background: css(bg), color: css(fg), boxShadow: '0 0 0 1px rgba(128,128,128,0.25)' }}>
    <p style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, margin: '0 0 8px' }}>Readable for everyone</p>
    <p style={{ fontSize: 15, lineHeight: 1.55, margin: 0 }}>
      Contrast is the difference in brightness between text and its background. Low contrast is hard to read in sunlight, on cheap screens
      and for people with low vision.
    </p>
  </div>
);

const ContrastSense = () => {
  const [mode, setMode] = useState('judge');
  const [phase, setPhase] = useState('idle');
  const [round, setRound] = useState(0);
  const [q, setQ] = useState(null);
  const [L, setL] = useState(50);
  const [answer, setAnswer] = useState(null);
  const [results, setResults] = useState([]);
  const [bests, submitBest] = useBestMap('minigames.contrast.best', { lowerIsBetter: false });
  const rounds = mode === 'judge' ? JUDGE_ROUNDS : TUNE_ROUNDS;

  const load = (r) => {
    const next = mode === 'judge' ? judgeRound() : tuneRound();
    setQ(next);
    if (mode === 'tune') setL(next.L0);
    setAnswer(null);
    setRound(r);
    setPhase('play');
  };

  const start = () => {
    setResults([]);
    load(0);
  };

  const judge = (id) => {
    if (phase !== 'play') return;
    const truth = levelOf(q.ratio);
    setAnswer(id);
    setResults((r) => [...r, { score: id === truth ? 100 : 0, ok: id === truth, ratio: q.ratio }]);
    setPhase('scored');
  };

  const tuned = mode === 'tune' && q ? hslToRgb(q.h, q.s, L) : null;

  const submitTune = () => {
    if (phase !== 'play') return;
    const r = contrast(tuned, q.bg);
    setResults((x) => [...x, { score: tuneScore(r), ratio: r }]);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= rounds) {
      submitBest(mode, avg(results.map((r) => r.score)));
      setPhase('done');
    } else load(round + 1);
  };

  useEffect(() => {
    if (phase !== 'play' || mode !== 'judge') return undefined;
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) judge(LEVELS[n - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🌓"
        title="Contrast sense"
        lines={[
          'WCAG asks for 4.5:1 contrast for body text (AA), 3:1 for large text, and 7:1 for the stricter AAA level.',
          `Judge: ${JUDGE_ROUNDS} colour pairs. Which level does each reach? Many sit close to a threshold.`,
          `Tune: ${TUNE_ROUNDS} brand colours. Find the shade that passes 4.5:1 with as little contrast to spare as possible.`,
          'No checkers allowed: train your eye to see what a contrast tool would tell you.',
        ]}
        onStart={start}
      >
        <div className="flex justify-center gap-2 mb-6">
          <Pill active={mode === 'judge'} onClick={() => setMode('judge')}>
            Judge
          </Pill>
          <Pill active={mode === 'tune'} onClick={() => setMode('tune')}>
            Tune
          </Pill>
        </div>
        {bests[mode] != null && <p className="text-sm text-gray-400 mb-5">Best in this mode: {bests[mode]} / 100</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const s = avg(results.map((r) => r.score));
    return (
      <ResultPanel
        headline={`Contrast sense · ${mode === 'judge' ? 'Judge' : 'Tune'}`}
        value={mode === 'judge' ? `${results.filter((r) => r.ok).length} / ${results.length}` : `${s} / 100`}
        sub={mode === 'tune' ? `Your ratios: ${results.map((r) => r.ratio.toFixed(2)).join(', ')}` : undefined}
        score={s}
        details={[['Best in this mode', bests[mode] ?? s]]}
        onRetry={() => setPhase('idle')}
      />
    );
  }

  const scored = phase === 'scored';
  const last = results[results.length - 1];

  if (mode === 'judge') {
    const truth = levelOf(q.ratio);
    return (
      <div className="max-w-2xl mx-auto">
        <RoundBar round={round + 1} rounds={rounds} total={results.filter((r) => r.ok).length} totalLabel="Correct" />
        <Sample fg={q.fg} bg={q.bg} />
        <p className="text-center font-semibold my-4">What level does this text reach?</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {LEVELS.map((l, i) => {
            const mark = scored ? (l.id === truth ? 'right' : l.id === answer ? 'wrong' : null) : null;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => judge(l.id)}
                className={`rounded-xl border-2 py-3 px-2 text-center ${mark ? '' : 'border-dark-border bg-dark-bg hover:border-primary'}`}
                style={mark ? { borderColor: mark === 'right' ? '#16a34a' : '#dc2626', background: mark === 'right' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)' } : scored ? { opacity: 0.55 } : undefined}
              >
                <span className="block font-semibold">
                  {mark === 'right' ? '✓ ' : mark === 'wrong' ? '✗ ' : ''}
                  {l.label}
                </span>
                <span className="block text-xs text-gray-400">
                  {i + 1} · {l.sub}
                </span>
              </button>
            );
          })}
        </div>
        {scored && (
          <RoundResult score={null} onNext={next} last={round + 1 >= rounds}>
            <span className="font-semibold" style={{ color: last.ok ? '#16a34a' : '#dc2626' }}>
              {last.ok ? 'Correct.' : 'Not quite.'}
            </span>{' '}
            The contrast is {q.ratio.toFixed(2)}:1 ({rgbToHex(q.fg)} on {rgbToHex(q.bg)}).
          </RoundResult>
        )}
      </div>
    );
  }

  const ratio = contrast(tuned, q.bg);
  const ideal = hslToRgb(q.h, q.s, q.ideal);
  return (
    <div className="max-w-2xl mx-auto">
      <RoundBar round={round + 1} rounds={rounds} total={avg(results.map((r) => r.score))} />
      <p className="text-center font-semibold mb-4">
        Find the {q.light ? 'lightest' : 'darkest'} shade of this colour that still passes AA (4.5:1).
      </p>
      <Sample fg={tuned} bg={q.bg} />
      {!scored ? (
        <div className="mt-5">
          <label className="block">
            <span className="text-sm text-gray-400">Text lightness</span>
            <input
              type="range"
              min={0}
              max={100}
              step={0.25}
              value={L}
              onChange={(e) => setL(Number(e.target.value))}
              className="w-full mt-2"
              style={{ accentColor: css(tuned) }}
            />
          </label>
          <div className="text-center mt-4">
            <button type="button" onClick={submitTune} className="btn-primary">
              Lock it in
            </button>
          </div>
        </div>
      ) : (
        <RoundResult score={last.score} onNext={next} last={round + 1 >= rounds}>
          Yours: {ratio.toFixed(2)}:1 {ratio >= 4.5 ? '(passes)' : '(fails AA)'}.{' '}
          <span className="inline-flex items-center gap-1.5">
            The ideal shade is {rgbToHex(ideal)}
            <span className="inline-block w-4 h-4 rounded" style={{ background: css(ideal), boxShadow: '0 0 0 1px rgba(128,128,128,0.4)' }} />
          </span>{' '}
          at {contrast(ideal, q.bg).toFixed(2)}:1.
        </RoundResult>
      )}
    </div>
  );
};

export default ContrastSense;
