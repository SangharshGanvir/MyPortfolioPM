import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, StatBar } from './shared/ui';
import { useBest, useGameInput } from './shared/hooks';
import { circle, clamp, easeOut, hash01, lerp, line, pick, randInt, roundRect, shuffle, text, weighted } from './shared/utils';

const W = 800;
const H = 450;
const GROUND = 360;
const BAT_X = 150;
const STUMPS_X = 124;
const HIT_X = 180;
const RELEASE_X = 650;
const RELEASE_H = 128;
const TOTAL_BALLS = 12;
const WICKETS = 3;
const RUNUP = 1.3;

const DELIVERIES = [
  { name: 'Good length', speed: 700, bounceX: 330, arriveH: 40, w: 4 },
  { name: 'Full', speed: 690, bounceX: 235, arriveH: 26, w: 2 },
  { name: 'Yorker', speed: 740, bounceX: 186, arriveH: 6, w: 1.2, tight: 0.7 },
  { name: 'Bouncer', speed: 740, bounceX: 470, arriveH: 118, w: 1.2, bouncer: true },
  { name: 'Slower ball', speed: 470, bounceX: 320, arriveH: 36, w: 1.5 },
];

// Field map directions (radians, counter-clockwise from the right)
const REGIONS = { left: Math.PI * 0.83, straight: Math.PI / 2, right: Math.PI * 0.17 };
const MAP = { x: 690, y: 150, r: 82 };

function newMatch() {
  const m = { target: randInt(18, 28), runs: 0, wkts: 0, balls: 0, over: false, result: null, pending: null };
  nextBall(m);
  return m;
}

function nextBall(m) {
  const d = weighted(DELIVERIES);
  m.ball = {
    phase: 'runup', t: 0, d, onStumps: !d.bouncer && Math.random() < 0.72, swing: null, quality: null,
    hit: null, text: '', sub: '', color: '#fff', resultT: 0, bowled: false,
    fielders: shuffle(Object.keys(REGIONS)).slice(0, Math.random() < 0.5 ? 1 : 2),
  };
}

function ballHeight(d, x) {
  if (x >= d.bounceX) {
    const u = (x - d.bounceX) / (RELEASE_X - d.bounceX);
    return RELEASE_H * u * (0.75 + 0.25 * u);
  }
  if (x <= HIT_X) return d.arriveH;
  return d.arriveH * ((d.bounceX - x) / (d.bounceX - HIT_X));
}

const runsText = (r) => ['Dot ball', 'Single', 'Two runs', 'Three runs', 'FOUR!', '', 'SIX!'][r];

function resolveShot(b) {
  const guarded = b.fielders.includes(b.swing.dir);
  const q = b.quality;
  if (b.d.bouncer && (q === 'ok' || q === 'edge') && Math.random() < 0.5) return { out: true, text: 'Top edge… caught!' };
  if (q === 'perfect') {
    if (guarded && Math.random() < 0.4) return { out: true, text: 'Caught on the boundary!' };
    return { runs: 6, text: 'SIX!' };
  }
  if (q === 'good') {
    if (guarded) {
      const r = pick([1, 2, 2]);
      return { runs: r, text: `${runsText(r)} — fielded in the deep` };
    }
    return { runs: 4, text: 'FOUR!' };
  }
  if (q === 'ok') {
    const r = pick([0, 1, 1, 2, 2, 3]);
    return { runs: r, text: runsText(r) };
  }
  // edge
  if (Math.random() < 0.35) return { out: true, text: 'Edged… caught behind!' };
  const r = pick([0, 1, 4]);
  return { runs: r, text: r === 4 ? 'Edged… FOUR!' : runsText(r), edge: true };
}

function score(m, res) {
  const b = m.ball;
  m.balls++;
  if (res.out) m.wkts++;
  else m.runs += res.runs;
  b.text = res.text;
  b.color = res.out ? '#f87171' : res.runs >= 4 ? '#facc15' : '#fff';
  b.phase = 'result';
  b.resultT = 0;
}

function finishBall(m) {
  if (m.runs >= m.target) {
    m.over = true;
    m.result = { won: true, text: `You won with ${WICKETS - m.wkts} wicket${WICKETS - m.wkts === 1 ? '' : 's'} left!` };
  } else if (m.wkts >= WICKETS || m.balls >= TOTAL_BALLS) {
    m.over = true;
    const short = m.target - 1 - m.runs;
    m.result = short === 0
      ? { won: false, tie: true, text: "It's a tie!" }
      : { won: false, text: `Lost by ${short} run${short === 1 ? '' : 's'}` };
  } else {
    nextBall(m);
  }
}

