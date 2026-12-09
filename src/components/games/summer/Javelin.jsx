import { useRef } from 'react';
import { GameCanvas, TouchControls } from '../shared/ui';
import { useGameInput } from '../shared/hooks';
import { clamp, lerp, text } from '../shared/utils';
import {
  cadenceRate,
  cadenceTap,
  createCadence,
  distMark,
  fmtDist,
  levelLabel,
  lookOf,
  makeField,
  sfxThud,
  unlockAudio,
  useEventSession,
} from './common';
import { ATTEMPTS, bestMark, fieldResults, leaderAfter, makeRivalSeries, seriesText } from './field';
import { banner, STAND, drawAthlete, drawStadium, lerpPose, meter, panel, runPose } from './render';
import { ResultsTable, SessionBar, StageOverlay } from './ui';

const W = 800;
const H = 450;
const PX = 32;
const GY = 352;
const CAM = 300;
const RUNUP = 30;
const G = 9.81;
const REL_H = 1.95; // release height (m)
const JAV = 2.6; // javelin length (m)
const sx = (wx, camX) => (wx - camX) * PX + CAM;
const ZOOM_OUT = 11; // pixels per metre while the javelin is in the air
// Camera: position, scale (pixels per metre) and where the ground sits on screen
const viewOf = (g) => ({ camX: g?.camX ?? -RUNUP, z: g?.zoom ?? PX, gy: g?.gy ?? GY });
const toX = (wx, v) => (wx - v.camX) * v.z + CAM;

const VCAP = 7.6;
const K = 0.68;
const TAU = 1.1;
const RANGES = { club: [52, 66], national: [72, 81], world: [82, 90] };
const WR = 98.48;

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const THROW = ['Space', 'ArrowUp', 'KeyW'];

const RELEASE = { lean: 0.45, thigh: [0.95, -0.4], knee: [0.1, 0.5], arm: [-4.1, -0.4], elbow: [0.15, 1.0] };
const FOLLOW = { lean: 0.65, thigh: [0.35, 0.95], knee: [0.35, 1.1], arm: [-5.25, -0.2], elbow: [0.3, 1.0] };

const INFO = {
  title: 'Javelin throw',
  record: `World record ${WR.toFixed(2)} m`,
  startLabel: 'Enter the runway',
  againLabel: 'Throw again',
  howTo: [
    'Three throws; your best counts. Rivals throw in the same rounds.',
    'Alternate ← and → (or A and D) to build run-up speed. Faster run-up, faster release.',
    'Hold Space or ↑ to draw the javelin back. The longer you hold, the higher the release angle. Let go to throw.',
    'You keep moving while you wind up: start early enough that your follow-through stays behind the foul line.',
    'About 33–36° flies furthest. Above about 52° the javelin stalls and lands flat, which is a foul.',
  ],
};

/** Range in a vacuum from a release height, scaled by an aerodynamic efficiency that peaks near 35°. */
function throwDistance(v, deg) {
  const th = (deg * Math.PI) / 180;
  const vx = v * Math.cos(th);
  const vy = v * Math.sin(th);
  const tf = (vy + Math.sqrt(vy * vy + 2 * G * REL_H)) / G;
  const eff = clamp(1 - 0.001 * (deg - 30) * (deg - 30), 0.4, 1);
  return { horiz: vx * tf * eff, tf, vy };
}

function newAttempt(g) {
  g.phase = 'ready';
  g.t = 0;
  g.cad = createCadence();
  g.p = { x: -RUNUP, v: 0, ph: 0, angle: 0, relX: null, foul: false };
  g.jav = null;
  g.camX = -RUNUP;
  g.zoom = PX;
  g.gy = GY;
}

function say(g, msg, color = '#fff', time = 1.8) {
  g.msg = { text: msg, color };
  g.msgT = time;
}

