import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, StatBar } from './shared/ui';
import { useGameInput } from './shared/hooks';
import { circle, clamp, hash01, lerp, line, pick, rand, roundRect, text, weighted } from './shared/utils';

const W = 800;
const H = 500;
const ZONE = { x: 340, y: 290, w: 120, h: 140 };
const RELEASE = { x: 400, y: 182 };
const INNINGS = 3;
const MAX_INNINGS = 5;
const WINDUP = 0.9;

const PITCHES = [
  { name: 'Fastball', dur: 0.6, bx: 0, drop: 0, w: 4 },
  { name: 'Changeup', dur: 0.88, bx: 0, drop: 30, w: 2 },
  { name: 'Curveball', dur: 0.8, bx: 55, drop: 55, w: 2 },
  { name: 'Slider', dur: 0.7, bx: -60, drop: 15, w: 2 },
];
const CPU_RUNS = [
  { r: 0, w: 45 }, { r: 1, w: 25 }, { r: 2, w: 15 }, { r: 3, w: 10 }, { r: 4, w: 5 },
];
const ORD = ['1st', '2nd', '3rd', '4th', '5th'];

const total = (arr) => arr.reduce((s, v) => s + (v ?? 0), 0);

function newGame() {
  const g = {
    inning: 1, line: { cpu: [], you: [] }, curRuns: 0, outs: 0, balls: 0, strikes: 0,
    bases: [false, false, false], phase: 'banner', phaseT: 2.2, pitch: null, swing: null,
    say: '', sayColor: '#fff', banner: '', aim: { x: ZONE.x + ZONE.w / 2, y: ZONE.y + ZONE.h / 2 },
    batAnim: 0, hitAnim: null, over: false, pending: false,
  };
  cpuHalf(g);
  return g;
}

function cpuHalf(g) {
  const runs = weighted(CPU_RUNS).r;
  g.line.cpu[g.inning - 1] = runs;
  g.banner = `Top of the ${ORD[g.inning - 1]}: CPU scores ${runs} run${runs === 1 ? '' : 's'}`;
  g.phase = 'banner';
  g.phaseT = 2.2;
}

function youRuns(g) {
  return total(g.line.you) + g.curRuns;
}

function startBottom(g) {
  // Home team doesn't need to bat if already ahead after the top of the final inning
  if (g.inning >= INNINGS && youRuns(g) > total(g.line.cpu)) return endGame(g);
  g.outs = 0;
  g.curRuns = 0;
  g.bases = [false, false, false];
  resetCount(g);
  g.phase = 'windup';
  g.phaseT = WINDUP;
}

function endHalf(g) {
  g.line.you[g.inning - 1] = g.curRuns;
  g.curRuns = 0;
  const you = total(g.line.you);
  const cpu = total(g.line.cpu);
  if (g.inning >= INNINGS && (you !== cpu || g.inning >= MAX_INNINGS)) return endGame(g);
  g.inning++;
  cpuHalf(g);
}

function endGame(g) {
  g.over = true;
  g.phase = 'done';
}

function resetCount(g) {
  g.balls = 0;
  g.strikes = 0;
}

function say(g, msg, color = '#fff') {
  g.say = msg;
  g.sayColor = color;
}

function advance(g, n) {
  let runs = 0;
  const nb = [false, false, false];
  for (let i = 2; i >= 0; i--) {
    if (!g.bases[i]) continue;
    if (i + n >= 3) runs++;
    else nb[i + n] = true;
  }
  if (n >= 4) runs++;
  else nb[n - 1] = true;
  g.bases = nb;
  return runs;
}

function walk(g) {
  // Runners only move when forced
  const [a, b, c] = g.bases;
  if (!a) g.bases = [true, b, c];
  else if (!b) g.bases = [true, true, c];
  else if (!c) g.bases = [true, true, true];
  else return 1;
  return 0;
}

function out(g, msg) {
  g.outs++;
  resetCount(g);
  say(g, g.outs >= 3 ? `${msg} — side retired` : msg, '#f87171');
}