function swingFromKeys(input) {
  if (input.consume('ArrowLeft', 'KeyA')) return 'left';
  if (input.consume('ArrowRight', 'KeyD')) return 'right';
  if (input.consume('Space', 'ArrowUp', 'KeyW')) return 'straight';
  return null;
}

function update(m, dt, input) {
  const b = m.ball;
  const swingKey = swingFromKeys(input) ?? m.pending;
  m.pending = null;
  if (m.over) return;
  b.t += dt;

  if (b.phase === 'runup') {
    if (b.t >= RUNUP) {
      b.phase = 'flight';
      b.t = 0;
    }
    return;
  }

  if (b.phase === 'flight') {
    const d = b.d;
    const tHit = (RELEASE_X - HIT_X) / d.speed;
    if (swingKey && !b.swing && b.t > 0.12) {
      b.swing = { t: b.t, dir: swingKey };
      const a = Math.abs(b.t - tHit);
      const w = d.tight ?? 1;
      b.quality = a <= 0.035 * w ? 'perfect' : a <= 0.07 * w ? 'good' : a <= 0.11 * w ? 'ok' : a <= 0.15 * w ? 'edge' : 'miss';
    }
    const x = RELEASE_X - d.speed * b.t;
    if (b.swing && b.quality !== 'miss' && b.t >= Math.max(b.swing.t, tHit)) {
      const res = resolveShot(b);
      const power = res.runs === 6 ? 1 : res.runs === 4 ? 0.9 : res.out && !res.edge ? 0.85 : 0.5;
      b.hit = {
        x0: Math.min(x, HIT_X), h0: ballHeight(d, Math.min(x, HIT_X)), t: 0, dir: b.swing.dir,
        vx: 380 + power * 520, vy: res.runs === 6 || (res.out && b.quality !== 'edge') ? 430 : res.runs === 4 ? 90 : 180,
        reach: res.runs === 6 ? 1.2 : res.runs === 4 ? 1.02 : res.out ? (b.quality === 'edge' ? 0.15 : 0.88) : 0.3 + (res.runs ?? 0) * 0.15,
        behind: b.quality === 'edge' && res.out,
      };
      score(m, res);
      return;
    }
    if (x <= STUMPS_X) {
      if (b.onStumps) {
        b.bowled = true;
        score(m, { out: true, text: 'BOWLED!' });
      } else {
        score(m, { runs: 0, text: b.d.bouncer ? (b.swing ? 'Swing and a miss' : 'Ducked under the bouncer') : b.swing ? 'Beaten! Dot ball' : 'Left alone · dot ball' });
      }
    }
    return;
  }

  // result
  b.resultT += dt;
  if (b.hit) b.hit.t += dt;
  if (b.resultT >= 1.9) finishBall(m);
}

// ---------- drawing ----------

function drawScene(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#60a5fa');
  sky.addColorStop(1, '#dbeafe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 240);
  // Stands
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 150, W, 90);
  for (let i = 0; i < 220; i++) {
    const x = hash01(i) * W;
    const y = 160 + hash01(i + 500) * 68;
    circle(ctx, x, y + Math.sin(time * 3 + i) * 0.8, 3, ['#f87171', '#fbbf24', '#60a5fa', '#e5e7eb', '#a78bfa'][i % 5]);
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 232, W, 8);
  // Outfield with mowing stripes
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#3f9d4a' : '#46a852';
    ctx.fillRect(i * 80, 240, 80, H - 240);
  }
  // Pitch strip
  ctx.fillStyle = '#d6b98c';
  ctx.fillRect(90, GROUND - 4, 620, 16);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  line(ctx, HIT_X - 10, GROUND - 4, HIT_X - 10, GROUND + 12);
  line(ctx, RELEASE_X + 10, GROUND - 4, RELEASE_X + 10, GROUND + 12);
}

function drawStumps(ctx, x, broken, t) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 3;
  [-5, 0, 5].forEach((o, i) => {
    const tilt = broken ? (i - 1) * Math.min(1, t * 4) * 0.6 - Math.min(1, t * 4) * 0.5 : 0;
    line(ctx, x + o, GROUND, x + o + Math.sin(tilt) * 48, GROUND - Math.cos(tilt) * 48);
  });
  ctx.strokeStyle = '#b45309';
  if (broken) {
    const k = Math.min(1, t * 2);
    line(ctx, x - 6 - k * 40, GROUND - 50 - k * 50, x - k * 40, GROUND - 52 - k * 60);
    line(ctx, x + k * 10, GROUND - 52 - k * 70, x + 6 + k * 12, GROUND - 50 - k * 55);
  } else {
    line(ctx, x - 6, GROUND - 49, x + 6, GROUND - 49);
  }
}

