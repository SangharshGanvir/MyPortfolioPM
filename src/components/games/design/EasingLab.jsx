import { useRef, useState } from 'react';
import { clamp, shuffle } from '../shared/utils';
import { useBest } from '../shared/hooks';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { RoundBar, RoundResult } from './ui';
import { avg } from './score';

const ROUNDS = 6;
const DURATION = 2.2; // seconds per loop (60% moving, 40% resting)

const CURVES = [
  ['ease', [0.25, 0.1, 0.25, 1]],
  ['ease-in', [0.42, 0, 1, 1]],
  ['ease-out', [0, 0, 0.58, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
  ['Standard', [0.4, 0, 0.2, 1]],
  ['Decelerate', [0, 0, 0.2, 1]],
  ['Accelerate', [0.4, 0, 1, 1]],
  ['Back out (overshoot)', [0.34, 1.56, 0.64, 1]],
  ['Anticipate', [0.36, 0, 0.66, -0.56]],
  ['Expo out', [0.16, 1, 0.3, 1]],
  ['Quint in-out', [0.83, 0, 0.17, 1]],
  ['Sine in', [0.12, 0, 0.39, 0]],
  ['Linear', [0, 0, 1, 1]],
];

// ---- cubic-bezier maths (P0 = 0,0 and P3 = 1,1) ----
const bez = (a, b, t) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
function yAtX([x1, y1, x2, y2], x) {
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 40; i++) {
    const v = bez(x1, x2, t);
    if (Math.abs(v - x) < 1e-6) break;
    if (v < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return bez(y1, y2, t);
}
const curveError = (a, b) => {
  let sum = 0;
  const n = 60;
  for (let i = 0; i <= n; i++) sum += Math.abs(yAtX(a, i / n) - yAtX(b, i / n));
  return sum / (n + 1);
};
const fmt = (c) => `cubic-bezier(${c.map((v) => v.toFixed(2)).join(', ')})`;

// ---- editor geometry ----
const S = 200; // size of the 0–1 square
const M = 30; // margin
const Y_MIN = -0.6;
const Y_MAX = 1.6;
const VB_W = S + M * 2;
const VB_H = (Y_MAX - Y_MIN) * S + M * 2;
const px = (x) => M + x * S;
const py = (y) => M + (Y_MAX - y) * S;

const curvePath = (c) => `M ${px(0)} ${py(0)} C ${px(c[0])} ${py(c[1])}, ${px(c[2])} ${py(c[3])}, ${px(1)} ${py(1)}`;

const Track = ({ label, curve, cycle }) => (
  <div className="mb-4">
    <p className="text-xs text-gray-400 mb-1.5">{label}</p>
    <div className="relative h-10 rounded-full" style={{ background: 'rgba(128,128,128,0.15)' }}>
      <span
        key={cycle}
        className="absolute top-1 w-8 h-8 rounded-full"
        style={{
          background: label === 'Target' ? '#f59e0b' : '#135bec',
          animation: `easing-run ${DURATION}s infinite`,
          animationTimingFunction: fmt(curve),
        }}
      />
    </div>
  </div>
);

const EasingLab = () => {
  const [phase, setPhase] = useState('idle');
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [mine, setMine] = useState([0.5, 0.5, 0.5, 0.5]);
  const [results, setResults] = useState([]);
  const [cycle, setCycle] = useState(0);
  const [best, submitBest] = useBest('minigames.easing.best');
  const svgRef = useRef(null);
  const drag = useRef(null);

  const load = (r) => {
    setMine([0.33, 0.33, 0.67, 0.67]); // starts linear
    setRound(r);
    setCycle((c) => c + 1);
    setPhase('play');
  };

  const start = () => {
    setQueue(shuffle(CURVES).slice(0, ROUNDS));
    setResults([]);
    load(0);
  };

  const target = queue[round];

  const submit = () => {
    const err = curveError(mine, target[1]);
    setResults((r) => [...r, { err, score: Math.max(0, Math.round(100 * (1 - err / 0.12))), name: target[0] }]);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= ROUNDS) {
      submitBest(avg(results.map((r) => r.score)));
      setPhase('done');
    } else load(round + 1);
  };

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="〰️"
        title="Easing lab"
        lines={[
          `${ROUNDS} motion curves. Watch the orange dot, then shape your curve until the blue dot moves the same way.`,
          'Drag the two handles of the cubic-bezier curve. Handles can go above 1 or below 0 for overshoot and anticipation.',
          'Look for where the dot speeds up, slows down, overshoots or pulls back.',
          'You get the real CSS value after each round.',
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
        headline="Easing lab"
        value={`${s} / 100`}
        score={s}
        details={[...results.map((r) => [r.name, r.score]), ['Best average', best ?? s]]}
        onRetry={start}
      />
    );
  }

  const scored = phase === 'scored';
  const last = results[results.length - 1];

  const down = (e, h) => {
    if (scored) return;
    e.stopPropagation();
    svgRef.current.setPointerCapture?.(e.pointerId);
    drag.current = h;
  };
  const move = (e) => {
    if (drag.current == null) return;
    const r = svgRef.current.getBoundingClientRect();
    const k = VB_W / r.width;
    const x = clamp(((e.clientX - r.left) * k - M) / S, 0, 1);
    const y = clamp(Y_MAX - ((e.clientY - r.top) * k - M) / S, Y_MIN, Y_MAX);
    const i = drag.current * 2;
    setMine((c) => c.map((v, j) => (j === i ? Math.round(x * 100) / 100 : j === i + 1 ? Math.round(y * 100) / 100 : v)));
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <div>
      <style>{`@keyframes easing-run { 0% { left: 4px; } 60%, 100% { left: calc(100% - 36px); } }`}</style>
      <RoundBar round={round + 1} rounds={ROUNDS} total={avg(results.map((r) => r.score))} />
      <div className="grid md:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
        <div className="pt-2">
          <Track label="Target" curve={target[1]} cycle={cycle} />
          <Track label="Yours" curve={mine} cycle={cycle} />
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <button type="button" onClick={() => setCycle((c) => c + 1)} className="btn-secondary !py-1.5 !px-3 text-sm">
              Replay both
            </button>
            <code className="text-sm text-gray-400">{fmt(mine)}</code>
          </div>
          {scored ? (
            <RoundResult score={last.score} onNext={next} last={round + 1 >= ROUNDS}>
              It was <strong>{target[0]}</strong>: <code>{fmt(target[1])}</code>. The orange curve in the editor shows its shape.
            </RoundResult>
          ) : (
            <button type="button" onClick={submit} className="btn-primary">
              Compare curves
            </button>
          )}
        </div>
        <div className="rounded-xl mx-auto w-full max-w-[280px]" style={{ background: '#111827', boxShadow: '0 0 0 1px rgba(128,128,128,0.25)' }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="block w-full touch-none select-none"
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            role="img"
            aria-label={`Curve editor, currently ${fmt(mine)}`}
          >
            <rect x={px(0)} y={py(1)} width={S} height={S} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.15)" />
            <text x={px(0)} y={py(0) + 18} fontSize="11" fill="#9ca3af">
              time →
            </text>
            <text x={px(0) - 6} y={py(1) + 4} fontSize="11" fill="#9ca3af" textAnchor="end">
              1
            </text>
            <text x={px(0) - 6} y={py(0) + 4} fontSize="11" fill="#9ca3af" textAnchor="end">
              0
            </text>
            {scored && <path d={curvePath(target[1])} fill="none" stroke="#f59e0b" strokeWidth="3" />}
            <line x1={px(0)} y1={py(0)} x2={px(mine[0])} y2={py(mine[1])} stroke="#9ca3af" strokeWidth="1.5" />
            <line x1={px(1)} y1={py(1)} x2={px(mine[2])} y2={py(mine[3])} stroke="#9ca3af" strokeWidth="1.5" />
            <path d={curvePath(mine)} fill="none" stroke="#60a5fa" strokeWidth="3" />
            {[0, 1].map((h) => (
              <g key={h} onPointerDown={(e) => down(e, h)} style={{ cursor: scored ? 'default' : 'grab' }}>
                <circle cx={px(mine[h * 2])} cy={py(mine[h * 2 + 1])} r="18" fill="transparent" />
                <circle cx={px(mine[h * 2])} cy={py(mine[h * 2 + 1])} r="8" fill="#fff" stroke="#135bec" strokeWidth="3" />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
};

export default EasingLab;
