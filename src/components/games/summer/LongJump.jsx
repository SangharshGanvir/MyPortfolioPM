import { useRef } from 'react';
import { GameCanvas, TouchControls } from '../shared/ui';
import { useGameInput } from '../shared/hooks';
import { clamp, rand, text } from '../shared/utils';
import {
  cadenceRate,
  cadenceTap,
  createCadence,
  distMark,
  fmtDist,
  fmtWind,
  levelLabel,
  lookOf,
  makeField,
  rollWind,
  sfxThud,
  unlockAudio,
  useEventSession,
} from './common';
import { ATTEMPTS, bestMark, fieldResults, leaderAfter, makeRivalSeries, seriesText } from './field';
import { banner, STAND, drawAthlete, drawStadium, hipHeight, lerpPose, meter, panel, runPose } from './render';
import { ResultsTable, SessionBar, StageOverlay } from './ui';

const W = 800;
const H = 450;
const PX = 40;
const GY = 352; // runway surface
const CAM = 260;
const RUNUP = 40;
const PIT = [1, 10];
const G = 9.81;
const sx = (wx, camX) => (wx - camX) * PX + CAM;

const VCAP = 11.0;
const K = 1.06;
const TAU = 1.05;
const RANGES = { club: [6.3, 7.15], national: [7.5, 8.05], world: [8.0, 8.45] };
const WR = 8.95;

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const JUMP = ['Space', 'ArrowUp', 'KeyW'];

const TAKEOFF = { lean: 0.05, thigh: [-0.15, 1.45], knee: [0.08, 1.55], arm: [2.1, -0.6], elbow: [0.4, 0.9] };
const HANG = { lean: -0.12, thigh: [0.05, -0.2], knee: [1.3, 1.1], arm: [2.85, 2.6], elbow: [0.2, 0.25] };
const LANDING = { lean: 0.62, thigh: [1.5, 1.45], knee: [0.12, 0.18], arm: [1.55, 1.35], elbow: [0.15, 0.15] };
const SIT = { lean: 0.35, thigh: [1.5, 1.45], knee: [0.15, 0.2], arm: [1.2, 1.0], elbow: [0.3, 0.3] };

const INFO = {
  title: 'Long jump',
  record: `World record ${WR.toFixed(2)} m`,
  startLabel: 'Enter the runway',
  againLabel: 'Jump again',
  howTo: [
    'Three attempts; your best counts. Rivals jump in the same rounds.',
    'Alternate ← and → (or A and D) down the 40 m runway to build speed.',
    'Press Space or ↑ to take off. Your toe must not pass the front edge of the white board.',
    'Keep holding to raise your take-off angle, then let go. Real jumpers leave the board at about 18–24°.',
  ],
};

/** Take-off: real jumpers can't produce much more than ~3.5 m/s of vertical speed. */
function launch(v, deg) {
  const th = (deg * Math.PI) / 180;
  const vyWant = v * Math.sin(th);
  const vy = vyWant <= 3.5 ? vyWant : 3.5 + (vyWant - 3.5) * 0.25;
  const vx = v * Math.cos(th) * 0.94 - 0.4 * Math.max(0, vyWant - 3.5);
  return { vx: Math.max(vx, 1), vy };
}

function newAttempt(g) {
  g.phase = 'ready';
  g.t = 0;
  g.wind = rollWind();
  g.cad = createCadence();
  g.p = { x: -RUNUP, v: 0, ph: 0, y: 0, vx: 0, vy: 0, angle: 0, takeoffX: null, landX: null, foul: false, slide: 0 };
  g.camX = -RUNUP;
  g.sand = [];
}

function say(g, msg, color = '#fff', time = 1.6) {
  g.msg = { text: msg, color };
  g.msgT = time;
}

function flag(ctx, x, color, label) {
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(x - 1, GY - 58, 2, 40);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 1, GY - 58);
  ctx.lineTo(x + 22, GY - 52);
  ctx.lineTo(x + 1, GY - 46);
  ctx.fill();
  text(ctx, label, x + 2, GY - 66, { size: 10, weight: 700, color, stroke: 'rgba(0,0,0,0.55)' });
}

