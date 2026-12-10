import { useEffect, useRef, useState } from 'react';
import { clamp, pick, randInt, shuffle } from '../shared/utils';
import { useBest } from '../shared/hooks';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { Artboard, RoundBar, RoundResult } from './ui';
import { avg } from './score';

const W = 480;
const H = 300;
const TOLERANCE = 12; // px of error that scores zero
const INK = '#111827';
const SOFT = '#d1d5db';
const BRAND = '#4f46e5';
const GHOST = { fill: 'none', stroke: '#16a34a', strokeWidth: 2 };

const away = (target, lo, hi, min, max) => clamp(target + (Math.random() < 0.5 ? -1 : 1) * randInt(lo, hi), min, max);

// Each task: one value the player adjusts by dragging along an axis.
const TASKS = [
  function centreH() {
    const cw = randInt(250, 380);
    const cx = Math.round((W - cw) / 2) + randInt(-20, 20);
    const bw = randInt(90, 150);
    const target = cx + (cw - bw) / 2;
    const min = cx + 4;
    const max = cx + cw - bw - 4;
    return {
      prompt: 'Centre the button horizontally in the card.',
      axis: 'x',
      min,
      max,
      v0: away(target, 22, 60, min, max),
      target,
      draw: (v) => (
        <>
          <rect x={cx} y={40} width={cw} height={220} rx={14} fill="#fff" stroke={SOFT} />
          <rect x={cx} y={40} width={cw} height={120} rx={14} fill="#e0e7ff" />
          <rect x={cx} y={146} width={cw} height={14} fill="#e0e7ff" />
          <rect x={v} y={190} width={bw} height={40} rx={8} fill={BRAND} />
        </>
      ),
      ghost: (t) => <rect x={t} y={190} width={bw} height={40} rx={8} {...GHOST} />,
    };
  },
  function centreV() {
    const bh = randInt(70, 130);
    const by = randInt(40, H - bh - 40);
    const lh = 20;
    const target = by + (bh - lh) / 2;
    return {
      prompt: 'Centre the label vertically in the bar.',
      axis: 'y',
      min: by + 2,
      max: by + bh - lh - 2,
      v0: away(target, 10, 26, by + 2, by + bh - lh - 2),
      target,
      draw: (v) => (
        <>
          <rect x={40} y={by} width={400} height={bh} rx={12} fill={INK} />
          <circle cx={74} cy={v + lh / 2} r={lh / 2} fill="#818cf8" />
          <rect x={96} y={v + 3} width={150} height={lh - 6} rx={4} fill="#f9fafb" />
          <rect x={360} y={v} width={56} height={lh} rx={10} fill="#374151" />
        </>
      ),
      ghost: (t) => <rect x={60} y={t} width={358} height={lh} rx={6} {...GHOST} />,
    };
  },
  function equalGaps() {
    const [w1, w2, w3] = [randInt(50, 110), randInt(50, 110), randInt(50, 110)];
    const left = 40;
    const right = 440;
    const target = (left + w1 + right - w3 - w2) / 2;
    const min = left + w1 + 6;
    const max = right - w3 - w2 - 6;
    return {
      prompt: 'Move the middle box so both gaps are equal.',
      axis: 'x',
      min,
      max,
      v0: away(target, 18, 45, min, max),
      target,
      draw: (v) => (
        <>
          <rect x={left} y={110} width={w1} height={80} rx={10} fill={SOFT} />
          <rect x={v} y={110} width={w2} height={80} rx={10} fill={BRAND} />
          <rect x={right - w3} y={110} width={w3} height={80} rx={10} fill={SOFT} />
        </>
      ),
      ghost: (t) => <rect x={t} y={110} width={w2} height={80} rx={10} {...GHOST} />,
    };
  },
  function matchMargin() {
    const x0 = 60;
    const cw = 360;
    const m = randInt(16, 44);
    const target = cw - 2 * m;
    return {
      prompt: 'Drag the text block’s right edge so the right margin matches the left one.',
      axis: 'x',
      min: 120,
      max: cw - m,
      v0: away(target, 16, 40, 120, cw - m),
      target,
      draw: (v) => (
        <>
          <rect x={x0} y={50} width={cw} height={200} rx={12} fill="#fff" stroke={SOFT} />
          <rect x={x0 + m} y={50 + m} width={v * 0.55} height={16} rx={4} fill={INK} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={x0 + m} y={50 + m + 32 + i * 18} width={i === 3 ? v * 0.7 : v} height={9} rx={4} fill={SOFT} />
          ))}
          <rect x={x0 + m} y={250 - m - 34} width={v} height={34} rx={8} fill={BRAND} />
        </>
      ),
      ghost: (t) => <rect x={x0 + m} y={50 + m} width={t} height={200 - 2 * m} {...GHOST} />,
    };
  },
  function sizeFromReference() {
    const goal = pick([40, 44, 48, 56]);
    return {
      prompt: `The avatar is 32 px tall. Make the button ${goal} px tall.`,
      axis: 'y',
      min: 20,
      max: 90,
      v0: away(goal, 10, 24, 20, 90),
      target: goal,
      draw: (v) => (
        <>
          <circle cx={110} cy={100} r={16} fill="#c7d2fe" />
          <circle cx={110} cy={95} r={6} fill="#6366f1" />
          <path d="M100 112 a10 9 0 0 1 20 0" fill="#6366f1" />
          <text x={110} y={140} textAnchor="middle" fontSize={11} fill="#6b7280">
            32 px
          </text>
          <rect x={200} y={84} width={180} height={v} rx={8} fill={BRAND} />
          <rect x={250} y={84 + v / 2 - 4} width={80} height={8} rx={4} fill="#e0e7ff" />
        </>
      ),
      ghost: (t) => <rect x={200} y={84} width={180} height={t} rx={8} {...GHOST} />,
    };
  },
  function aspectRatio() {
    const [label, ratio] = pick([
      ['16:9', 16 / 9],
      ['4:3', 4 / 3],
      ['3:2', 3 / 2],
    ]);
    const w = randInt(240, 340);
    const x = (W - w) / 2;
    const target = w / ratio;
    return {
      prompt: `Drag the bottom edge to make the image exactly ${label}.`,
      axis: 'y',
      min: 60,
      max: 270,
      v0: away(target, 18, 45, 60, 270),
      target,
      draw: (v) => (
        <>
          <rect x={x} y={15} width={w} height={v} rx={6} fill="#bae6fd" />
          <path d={`M${x} ${15 + v} L${x + w * 0.35} ${15 + v * 0.45} L${x + w * 0.6} ${15 + v * 0.75} L${x + w * 0.78} ${15 + v * 0.55} L${x + w} ${15 + v} Z`} fill="#0ea5e9" />
          <circle cx={x + w * 0.8} cy={15 + v * 0.25} r={Math.min(18, v * 0.12)} fill="#fde68a" />
        </>
      ),
      ghost: (t) => <rect x={x} y={15} width={w} height={t} rx={6} {...GHOST} />,
    };
  },
  function ruleOfThirds() {
    const top = randInt(20, 50);
    const h = randInt(210, H - top - 15);
    const target = top + h / 3;
    return {
      prompt: 'Place the horizon exactly on the upper third of the photo.',
      axis: 'y',
      min: top + 10,
      max: top + h - 10,
      v0: away(target, 18, 50, top + 10, top + h - 10),
      target,
      draw: (v) => (
        <>
          <rect x={70} y={top} width={340} height={h} fill="#93c5fd" />
          <rect x={70} y={v} width={340} height={top + h - v} fill="#15803d" />
          <circle cx={330} cy={Math.max(top + 14, v - 22)} r={12} fill="#fde047" />
        </>
      ),
      ghost: (t) => <line x1={70} x2={410} y1={t} y2={t} {...GHOST} />,
    };
  },
  function perfectCircle() {
    const rx = randInt(55, 95);
    return {
      prompt: 'Drag up or down to make the ellipse a perfect circle.',
      axis: 'y',
      min: 25,
      max: 140,
      v0: away(rx, 12, 30, 25, 140),
      target: rx,
      draw: (v) => <ellipse cx={W / 2} cy={H / 2} rx={rx} ry={v} fill={BRAND} />,
      ghost: (t) => <circle cx={W / 2} cy={H / 2} r={t} {...GHOST} />,
    };
  },
];