function drawBatter(ctx, b, time) {
  const x = BAT_X;
  const g = GROUND;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 9;
  line(ctx, x - 6, g - 48, x - 12, g - 2);
  line(ctx, x + 6, g - 48, x + 10, g - 2);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 17;
  line(ctx, x, g - 52, x + 2, g - 90);
  circle(ctx, x + 4, g - 106, 11, '#f1c27d');
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(x + 3, g - 108, 12, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  line(ctx, x + 10, g - 106, x + 16, g - 104);
  line(ctx, x + 10, g - 101, x + 16, g - 100);

  let ang = -2.35 + Math.sin(time * 3) * 0.04;
  if (b?.swing) {
    const p = clamp((b.t - b.swing.t) / 0.22, 0, 1);
    const end = b.swing.dir === 'left' ? 1.4 : b.swing.dir === 'right' ? 0.15 : 0.8;
    ang = lerp(-2.35, end, easeOut(p));
  }
  const hx = x + 10;
  const hy = g - 70;
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 6;
  line(ctx, x + 2, g - 86, hx, hy);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 5;
  line(ctx, hx, hy, hx + Math.cos(ang) * 14, hy + Math.sin(ang) * 14);
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = 9;
  line(ctx, hx + Math.cos(ang) * 14, hy + Math.sin(ang) * 14, hx + Math.cos(ang) * 60, hy + Math.sin(ang) * 60);
}

function drawBowler(ctx, b) {
  const runP = b.phase === 'runup' ? b.t / RUNUP : 1;
  const x = b.phase === 'runup' ? lerp(790, RELEASE_X + 22, runP) : RELEASE_X + 22 - Math.min(b.t, 0.4) * 50;
  const g = GROUND;
  const step = Math.sin(b.t * 16) * (b.phase === 'runup' ? 10 : 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  line(ctx, x, g - 48, x - 8 + step, g - 2);
  line(ctx, x, g - 48, x + 8 - step, g - 2);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 15;
  line(ctx, x, g - 50, x - 2, g - 88);
  circle(ctx, x - 3, g - 102, 10, '#c68642');
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  const armA = b.phase === 'runup' ? (runP > 0.8 ? -Math.PI / 2 - (runP - 0.8) * 10 : Math.sin(b.t * 16) * 0.8 + 0.6) : -Math.PI * 1.1 + Math.min(b.t, 0.3) * 5;
  line(ctx, x - 2, g - 84, x - 2 + Math.cos(armA) * 30, g - 84 + Math.sin(armA) * 30);
}

function drawMap(ctx, b) {
  const { x, y, r } = MAP;
  ctx.fillStyle = 'rgba(10, 30, 15, 0.75)';
  roundRect(ctx, x - r - 14, y - r - 30, r * 2 + 28, r + 44, 10);
  ctx.fill();
  text(ctx, 'FIELD', x, y - r - 17, { size: 11, color: '#bbf7d0', weight: 700 });
  ctx.fillStyle = '#2f855a';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  [Math.PI / 3, (2 * Math.PI) / 3].forEach((a) => line(ctx, x, y, x + Math.cos(a) * r, y - Math.sin(a) * r));
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, 0);
  ctx.stroke();
  for (const [name, a] of Object.entries(REGIONS)) {
    if (b.fielders.includes(name)) {
      circle(ctx, x + Math.cos(a) * r * 0.82, y - Math.sin(a) * r * 0.82, 5, '#f8fafc');
      ctx.strokeStyle = '#1e293b';
      ctx.stroke();
    }
  }
  circle(ctx, x, y, 4, '#fbbf24');
  if (b.hit) {
    const a = b.hit.behind ? -Math.PI / 2 : REGIONS[b.hit.dir];
    const p = Math.min(1, b.hit.t / 0.9) * b.hit.reach;
    circle(ctx, x + Math.cos(a) * r * p, y - Math.sin(a) * r * p, 4, '#ef4444');
  }
}

function draw(ctx, m, time) {
  const b = m.ball;
  drawScene(ctx, time);
  drawStumps(ctx, STUMPS_X, b.bowled, b.resultT);
  drawStumps(ctx, RELEASE_X + 46, false, 0);
  drawBatter(ctx, b, time);
  drawBowler(ctx, b);

  // Ball
  let bx = null;
  let bh = 0;
  if (b.hit) {
    const h = b.hit;
    bx = h.x0 + h.vx * h.t;
    bh = Math.max(0, h.h0 + h.vy * h.t - 300 * h.t * h.t);
    if (h.behind) bx = h.x0 - 300 * h.t;
  } else if (b.phase !== 'runup') {
    bx = RELEASE_X - b.d.speed * b.t;
    bh = ballHeight(b.d, bx);
    if (b.bowled) bx = Math.max(bx, STUMPS_X);
  }
  if (bx !== null && bx > -10 && bx < W + 10) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(bx, GROUND + 3, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, bx, GROUND - bh, 5, '#dc2626');
  }

  // Scoreboard
  ctx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  roundRect(ctx, 16, 14, 236, 92, 10);
  ctx.fill();
  text(ctx, `TARGET ${m.target}`, 30, 32, { size: 12, align: 'left', color: '#93c5fd', weight: 700 });
  text(ctx, `${m.runs}/${m.wkts}`, 30, 60, { size: 28, align: 'left', weight: 800 });
  const ballsLeft = TOTAL_BALLS - m.balls;
  text(ctx, `${ballsLeft} ball${ballsLeft === 1 ? '' : 's'} left`, 238, 52, { size: 13, align: 'right', color: '#e5e7eb' });
  text(ctx, `Need ${Math.max(0, m.target - m.runs)}`, 238, 72, { size: 13, align: 'right', color: '#fbbf24', weight: 700 });
  text(ctx, `Wickets left: ${WICKETS - m.wkts}`, 30, 90, { size: 12, align: 'left', color: '#9ca3af' });

  drawMap(ctx, b);

  if (b.phase !== 'runup') {
    text(ctx, b.d.name, RELEASE_X + 20, GROUND - 135, { size: 14, weight: 700, stroke: 'rgba(0,0,0,0.75)' });
  }
  if (b.phase === 'result') {
    text(ctx, b.text, 360, 200, { size: 34, weight: 800, color: b.color, stroke: 'rgba(0,0,0,0.75)' });
  }
  text(ctx, 'Swing: ← left · Space / ↑ straight · → right   (touch: tap left / middle / right)', W / 2, H - 16, {
    size: 12, color: 'rgba(255,255,255,0.85)', weight: 500,
  });
}