const LongJump = ({ championship }) => {
  const input = useGameInput();
  const session = useEventSession('longjump', { lowerIsBetter: false, championship });
  const game = useRef(null);

  const start = () => {
    unlockAudio();
    input.clear();
    const { player, rivals } = makeField(session.nation, 7);
    const g = {
      player,
      rivals: makeRivalSeries(rivals, RANGES[session.level], { spread: [-0.32, 0.03] }),
      attempts: [],
      round: 0,
      reported: false,
    };
    newAttempt(g);
    game.current = g;
    session.setRows(null);
    session.setStage('live');
  };

  const report = (g) => {
    if (g.reported) return;
    g.reported = true;
    g.phase = 'over';
    const { rows, legalBest } = fieldResults({
      player: g.player,
      attempts: g.attempts,
      rivals: g.rivals,
      best: session.best,
      wr: WR,
    });
    if (legalBest != null) session.submitBest(legalBest);
    session.setRows(rows);
    session.setStage('done');
  };

  const finishAttempt = (g, result) => {
    g.attempts.push(result);
    g.phase = 'landed';
    g.t = 0;
  };

  const update = (g, dt) => {
    g.t += dt;
    g.msgT = Math.max(0, (g.msgT ?? 0) - dt);
    const p = g.p;
    const left = input.consume(...LEFT);
    const right = input.consume(...RIGHT);
    const jump = input.consume(...JUMP);

    if (g.phase === 'ready') {
      if (left || right) {
        g.phase = 'run';
        g.t = 0;
        cadenceTap(g.cad, left ? 'L' : 'R', g.t);
      }
      return;
    }

    if (g.phase === 'run') {
      if (left) cadenceTap(g.cad, 'L', g.t);
      if (right) cadenceTap(g.cad, 'R', g.t);
      const vT = Math.min(VCAP, cadenceRate(g.cad, g.t) * K) * (1 + 0.005 * g.wind);
      p.v += ((vT - p.v) * dt) / (vT > p.v ? TAU : 0.7);
      p.x += p.v * dt;
      p.ph += (dt * Math.PI * p.v) / (0.9 + 0.13 * p.v);
      g.camX = Math.min(p.x, -2.5);
      if (jump) {
        p.takeoffX = p.x;
        p.foul = p.x > 0;
        p.angle = 0;
        g.phase = 'angle';
        g.t = 0;
      } else if (p.x > 0.4) {
        p.foul = true;
        p.runThrough = true;
        say(g, 'Ran through: no jump', '#f87171', 2.2);
        finishAttempt(g, { foul: true });
      }
      return;
    }

    if (g.phase === 'angle') {
      p.angle = Math.min(50, p.angle + 52 * dt);
      if (!input.isDown(...JUMP) || p.angle >= 50) {
        const { vx, vy } = launch(p.v, p.angle);
        p.vx = vx;
        p.vy = vy;
        p.y = 1.15;
        p.x = p.takeoffX + 0.3;
        p.flightT = 0;
        p.flightDur = (vy + Math.sqrt(vy * vy + 2 * G * 0.65)) / G;
        g.phase = 'flight';
        g.t = 0;
      }
      return;
    }

    if (g.phase === 'flight') {
      p.flightT += dt;
      p.x += p.vx * dt;
      p.vy -= G * dt;
      p.y += p.vy * dt;
      g.camX = Math.min(p.x, -2.5);
      if (p.y <= 0.5 && p.vy < 0) {
        p.landX = p.x + 0.25;
        sfxThud();
        for (let i = 0; i < 26; i++) {
          g.sand.push({ x: p.landX + rand(-0.4, 0.3), y: 0.05, vx: rand(-1.5, 2.5), vy: rand(1, 3.2), life: rand(0.5, 0.9) });
        }
        const inPit = p.landX >= PIT[0];
        if (p.foul) {
          say(g, 'Foul: over the board', '#f87171', 2.4);
          finishAttempt(g, { foul: true });
        } else if (!inPit) {
          say(g, 'Landed short of the pit', '#f87171', 2.4);
          finishAttempt(g, { foul: true });
        } else {
          const mark = distMark(p.landX);
          const windy = g.wind > 2.0;
          say(g, `${fmtDist(mark)}${windy ? '  (wind-assisted)' : ''}`, '#fde047', 2.6);
          finishAttempt(g, { mark, windy });
        }
      }
      return;
    }

    if (g.phase === 'landed') {
      if (p.landX != null) p.slide = Math.min(0.35, p.slide + dt * 1.2);
      else p.v = Math.max(0, p.v - dt * 9);
      if (p.landX == null) p.x += p.v * dt;
      if (g.t > 2.8) {
        g.round++;
        if (g.round >= ATTEMPTS) report(g);
        else newAttempt(g);
      }
    }
  };

  const drawScene = (ctx, g) => {
    const camX = g?.camX ?? -RUNUP;
    drawStadium(ctx, W, camX * PX);
    ctx.fillStyle = '#3f8a3a';
    ctx.fillRect(0, 236, W, H - 236);
    for (let m = Math.floor((camX - 8) / 4) * 4; m < camX + 18; m += 4) {
      if ((((m / 4) % 2) + 2) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(sx(m, camX), 236, 4 * PX, H - 236);
      }
    }
    // Runway
    const r0 = sx(-RUNUP - 6, camX);
    const r1 = sx(PIT[0], camX);
    ctx.fillStyle = '#b8472d';
    ctx.fillRect(r0, GY - 14, r1 - r0, 28);
    ctx.fillStyle = '#ececec';
    ctx.fillRect(r0, GY - 15, r1 - r0, 2);
    ctx.fillRect(r0, GY + 13, r1 - r0, 2);
    // Distance from the board, painted beside the runway
    for (let m = 5; m <= RUNUP; m += 5) {
      const x = sx(-m, camX);
      if (x < -20 || x > W + 20) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(x, GY + 13, 2, 8);
      text(ctx, `${m}`, x, GY + 30, { size: 10, color: 'rgba(255,255,255,0.75)' });
    }
    // Sand pit
    const p0 = sx(PIT[0], camX);
    const p1 = sx(PIT[1], camX);
    ctx.fillStyle = '#7c6a4c';
    ctx.fillRect(p0 - 4, GY - 20, p1 - p0 + 8, 40);
    ctx.fillStyle = '#dcc48c';
    ctx.fillRect(p0, GY - 17, p1 - p0, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 40; i++) ctx.fillRect(p0 + ((i * 53) % (p1 - p0)), GY - 15 + ((i * 17) % 30), 12, 2);
    // Take-off board and plasticine indicator
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(sx(-0.2, camX), GY - 14, 0.2 * PX, 28);
    ctx.fillStyle = '#a3a3a3';
    ctx.fillRect(sx(0, camX), GY - 14, 0.1 * PX, 28);
    // Distance markers in the pit
    for (let m = 6; m <= 9; m++) {
      const x = sx(m, camX);
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(x - 9, GY - 32, 18, 12);
      text(ctx, `${m}`, x, GY - 25, { size: 10, color: '#111', weight: 800 });
    }
    flag(ctx, sx(WR, camX), '#ef4444', 'WR');
    if (session.best != null) flag(ctx, sx(session.best, camX), '#38bdf8', 'PB');
    if (g) {
      const lead = leaderAfter(g.rivals, g.round);
      if (lead) flag(ctx, sx(lead.mark, camX), '#facc15', lead.nation.code);
      // Marks in the sand from this competition
      for (const a of g.attempts) {
        if (a.foul) continue;
        ctx.fillStyle = 'rgba(90,70,40,0.45)';
        ctx.beginPath();
        ctx.ellipse(sx(a.mark, camX), GY + 2, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const athletePose = (g) => {
    const p = g.p;
    if (g.phase === 'ready') return STAND;
    if (g.phase === 'run' || (g.phase === 'landed' && p.landX == null)) {
      const amp = clamp(p.v / 7, 0.4, 1);
      return runPose(p.ph, 0.12 + (p.v < 3 ? 0.2 : 0), amp);
    }
    if (g.phase === 'angle') return TAKEOFF;
    if (g.phase === 'flight') {
      const f = clamp(p.flightT / p.flightDur, 0, 1);
      const pose = f < 0.35 ? lerpPose(TAKEOFF, HANG, f / 0.35) : f < 0.75 ? lerpPose(HANG, LANDING, (f - 0.35) / 0.4) : LANDING;
      return { ...pose, air: Math.max(0, p.y - hipHeight(pose)) };
    }
    return lerpPose(LANDING, SIT, clamp(g.t * 3, 0, 1));
  };

  const draw = (ctx, g) => {
    drawScene(ctx, g);
    if (!g) {
      drawAthlete(ctx, sx(-RUNUP, -RUNUP), GY, PX, STAND, { kit: '#ff8f1f', trim: '#0b7a3b', skin: '#c68642' });
      return;
    }
    const p = g.p;
    const look = lookOf(g.player);
    const camX = g.camX;
    const ax = g.phase === 'landed' && p.landX != null ? p.landX - 0.25 + p.slide : g.phase === 'angle' ? p.takeoffX : p.x;
    drawAthlete(ctx, sx(ax, camX), GY, PX, athletePose(g), look);

    // Sand spray
    for (const s of g.sand) {
      ctx.fillStyle = `rgba(214,190,140,${clamp(s.life, 0, 1)})`;
      ctx.fillRect(sx(s.x, camX), GY - s.y * PX, 3, 3);
    }

    // Take-off angle gauge
    if (g.phase === 'angle') {
      const cx = sx(p.takeoffX, camX);
      const cy = GY;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, -((50 * Math.PI) / 180), 0);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let d = 10; d <= 40; d += 10) {
        const a = (-d * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
        ctx.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
        ctx.stroke();
        text(ctx, `${d}°`, cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, { size: 10, stroke: 'rgba(0,0,0,0.5)' });
      }
      const a = (-p.angle * Math.PI) / 180;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100);
      ctx.stroke();
      text(ctx, `${p.angle.toFixed(0)}°`, cx + 40, cy - 110, { size: 20, weight: 800, color: '#facc15', stroke: 'rgba(0,0,0,0.6)' });
    }

    // Measuring tape and the official's flag
    if (g.phase === 'landed' && g.t > 0.4) {
      const last = g.attempts[g.attempts.length - 1];
      const fx = sx(-0.6, camX);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(fx, GY - 70, 2, 56);
      ctx.fillStyle = last.foul ? '#ef4444' : '#fafafa';
      ctx.fillRect(fx + 2, GY - 70, 22, 15);
      if (!last.foul) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx(0, camX), GY + 17, (last.mark) * PX, 2);
      }
    }
    hud(ctx, g);
  };

  const hud = (ctx, g) => {
    const p = g.p;
    panel(ctx, 12, 10, 250, 104);
    text(ctx, `LONG JUMP · ${levelLabel(session.level).toUpperCase()}`, 24, 26, { size: 11, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, `Attempt ${Math.min(g.round + 1, ATTEMPTS)} of ${ATTEMPTS}`, 24, 48, { size: 18, align: 'left', weight: 800 });
    const best = bestMark(g.attempts);
    text(ctx, `Best ${best != null ? fmtDist(best) : '—'}`, 250, 48, { size: 13, align: 'right', color: '#e5e7eb' });
    text(ctx, seriesText(g.attempts) || 'No jumps yet', 24, 70, { size: 11, align: 'left', color: '#cbd5e1', weight: 500 });
    text(ctx, `${(p.v * 3.6).toFixed(1)} km/h`, 24, 92, { size: 12, align: 'left', color: '#e5e7eb' });
    meter(ctx, 100, 88, 150, 8, cadenceRate(g.cad, g.t) / 14, { zone: [VCAP / K / 14, 1] });

    panel(ctx, W - 190, 10, 178, 64);
    text(ctx, 'WIND', W - 178, 25, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, fmtWind(g.wind), W - 24, 25, { size: 12, align: 'right', color: g.wind > 2 ? '#fde047' : '#fff', weight: 700 });
    const lead = leaderAfter(g.rivals, g.round);
    text(ctx, 'LEADER', W - 178, 50, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, lead ? `${lead.nation.code} ${lead.mark.toFixed(2)} m` : '—', W - 24, 50, { size: 12, align: 'right', weight: 700 });

    if (g.phase === 'ready') {
      banner(ctx, `Attempt ${g.round + 1}: tap ← → to start your run-up`, W / 2, 150, { size: 18 });
    }
    if (g.phase === 'run' || g.phase === 'ready') {
      // Approach strip: where you are relative to the board
      panel(ctx, 250, 404, 300, 34);
      const x0 = 262;
      const x1 = 520;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(x0, 420, x1 - x0, 3);
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(x1, 412, 3, 18);
      const px = x0 + ((p.x + RUNUP) / RUNUP) * (x1 - x0);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(Math.min(px, x1 + 20), 421, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${Math.max(0, -p.x).toFixed(1)} m`, 540, 421, { size: 11, align: 'right', color: '#e5e7eb' });
    }
    if (g.msgT > 0 && g.msg) {
      banner(ctx, g.msg.text, W / 2, 170, { size: 26, color: g.msg.color, alpha: Math.min(1, g.msgT * 2) });
    }
  };

  const onFrame = (ctx, dt) => {
    const g = game.current;
    if (g && session.stage === 'live' && g.phase !== 'over') {
      update(g, dt);
      for (const s of g.sand) {
        s.x += s.vx * dt;
        s.vy -= G * dt;
        s.y = Math.max(0, s.y + s.vy * dt);
        s.life -= dt;
      }
      g.sand = g.sand.filter((s) => s.life > 0);
    }
    draw(ctx, g);
    input.endFrame();
  };

  return (
    <div>
      <SessionBar
        session={session}
        stats={[
          ['Event', 'Long jump'],
          ['Personal best', session.best != null ? fmtDist(session.best) : '—'],
          ['World record', fmtDist(WR)],
        ]}
      />
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        <StageOverlay session={session} info={INFO} onStart={start} />
      </GameCanvas>
      <TouchControls
        input={input}
        left={[{ code: 'ArrowLeft', label: 'Left' }]}
        right={[
          { code: 'Space', label: 'Jump' },
          { code: 'ArrowRight', label: 'Right' },
        ]}
      />
      {session.rows && <ResultsTable rows={session.rows} title={`Long jump · ${levelLabel(session.level)}`} />}
    </div>
  );
};

export default LongJump;