const PixelPrecision = () => {
  const [phase, setPhase] = useState('idle'); // idle | play | scored | done
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [task, setTask] = useState(null);
  const [v, setV] = useState(0);
  const [results, setResults] = useState([]);
  const [best, submitBest] = useBest('minigames.pixel.best');
  const svgRef = useRef(null);
  const drag = useRef(null);

  const load = (q, r) => {
    const t = q[r]();
    setTask(t);
    setV(t.v0);
    setRound(r);
    setPhase('play');
  };

  const start = () => {
    const q = shuffle(TASKS);
    setQueue(q);
    setResults([]);
    load(q, 0);
  };

  const submit = () => {
    if (phase !== 'play') return;
    const err = Math.abs(v - task.target);
    setResults((r) => [...r, { err, score: Math.max(0, Math.round(100 - (err * 100) / TOLERANCE)) }]);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= queue.length) {
      submitBest(avg(results.map((r) => r.score)));
      setPhase('done');
    } else load(queue, round + 1);
  };

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      const step = e.shiftKey ? 10 : 1;
      const keys = task.axis === 'x' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
      if (keys[e.key]) {
        e.preventDefault();
        setV((x) => clamp(x + keys[e.key] * step, task.min, task.max));
      } else if (e.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="📐"
        title="Pixel precision"
        lines={[
          `${TASKS.length} layout tasks to do by eye: centre it, even out the gaps, match the margin, hit the ratio.`,
          'Drag anywhere on the artboard to adjust. No rulers, no numbers.',
          'Fine-tune with the arrow keys (Shift = 10 px). Enter checks your answer.',
          `Scored by pixel error: every pixel off costs about ${Math.round(100 / TOLERANCE)} points.`,
        ]}
        onStart={start}
      >
        {best != null && <p className="text-sm text-gray-400 mb-5">Best average: {best} / 100</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const s = avg(results.map((r) => r.score));
    return (
      <ResultPanel
        headline="Pixel precision"
        value={`${s} / 100`}
        sub={`Average error ${(results.reduce((a, r) => a + r.err, 0) / results.length).toFixed(1)} px`}
        score={s}
        details={[...results.map((r, i) => [`Task ${i + 1}`, `${r.err.toFixed(1)} px off`]), ['Best average', best ?? s]]}
        onRetry={start}
      />
    );
  }

  const scored = phase === 'scored';
  const down = (e) => {
    if (scored) return;
    const r = svgRef.current.getBoundingClientRect();
    svgRef.current.setPointerCapture?.(e.pointerId);
    drag.current = { p0: task.axis === 'x' ? e.clientX : e.clientY, from: v, k: W / r.width };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const p = task.axis === 'x' ? e.clientX : e.clientY;
    setV(clamp(d.from + (p - d.p0) * d.k, task.min, task.max));
  };
  const up = () => {
    drag.current = null;
  };
  const last = results[results.length - 1];

  return (
    <div className="max-w-2xl mx-auto">
      <RoundBar round={round + 1} rounds={queue.length} total={avg(results.map((r) => r.score))} />
      <p className="text-center font-semibold mb-4">{task.prompt}</p>
      <Artboard style={{ background: '#f3f4f6' }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-none select-none"
          style={{ cursor: scored ? 'default' : task.axis === 'x' ? 'ew-resize' : 'ns-resize' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label={task.prompt}
        >
          {task.draw(v)}
          {scored && task.ghost(task.target)}
        </svg>
      </Artboard>
      {scored ? (
        <RoundResult score={last.score} onNext={next} last={round + 1 >= queue.length}>
          {last.err < 0.5 ? 'Spot on.' : `${last.err.toFixed(1)} px off.`} The green outline shows the exact answer.
        </RoundResult>
      ) : (
        <div className="text-center mt-5">
          <p className="text-sm text-gray-400 mb-3">Drag {task.axis === 'x' ? 'left or right' : 'up or down'} anywhere on the artboard.</p>
          <button type="button" onClick={submit} className="btn-primary">
            Check
          </button>
        </div>
      )}
    </div>
  );
};

export default PixelPrecision;