function drawJavelin(ctx, cx, cy, ang, s, lw = 1) {
  const dx = Math.cos(ang) * (JAV / 2) * s;
  const dy = -Math.sin(ang) * (JAV / 2) * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 2.5 * lw;
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.stroke();
  ctx.strokeStyle = '#52525b';
  ctx.beginPath();
  ctx.moveTo(cx + dx * 0.8, cy + dy * 0.8);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.stroke();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3.5 * lw;
  ctx.beginPath();
  ctx.moveTo(cx - dx * 0.08, cy - dy * 0.08);
  ctx.lineTo(cx + dx * 0.12, cy + dy * 0.12);
  ctx.stroke();
}

function flag(ctx, x, gy, color, label) {
  if (x < -30 || x > W + 30) return;
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(x - 1, gy - 62, 2, 46);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 1, gy - 62);
  ctx.lineTo(x + 22, gy - 56);
  ctx.lineTo(x + 1, gy - 50);
  ctx.fill();
  text(ctx, label, x + 2, gy - 70, { size: 10, weight: 700, color, stroke: 'rgba(0,0,0,0.55)' });
}

const Javelin = ({ championship }) => {
  const input = useGameInput();
  const session = useEventSession('javelin', { lowerIsBetter: false, championship });
  const game = useRef(null);

  const start = () => {
    unlockAudio();
    input.clear();
    const { player, rivals } = makeField(session.nation, 7);
    const g = {
      player,
      rivals: makeRivalSeries(rivals, RANGES[session.level], { foulRate: 0.18, spread: [-4.5, 1.2] }),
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

  const release = (g) => {
    const p = g.p;
    const vRel = 14 + 2.6 * p.v;
    const { horiz, tf, vy } = throwDistance(vRel, p.angle);
    p.relX = p.x;
    const follow = 0.4 + 0.12 * p.v;
    p.foul = p.relX + follow > 0;
    const x0 = p.x + 0.4;
    g.jav = { x0, t: 0, tf, vx: horiz / tf, vy, x: x0, y: REL_H, ang: (p.angle * Math.PI) / 180, landed: false };
    g.phase = 'release';
    g.t = 0;
  };

  const update = (g, dt) => {
    g.t += dt;
    g.msgT = Math.max(0, (g.msgT ?? 0) - dt);
    const p = g.p;
    const left = input.consume(...LEFT);
    const right = input.consume(...RIGHT);
    const pressed = input.consume(...THROW);

    if (g.phase === 'ready') {
      if (left || right) {
        g.phase = 'run';
        g.t = 0;
        cadenceTap(g.cad, left ? 'L' : 'R', 0);
      }
      return;
    }

    if (g.phase === 'run' || g.phase === 'draw') {
      if (g.phase === 'run') {
        if (left) cadenceTap(g.cad, 'L', g.t);
        if (right) cadenceTap(g.cad, 'R', g.t);
        const vT = Math.min(VCAP, cadenceRate(g.cad, g.t) * K);
        p.v += ((vT - p.v) * dt) / (vT > p.v ? TAU : 0.8);
        if (pressed && p.v > 0.5) {
          g.phase = 'draw';
          p.angle = 0;
          p.drawT = 0;
        }
      } else {
        // Withdrawal and crossover steps: the athlete keeps moving but slowly loses speed
        p.v *= 1 - 0.1 * dt;
        p.drawT += dt;
        p.angle = Math.min(60, p.angle + 45 * dt);
        if (!input.isDown(...THROW) || p.angle >= 60) release(g);
      }
      p.x += p.v * dt;
      p.ph += (dt * Math.PI * p.v) / (0.8 + 0.15 * p.v);
      if (p.x > 0.6 && g.phase !== 'release') {
        say(g, 'Crossed the foul line', '#f87171', 2.2);
        g.attempts.push({ foul: true });
        g.phase = 'landed';
        g.t = 0;
      }
      g.camX = p.x;
      return;
    }

    if (g.phase === 'release' || g.phase === 'flight' || g.phase === 'landed') {
      // Athlete: follow-through and stop
      p.v = Math.max(0, p.v - 9 * dt);
      p.x += p.v * dt;
      if (g.phase === 'release' && g.t > 0.18) {
        g.phase = 'flight';
      }
    }

    const j = g.jav;
    if (j && !j.landed && (g.phase === 'flight' || g.phase === 'release') && g.t > 0.12) {
      j.t = Math.min(j.tf, j.t + dt);
      j.x = j.x0 + j.vx * j.t;
      const vyNow = j.vy - G * j.t;
      j.y = REL_H + j.vy * j.t - 0.5 * G * j.t * j.t;
      j.ang = Math.atan2(vyNow, j.vx);
      if (j.t >= j.tf) {
        j.landed = true;
        j.y = 0;
        sfxThud();
        const flat = p.angle > 52;
        if (flat) {
          j.ang = 0;
          say(g, 'Landed flat: foul', '#f87171', 2.4);
          g.attempts.push({ foul: true });
        } else if (p.foul) {
          j.ang = Math.max(j.ang, -0.9);
          say(g, 'Foul: you stepped over the line', '#f87171', 2.4);
          g.attempts.push({ foul: true });
        } else {
          const mark = distMark(j.x);
          say(g, fmtDist(mark), '#fde047', 2.6);
          g.attempts.push({ mark });
        }
        g.phase = 'landed';
        g.t = 0;
      }
    }

    // Broadcast-style pull-back: zoom out and follow the javelin
    if (g.phase === 'flight' || (g.phase === 'landed' && j)) {
      g.zoom += (ZOOM_OUT - g.zoom) * Math.min(1, dt * 2.5);
      g.gy = GY + ((PX - g.zoom) / (PX - ZOOM_OUT)) * 62;
      g.camX += (j.x - 130 / g.zoom - g.camX) * Math.min(1, dt * 5);
    }

    if (g.phase === 'landed' && g.t > 2.8) {
      g.round++;
      if (g.round >= ATTEMPTS) report(g);
      else newAttempt(g);
    }
  };

  const drawScene = (ctx, g) => {
    const v = viewOf(g);
    const k = v.z / PX;
    drawStadium(ctx, W, v.camX * PX);
    ctx.fillStyle = '#3f8a3a';
    ctx.fillRect(0, 236, W, H - 236);
    const span = 5 * v.z;
    for (let m = Math.floor((v.camX - CAM / v.z) / 5) * 5 - 5; toX(m, v) < W; m += 5) {
      if ((((m / 5) % 2) + 2) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(toX(m, v), 236, span, H - 236);
      }
    }
    // Runway and foul arc
    const r0 = toX(-RUNUP - 8, v);
    const r1 = toX(0, v);
    if (r1 > 0) {
      const hw = 12 * k;
      ctx.fillStyle = '#b8472d';
      ctx.fillRect(r0, v.gy - hw, r1 - r0, hw * 2);
      ctx.fillStyle = '#ececec';
      ctx.fillRect(r0, v.gy - hw - 1, r1 - r0, 2);
      ctx.fillRect(r0, v.gy + hw - 1, r1 - r0, 2);
      ctx.fillRect(r1 - 3, v.gy - hw - 1, 5, hw * 2 + 2);
      if (k > 0.7) {
        for (let m = 5; m <= RUNUP; m += 5) {
          const x = toX(-m, v);
          if (x < -20 || x > W + 20) continue;
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillRect(x, v.gy + 11, 2, 8);
          text(ctx, `${m}`, x, v.gy + 28, { size: 10, color: 'rgba(255,255,255,0.75)' });
        }
      }
    }
    // Sector distance lines
    for (let m = 20; m <= 110; m += 10) {
      const x = toX(m, v);
      if (x < -40 || x > W + 40) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(x - 1, 250, 2, H - 250);
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(x - 13, 256, 26, 14);
      text(ctx, `${m}`, x, 263, { size: 10, color: '#111', weight: 800 });
    }
    flag(ctx, toX(WR, v), v.gy, '#ef4444', 'WR');
    if (session.best != null) flag(ctx, toX(session.best, v), v.gy, '#38bdf8', 'PB');
    if (g) {
      const lead = leaderAfter(g.rivals, g.round);
      if (lead) flag(ctx, toX(lead.mark, v), v.gy, '#facc15', lead.nation.code);
      for (const a of g.attempts) {
        if (a.foul) continue;
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(toX(a.mark, v) - 1, v.gy - 6, 3, 10);
      }
    }
  };

  const athletePose = (g) => {
    const p = g.p;
    if (g.phase === 'ready') return { ...STAND, arm: [3.6, -0.1], elbow: [-1.0, 0.3] };
    if (g.phase === 'run') {
      const r = runPose(p.ph, 0.1, clamp(p.v / 6, 0.4, 0.85));
      return { ...r, arm: [3.6, r.arm[1]], elbow: [-1.0, r.elbow[1]] };
    }
    if (g.phase === 'draw') {
      const r = runPose(p.ph, 0, 0.7);
      const w = clamp(p.drawT / 0.3, 0, 1);
      return {
        ...r,
        lean: lerp(0.1, -0.3, w),
        // Throwing arm goes from the carry (up and back) straight back to full withdrawal
        arm: [lerp(3.6, Math.PI * 2 - 1.7, w), 1.1],
        elbow: [lerp(-1.0, 0.05, w), 1.2],
      };
    }
    if (g.phase === 'release') {
      const draw = { ...runPose(p.ph, -0.3, 0.7), arm: [-1.7, 1.1], elbow: [0.05, 1.2] };
      return lerpPose(draw, RELEASE, clamp(g.t / 0.15, 0, 1));
    }
    if (g.phase === 'landed' && !g.jav) return lerpPose(runPose(p.ph, 0.1, 0.5), STAND, clamp(g.t * 2, 0, 1));
    return lerpPose(RELEASE, FOLLOW, clamp(g.t / 0.4, 0, 1));
  };

  const draw = (ctx, g) => {
    drawScene(ctx, g);
    if (!g) {
      drawAthlete(ctx, sx(-RUNUP, -RUNUP), GY, PX, STAND, { kit: '#ff8f1f', trim: '#0b7a3b', skin: '#c68642' });
      return;
    }
    const p = g.p;
    const j = g.jav;
    const camX = g.camX;
    const v = viewOf(g);
    const k = v.z / PX;
    // World objects are drawn at the base scale, then scaled about the camera for the zoom
    ctx.save();
    ctx.translate(CAM, v.gy);
    ctx.scale(k, k);
    ctx.translate(-CAM, -GY);
    const pose = athletePose(g);
    const joints = drawAthlete(ctx, sx(p.x, camX), GY, PX, pose, lookOf(g.player));
    const inHand = !j || (g.phase === 'release' && g.t <= 0.12);
    if (inHand) {
      const ang = g.phase === 'draw' || g.phase === 'release' ? (p.angle * Math.PI) / 180 : 0.12;
      const off = g.phase === 'draw' || g.phase === 'release' ? 0.75 : 0.1;
      drawJavelin(ctx, joints.hand[0] + Math.cos(ang) * off * PX, joints.hand[1] - Math.sin(ang) * off * PX, ang, PX);
    } else {
      const cx = sx(j.x, camX);
      const cy = GY - j.y * PX;
      if (j.landed) {
        // Tip in the ground: centre sits back along the shaft
        const ang = j.ang;
        const back = (JAV / 2) * 0.85 * PX;
        drawJavelin(ctx, cx - Math.cos(ang) * back, cy + Math.sin(ang) * back, ang, PX, 1 / k);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(cx, GY, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        drawJavelin(ctx, cx, cy, j.ang, PX, 1 / k);
      }
    }
    ctx.restore();
    if (j && !j.landed && !inHand) {
      const x = toX(j.x, v);
      const y = v.gy - j.y * v.z;
      text(ctx, `${Math.max(0, j.x).toFixed(1)} m`, x, y - 22, { size: 13, weight: 800, color: '#fde047', stroke: 'rgba(0,0,0,0.6)' });
    }

    // Release angle gauge while drawing back
    if (g.phase === 'draw') {
      const cx = joints.shoulder[0];
      const cy = joints.shoulder[1];
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, 80, -Math.PI / 3, 0);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let d = 15; d <= 45; d += 15) {
        const a = (-d * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
        ctx.lineTo(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88);
        ctx.stroke();
        text(ctx, `${d}°`, cx + Math.cos(a) * 102, cy + Math.sin(a) * 102, { size: 10, stroke: 'rgba(0,0,0,0.5)' });
      }
      const a = (-p.angle * Math.PI) / 180;
      ctx.strokeStyle = p.angle > 52 ? '#f87171' : '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
      ctx.stroke();
      text(ctx, `${p.angle.toFixed(0)}°`, cx + 30, cy - 96, { size: 20, weight: 800, color: '#facc15', stroke: 'rgba(0,0,0,0.6)' });
    }

    // Official's flag at the arc after the throw lands
    if (g.phase === 'landed' && g.t > 0.4) {
      const last = g.attempts[g.attempts.length - 1];
      const fx = toX(1.2, v);
      if (fx > -30 && fx < W + 30) {
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(fx, v.gy - 70, 2, 56);
        ctx.fillStyle = last.foul ? '#ef4444' : '#fafafa';
        ctx.fillRect(fx + 2, v.gy - 70, 22, 15);
      }
    }
    hud(ctx, g);
  };

  const hud = (ctx, g) => {
    const p = g.p;
    panel(ctx, 12, 10, 250, 104);
    text(ctx, `JAVELIN · ${levelLabel(session.level).toUpperCase()}`, 24, 26, { size: 11, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, `Throw ${Math.min(g.round + 1, ATTEMPTS)} of ${ATTEMPTS}`, 24, 48, { size: 18, align: 'left', weight: 800 });
    const best = bestMark(g.attempts);
    text(ctx, `Best ${best != null ? fmtDist(best) : '—'}`, 250, 48, { size: 13, align: 'right', color: '#e5e7eb' });
    text(ctx, seriesText(g.attempts) || 'No throws yet', 24, 70, { size: 11, align: 'left', color: '#cbd5e1', weight: 500 });
    text(ctx, `${(p.v * 3.6).toFixed(1)} km/h`, 24, 92, { size: 12, align: 'left', color: '#e5e7eb' });
    meter(ctx, 100, 88, 150, 8, cadenceRate(g.cad, g.t) / 14, { zone: [VCAP / K / 14, 1] });

    panel(ctx, W - 190, 10, 178, 40);
    const lead = leaderAfter(g.rivals, g.round);
    text(ctx, 'LEADER', W - 178, 30, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, lead ? `${lead.nation.code} ${lead.mark.toFixed(2)} m` : '—', W - 24, 30, { size: 12, align: 'right', weight: 700 });

    if (g.phase === 'ready') {
      banner(ctx, `Throw ${g.round + 1}: tap ← → to start your run-up`, W / 2, 150, { size: 18 });
    }
    if (g.phase === 'run' || g.phase === 'draw' || g.phase === 'ready') {
      panel(ctx, 250, 404, 300, 34);
      text(ctx, `Foul line in ${Math.max(0, -p.x).toFixed(1)} m`, W / 2, 421, {
        size: 13,
        weight: 700,
        color: -p.x < 6 ? '#fde047' : '#fff',
      });
    }
    if (g.msgT > 0 && g.msg) {
      banner(ctx, g.msg.text, W / 2, 170, { size: 26, color: g.msg.color, alpha: Math.min(1, g.msgT * 2) });
    }
  };

  const onFrame = (ctx, dt) => {
    const g = game.current;
    if (g && session.stage === 'live' && g.phase !== 'over') update(g, dt);
    draw(ctx, g);
    input.endFrame();
  };

  return (
    <div>
      <SessionBar
        session={session}
        stats={[
          ['Event', 'Javelin'],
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
          { code: 'Space', label: 'Throw' },
          { code: 'ArrowRight', label: 'Right' },
        ]}
      />
      {session.rows && <ResultsTable rows={session.rows} title={`Javelin · ${levelLabel(session.level)}`} />}
    </div>
  );
};

export default Javelin;