function applyOutcome(g, o) {
  const scoreMsg = (r) => (r ? ` ${r} run${r > 1 ? 's' : ''} score!` : '');
  switch (o) {
    case 'strike':
      g.strikes++;
      if (g.strikes >= 3) out(g, 'Strike three!');
      else say(g, g.swing ? 'Swing and a miss' : 'Called strike');
      break;
    case 'ball':
      g.balls++;
      if (g.balls >= 4) {
        const r = walk(g);
        g.curRuns += r;
        resetCount(g);
        say(g, `Ball four — take your base.${scoreMsg(r)}`, '#93c5fd');
      } else say(g, 'Ball');
      break;
    case 'foul':
      if (g.strikes < 2) g.strikes++;
      say(g, 'Foul ball');
      break;
    case 'groundout':
      out(g, 'Ground out');
      break;
    case 'flyout':
      out(g, 'Fly out');
      break;
    case 'popout':
      out(g, 'Pop out');
      break;
    default: {
      const n = { single: 1, double: 2, triple: 3, homer: 4 }[o];
      const r = advance(g, n);
      g.curRuns += r;
      resetCount(g);
      const label = { single: 'Single!', double: 'Double!', triple: 'Triple!', homer: 'HOME RUN!' }[o];
      say(g, `${label}${scoreMsg(r)}`, n === 4 ? '#facc15' : '#4ade80');
    }
  }
}

function contactOutcome(q) {
  if (q > 0.86) return 'homer';
  if (q > 0.76) return Math.random() < 0.25 ? 'triple' : 'double';
  if (q > 0.6) return Math.random() < 0.35 ? 'double' : 'single';
  if (q > 0.42) return pick(['single', 'single', 'groundout', 'flyout']);
  if (q > 0.22) return pick(['foul', 'foul', 'groundout', 'popout']);
  return 'foul';
}

function startPitch(g) {
  const p = weighted(PITCHES);
  const inZone = Math.random() < 0.62;
  let T;
  if (inZone) {
    T = { x: rand(ZONE.x + 8, ZONE.x + ZONE.w - 8), y: rand(ZONE.y + 8, ZONE.y + ZONE.h - 8) };
  } else {
    do {
      T = { x: rand(ZONE.x - 70, ZONE.x + ZONE.w + 70), y: rand(ZONE.y - 55, ZONE.y + ZONE.h + 50) };
    } while (T.x > ZONE.x - 6 && T.x < ZONE.x + ZONE.w + 6 && T.y > ZONE.y - 6 && T.y < ZONE.y + ZONE.h + 6);
  }
  g.pitch = { type: p, T, A: { x: T.x - p.bx, y: T.y - p.drop }, t: 0, inZone, contact: null };
  g.swing = null;
  g.hitAnim = null;
  g.phase = 'pitch';
}

function pitchPos(p, t) {
  return {
    x: lerp(RELEASE.x, p.A.x, t) + p.type.bx * t * t,
    y: lerp(RELEASE.y, p.A.y, t) + p.type.drop * t * t,
  };
}

