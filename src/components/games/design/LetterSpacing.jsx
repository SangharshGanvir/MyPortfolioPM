import { useEffect, useRef, useState } from 'react';
import { shuffle } from '../shared/utils';
import { useBestMap } from '../brain/common';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { Artboard, RoundBar, RoundResult } from './ui';
import { avg } from './score';

const SIZE = 100; // font size in artboard units
const PAD = 40;
const ROUNDS = 8;
const TOLERANCE = SIZE * 0.08; // mean error that scores zero

const FONTS = [
  { id: 'serif', label: 'Serif', family: 'Georgia, "Times New Roman", serif', weight: 400 },
  { id: 'sans', label: 'Sans bold', family: "'Inter Variable', Inter, system-ui, sans-serif", weight: 700 },
];

const WORDS = ['AVATAR', 'LAYOUT', 'Wavy', 'KERNING', 'Vortex', 'GRAVITY', 'Fjord', 'AWKWARD', 'TRAVEL', 'Yawning', 'PALETTE', 'Tycoon', 'VOYAGE', 'Wolf', 'ATLAS', 'Typeface', 'FLYWAY', 'Avenue'];

/** Glyph positions from the font's own metrics and kerning: the type designer's spacing. */
function layout(word, font) {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${font.weight} ${SIZE}px ${font.family}`;
  if ('fontKerning' in ctx) ctx.fontKerning = 'normal';
  const w = (s) => ctx.measureText(s).width;
  const chars = [...word];
  // Start of letter i = advance of the first i+1 letters (kerning included) minus letter i's own width
  const ideal = chars.map((ch, i) => w(chars.slice(0, i + 1).join('')) - w(ch));
  return { chars, ideal, advances: chars.map(w), width: w(word) };
}

/** Nudge each inner letter 3–9 units, without neighbours colliding (pair change ≤ 11 units). */
function scramble(ideal) {
  const n = ideal.length;
  for (;;) {
    const d = ideal.map((_, i) => (i === 0 || i === n - 1 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 6)));
    if (d.every((v, i) => i === 0 || Math.abs(v - d[i - 1]) <= 11)) return ideal.map((x, i) => x + d[i]);
  }
}

const roundScore = (pos, ideal) => {
  const errs = pos.slice(1, -1).map((x, i) => Math.abs(x - ideal[i + 1]));
  const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
  return Math.round(100 * Math.max(0, 1 - mean / TOLERANCE));
};

const LetterSpacing = () => {
  const [phase, setPhase] = useState('idle'); // idle | play | scored | done
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(null);
  const [pos, setPos] = useState([]);
  const [sel, setSel] = useState(1);
  const [scores, setScores] = useState([]);
  const [bests, submitBest] = useBestMap('minigames.kerning.best', { lowerIsBetter: false });
  const svgRef = useRef(null);
  const drag = useRef(null);

  const load = (q, r) => {
    const item = q[r];
    const l = layout(item.word, item.font);
    setCur({ ...item, ...l });
    setPos(scramble(l.ideal));
    setSel(1);
    setRound(r);
    setPhase('play');
  };

  const start = async () => {
    // Make sure the web font is ready before measuring it
    try {
      await document.fonts?.load(`700 ${SIZE}px 'Inter Variable'`);
    } catch {
      /* fall back to whatever is available */
    }
    const q = shuffle(WORDS)
      .slice(0, ROUNDS)
      .map((word, i) => ({ word, font: FONTS[i % 2] }));
    setQueue(q);
    setScores([]);
    load(q, 0);
  };

  const submit = () => {
    if (phase !== 'play') return;
    setScores((s) => [...s, roundScore(pos, cur.ideal)]);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= ROUNDS) {
      submitBest('all', avg(scores));
      setPhase('done');
    } else load(queue, round + 1);
  };

  const nudge = (i, dx) => setPos((p) => p.map((x, k) => (k === i ? x + dx : x)));

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        nudge(sel, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
      } else if (e.key === 'Tab' && cur) {
        e.preventDefault();
        const n = cur.chars.length - 2;
        setSel((s) => ((s - 1 + (e.shiftKey ? n - 1 : 1)) % n) + 1);
      } else if (e.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🔠"
        title="Letter spacing"
        lines={[
          `${ROUNDS} words whose letters have been knocked out of place. Drag the inner letters until the spacing looks even.`,
          'Judge the space between letters by area, not by measuring the gap: round and diagonal letters need to sit closer.',
          'The first and last letters are fixed. Your answer is compared with the type designer’s own spacing.',
          'Fine-tune: click a letter, then ← → (Shift for bigger steps). Tab picks the next letter, Enter submits.',
        ]}
        onStart={start}
      >
        {bests.all != null && <p className="text-sm text-gray-400 mb-5">Best average: {bests.all} / 100</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const score = avg(scores);
    return (
      <ResultPanel
        headline="Letter spacing"
        value={`${score} / 100`}
        score={score}
        details={[...scores.map((s, i) => [queue[i].word, s]), ['Best average', bests.all ?? score]]}
        onRetry={start}
      />
    );
  }

  const vbW = cur.width + PAD * 2;
  const vbH = SIZE * 1.45;
  const base = SIZE * 1.05;
  const scored = phase === 'scored';

  const down = (e, i) => {
    if (scored) return;
    const r = svgRef.current.getBoundingClientRect();
    svgRef.current.setPointerCapture?.(e.pointerId);
    drag.current = { i, x0: e.clientX, from: pos[i], k: vbW / r.width };
    setSel(i);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    setPos((p) => p.map((x, k) => (k === d.i ? d.from + (e.clientX - d.x0) * d.k : x)));
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <div>
      <RoundBar round={round + 1} rounds={ROUNDS} total={avg(scores)}>
        <span className="text-xs text-gray-400 self-center">{cur.font.label}</span>
      </RoundBar>
      <Artboard>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="block w-full touch-none select-none"
          style={{ maxHeight: 260 }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label={`The word ${cur.word}, with movable letters`}
        >
          {cur.chars.map((ch, i) => {
            const fixed = i === 0 || i === cur.chars.length - 1;
            return (
              <g key={i} onPointerDown={fixed ? undefined : (e) => down(e, i)} style={{ cursor: fixed || scored ? 'default' : 'ew-resize' }}>
                {!fixed && <rect x={PAD + pos[i]} y={0} width={cur.advances[i]} height={vbH} fill="transparent" />}
                <text x={PAD + pos[i]} y={base} fontFamily={cur.font.family} fontWeight={cur.font.weight} fontSize={SIZE} fill="#111827">
                  {ch}
                </text>
                {!fixed && !scored && sel === i && (
                  <path d={`M ${PAD + pos[i] + cur.advances[i] / 2 - 6} ${vbH - 8} l 6 -9 l 6 9 z`} fill="#135bec" />
                )}
              </g>
            );
          })}
          {scored &&
            cur.chars.map((ch, i) => (
              <text
                key={`ideal-${i}`}
                x={PAD + cur.ideal[i]}
                y={base}
                fontFamily={cur.font.family}
                fontWeight={cur.font.weight}
                fontSize={SIZE}
                fill="none"
                stroke="#135bec"
                strokeWidth={1.75}
                pointerEvents="none"
              >
                {ch}
              </text>
            ))}
        </svg>
      </Artboard>
      {scored ? (
        <RoundResult score={scores[scores.length - 1]} onNext={next} last={round + 1 >= ROUNDS}>
          The blue outlines show the font’s own spacing. Where your letters sit apart from them, the gap was too tight or too loose.
        </RoundResult>
      ) : (
        <div className="text-center mt-5">
          <p className="text-sm text-gray-400 mb-3">Drag letters sideways. Squint: every gap should hold the same amount of white.</p>
          <button type="button" onClick={submit} className="btn-primary">
            Check spacing
          </button>
        </div>
      )}
    </div>
  );
};

export default LetterSpacing;