// ---------- component ----------

const Cricket = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [result, setResult] = useState(null);
  const [best, submitBest] = useBest('minigames.cricket.bestTotal');
  const [wins, setWins] = useState(0);
  const matchRef = useRef(null);

  const start = () => {
    matchRef.current = newMatch();
    setResult(null);
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    if (!matchRef.current) matchRef.current = newMatch();
    const m = matchRef.current;
    if (phase === 'playing') update(m, dt, input);
    draw(ctx, m, t);
    input.endFrame();
    if (m.over && !m.reported) {
      m.reported = true;
      submitBest(m.runs);
      if (m.result.won) setWins((w) => w + 1);
      setResult({ ...m.result, runs: m.runs, wkts: m.wkts, target: m.target });
      setPhase('over');
    }
  };

  const onPointer = (type, x) => {
    if (type !== 'down' || phase !== 'playing' || !matchRef.current) return;
    matchRef.current.pending = x < W / 3 ? 'left' : x > (2 * W) / 3 ? 'right' : 'straight';
  };

  return (
    <div>
      <StatBar stats={[['Best total', best ?? '–'], ['Matches won', wins]]} />
      <GameCanvas width={W} height={H} onFrame={onFrame} onPointer={onPointer}>
        {phase === 'menu' && (
          <Overlay
            title="Run Chase 🏏"
            subtitle={`Chase the target in ${TOTAL_BALLS / 6} overs with ${WICKETS} wickets. Time your swing as the ball reaches the bat and aim for gaps in the field (white dots are deep fielders).`}
          >
            <OverlayButton onClick={start}>Start chase</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && result && (
          <Overlay
            title={result.won ? 'Target chased! 🏆' : result.tie ? "It's a tie!" : 'Fell short'}
            subtitle={`${result.text} · You made ${result.runs}/${result.wkts} chasing ${result.target}.`}
          >
            <OverlayButton onClick={start}>New chase</OverlayButton>
          </Overlay>
        )}
      </GameCanvas>
    </div>
  );
};

export default Cricket;