function update(g, dt, input) {
  const swingKey = input.consume('Space', 'Enter') || g.pending;
  g.pending = false;
  if (g.over) return;
  g.batAnim = Math.max(0, g.batAnim - dt);

  // Keyboard aiming
  const ax = (input.isDown('ArrowRight', 'KeyD') ? 1 : 0) - (input.isDown('ArrowLeft', 'KeyA') ? 1 : 0);
  const ay = (input.isDown('ArrowDown', 'KeyS') ? 1 : 0) - (input.isDown('ArrowUp', 'KeyW') ? 1 : 0);
  g.aim.x = clamp(g.aim.x + ax * 320 * dt, ZONE.x - 90, ZONE.x + ZONE.w + 90);
  g.aim.y = clamp(g.aim.y + ay * 320 * dt, ZONE.y - 80, ZONE.y + ZONE.h + 70);

  if (g.phase === 'banner') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) startBottom(g);
    return;
  }
  if (g.phase === 'windup') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) startPitch(g);
    return;
  }
  if (g.phase === 'pitch') {
    const p = g.pitch;
    p.t += dt / p.type.dur;
    if (swingKey && !g.swing && p.t > 0.35) {
      g.swing = { t: p.t, x: g.aim.x, y: g.aim.y };
      g.batAnim = 0.25;
      const timing = Math.abs(p.t - 1) * p.type.dur;
      const off = Math.hypot(g.aim.x - p.T.x, g.aim.y - p.T.y);
      if (timing < 0.12 && off < 48) {
        p.contact = contactOutcome(1 - 0.55 * (timing / 0.12) - 0.45 * (off / 48));
      }
    }
    const resolveAt = g.swing ? Math.max(1, g.swing.t) : 1.15;
    if (p.t >= resolveAt) {
      let o;
      if (p.contact) o = p.contact;
      else if (g.swing) o = 'strike';
      else o = p.inZone ? 'strike' : 'ball';
      if (p.contact) {
        const far = { homer: [rand(250, 550), 40], triple: [pick([120, 680]), 150], double: [pick([180, 620]), 170], single: [rand(260, 540), 215], flyout: [rand(250, 550), 150], popout: [rand(330, 470), 240], groundout: [rand(260, 540), 220], foul: [pick([20, 780]), rand(160, 260)] }[o];
        g.hitAnim = { from: { ...p.T }, to: { x: far[0], y: far[1] }, t: 0, o };
      }
      applyOutcome(g, o);
      g.phase = 'result';
      g.phaseT = p.contact ? 1.8 : 1.2;
    }
    return;
  }
  if (g.phase === 'result') {
    g.phaseT -= dt;
    if (g.hitAnim) g.hitAnim.t = Math.min(1, g.hitAnim.t + dt / 1.2);
    if (g.phaseT <= 0) {
      // Walk-off win in the final inning
      if (g.inning >= INNINGS && youRuns(g) > total(g.line.cpu)) {
        g.line.you[g.inning - 1] = g.curRuns;
        g.curRuns = 0;
        return endGame(g);
      }
      if (g.outs >= 3) return endHalf(g);
      g.phase = 'windup';
      g.phaseT = WINDUP;
    }
  }
}

// ---------- drawing ----------

function drawField(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, '#020617');
  sky.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 120);
  [120, 680].forEach((x) => {
    const glow = ctx.createRadialGradient(x, 30, 2, x, 30, 60);
    glow.addColorStop(0, 'rgba(255,255,230,0.9)');
    glow.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, 0, 120, 90);
  });
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 62, W, 50);
  for (let i = 0; i < 200; i++) {
    const x = hash01(i) * W;
    const y = 70 + hash01(i + 900) * 36;
    circle(ctx, x, y + Math.sin(time * 4 + i) * 0.6, 2.5, ['#fca5a5', '#fde68a', '#bfdbfe', '#e5e7eb'][i % 4]);
  }
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 112, W, 22);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 112, W, 3);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#15803d' : '#16a34a';
    ctx.fillRect(0, 134 + i * 31, W, 31);
  }
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(400, 205, 230, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.ellipse(400, 210, 150, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.ellipse(400, 196, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(400, 470, 260, 55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(375, 452);
  ctx.lineTo(425, 452);
  ctx.lineTo(425, 462);
  ctx.lineTo(400, 474);
  ctx.lineTo(375, 462);
  ctx.closePath();
  ctx.fill();
}

function drawPitcher(ctx, g) {
  const x = 400;
  const y = 194;
  const wind = g.phase === 'windup' ? 1 - g.phaseT / WINDUP : g.phase === 'pitch' ? 1 : 0;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 4;
  line(ctx, x, y - 12, x - 5, y);
  line(ctx, x, y - 12, x + 5 + (wind > 0.6 ? 6 : 0), y);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 7;
  line(ctx, x, y - 12, x, y - 28);
  circle(ctx, x, y - 34, 5, '#e0ac69');
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3;
  const a = -Math.PI / 2 - wind * Math.PI * 1.2;
  line(ctx, x, y - 26, x + Math.cos(a) * 13, y - 26 + Math.sin(a) * 13);
}

function drawBatter(ctx, g) {
  const swingP = g.batAnim > 0 ? 1 - g.batAnim / 0.25 : g.swing ? 1 : 0;
  ctx.globalAlpha = 0.9;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 22;
  line(ctx, 268, 470, 262, 380);
  line(ctx, 262, 380, 270, 300);
  circle(ctx, 274, 276, 22, '#1e3a8a');
  ctx.globalAlpha = 1;
  const a = lerp(-2.0, 0.2, swingP);
  const hx = 300;
  const hy = 330;
  ctx.strokeStyle = '#d6a75e';
  ctx.lineWidth = 11;
  line(ctx, hx, hy, hx + Math.cos(a) * 120, hy + Math.sin(a) * 120);
}

function drawBall(ctx, g) {
  const p = g.pitch;
  if (g.hitAnim) {
    const h = g.hitAnim;
    const x = lerp(h.from.x, h.to.x, h.t);
    const y = lerp(h.from.y, h.to.y, h.t) - Math.sin(h.t * Math.PI) * (h.o === 'groundout' ? 20 : 140);
    circle(ctx, x, y, lerp(12, 3, h.t), '#fff');
    return;
  }
  if (!p || g.phase !== 'pitch') return;
  const t = Math.min(p.t, 1.15);
  const pos = pitchPos(p, t);
  const r = 2.5 + 10 * t * t;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(pos.x, lerp(200, 465, t), r, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, pos.x, pos.y, r, '#fff');
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = Math.max(1, r / 6);
  ctx.beginPath();
  ctx.arc(pos.x - r * 0.9, pos.y, r * 0.7, -0.8, 0.8);
  ctx.stroke();
}

function drawHud(ctx, g) {
  // Line score
  const cols = Math.max(INNINGS, g.inning);
  const cw = 24;
  const bw = 70 + cols * cw + 34;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  roundRect(ctx, 14, 12, bw, 70, 8);
  ctx.fill();
  for (let i = 0; i < cols; i++) text(ctx, String(i + 1), 84 + i * cw, 26, { size: 11, color: '#94a3b8' });
  text(ctx, 'R', 84 + cols * cw + 4, 26, { size: 11, color: '#94a3b8', weight: 700 });
  [['CPU', g.line.cpu, '#fca5a5'], ['YOU', g.line.you, '#93c5fd']].forEach(([name, arr, color], row) => {
    const y = 46 + row * 22;
    text(ctx, name, 26, y, { size: 13, align: 'left', color, weight: 700 });
    for (let i = 0; i < cols; i++) {
      let v = arr[i];
      if (name === 'YOU' && i === g.inning - 1 && v === undefined && g.phase !== 'banner') v = g.curRuns;
      text(ctx, v === undefined ? '' : String(v), 84 + i * cw, y, { size: 13 });
    }
    const tot = total(arr) + (name === 'YOU' && g.line.you[g.inning - 1] === undefined ? g.curRuns : 0);
    text(ctx, String(tot), 84 + cols * cw + 4, y, { size: 13, weight: 800 });
  });

  // Count
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  roundRect(ctx, W - 150, 12, 136, 70, 8);
  ctx.fill();
  [['B', g.balls, 3, '#4ade80'], ['S', g.strikes, 2, '#facc15'], ['O', g.outs, 2, '#f87171']].forEach(([l, v, max, c], row) => {
    const y = 28 + row * 19;
    text(ctx, l, W - 134, y, { size: 12, color: '#94a3b8', weight: 700 });
    for (let i = 0; i < max; i++) circle(ctx, W - 110 + i * 18, y, 6, i < v ? c : 'rgba(255,255,255,0.15)');
  });

  // Bases
  const bx = W - 70;
  const by = H - 60;
  const base = (x, y, on) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = on ? '#facc15' : 'rgba(255,255,255,0.25)';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  };
  ctx.fillStyle = 'rgba(2, 6, 23, 0.7)';
  roundRect(ctx, bx - 46, by - 46, 92, 80, 8);
  ctx.fill();
  base(bx + 24, by, g.bases[0]);
  base(bx, by - 24, g.bases[1]);
  base(bx - 24, by, g.bases[2]);
  text(ctx, `Inning ${g.inning}`, bx, by + 24, { size: 11, color: '#cbd5e1' });
}

function draw(ctx, g, time) {
  drawField(ctx, time);
  drawPitcher(ctx, g);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
  ctx.setLineDash([]);
  drawBatter(ctx, g);
  drawBall(ctx, g);

  // Aim reticle
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  circle(ctx, g.aim.x, g.aim.y, 22);
  ctx.stroke();
  line(ctx, g.aim.x - 8, g.aim.y, g.aim.x + 8, g.aim.y);
  line(ctx, g.aim.x, g.aim.y - 8, g.aim.x, g.aim.y + 8);

  drawHud(ctx, g);

  if (g.phase === 'banner') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    roundRect(ctx, W / 2 - 230, 230, 460, 60, 10);
    ctx.fill();
    text(ctx, g.banner, W / 2, 260, { size: 18, weight: 700 });
  } else if (g.phase === 'result') {
    text(ctx, g.say, W / 2, 250, { size: 28, weight: 800, color: g.sayColor, stroke: 'rgba(0,0,0,0.7)' });
    if (g.pitch) text(ctx, g.pitch.type.name, W / 2, 282, { size: 14, color: '#e5e7eb', stroke: 'rgba(0,0,0,0.6)' });
  }
}

// ---------- component ----------

const Baseball = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [result, setResult] = useState(null);
  const [record, setRecord] = useState({ w: 0, l: 0 });
  const gameRef = useRef(null);

  const start = () => {
    gameRef.current = newGame();
    setResult(null);
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    if (!gameRef.current) gameRef.current = newGame();
    const g = gameRef.current;
    if (phase === 'playing') update(g, dt, input);
    draw(ctx, g, t);
    input.endFrame();
    if (g.over && !g.reported) {
      g.reported = true;
      const you = total(g.line.you);
      const cpu = total(g.line.cpu);
      setResult({ you, cpu });
      setRecord((r) => (you > cpu ? { ...r, w: r.w + 1 } : you < cpu ? { ...r, l: r.l + 1 } : r));
      setPhase('over');
    }
  };

  const onPointer = (type, x, y) => {
    const g = gameRef.current;
    if (!g || phase !== 'playing') return;
    g.aim.x = clamp(x, ZONE.x - 90, ZONE.x + ZONE.w + 90);
    g.aim.y = clamp(y, ZONE.y - 80, ZONE.y + ZONE.h + 70);
    if (type === 'down') g.pending = true;
  };

  return (
    <div>
      <StatBar stats={[['Wins', record.w], ['Losses', record.l]]} />
      <GameCanvas width={W} height={H} onFrame={onFrame} onPointer={onPointer}>
        {phase === 'menu' && (
          <Overlay
            title="Diamond Slugger ⚾"
            subtitle={`${INNINGS} innings against the CPU. Move the yellow reticle to where the ball will cross the plate and swing as it arrives. Lay off pitches outside the zone to draw walks.`}
          >
            <OverlayButton onClick={start}>Play ball</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && result && (
          <Overlay
            title={result.you > result.cpu ? 'You win! 🏆' : result.you < result.cpu ? 'CPU wins' : 'Tie game'}
            subtitle={`Final: You ${result.you} – ${result.cpu} CPU`}
          >
            <OverlayButton onClick={start}>Play again</OverlayButton>
          </Overlay>
        )}
      </GameCanvas>
    </div>
  );
};

export default Baseball;
