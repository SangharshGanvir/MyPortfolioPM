import { useRef } from 'react';
import { GameCanvas, TouchControls } from '../shared/ui';
import { useGameInput } from '../shared/hooks';
import { clamp, lerp, rand, shuffle, text } from '../shared/utils';
import {
  cadenceRate,
  cadenceTap,
  createCadence,
  fmtTime,
  fmtWind,
  levelLabel,
  lookOf,
  makeField,
  ordinal,
  rankRows,
  recordNote,
  rollWind,
  sampleRange,
  sfxGun,
  timeMark,
  unlockAudio,
  useEventSession,
} from './common';
import { banner, MARKS, SET, STAND, drawAthlete, drawStadium, kitChip, lerpPose, meter, panel, runPose } from './render';
import { ResultsTable, SessionBar, StageOverlay } from './ui';

const W = 800;
const H = 450;
const PX = 40; // pixels per metre
const LANES = 8;
const PLAYER_LANE = 4; // index from the back; lane numbers count from the front (inside) lane
const TRACK_TOP = 236;
const laneH = (i) => 17 + 2.4 * i;
const LANE_Y = [];
for (let i = 0, y = TRACK_TOP; i <= LANES; y += laneH(i), i++) LANE_Y.push(y);
const BOTTOM = LANE_Y[LANES];
const SKEW = 0.25; // lines across the track lean back for perspective
const CAM_X = 250;
const groundY = (i) => LANE_Y[i] + laneH(i) * 0.7;
const laneScale = (i) => 0.66 + 0.05 * i;
const laneNumber = (i) => LANES - i;
const sxAt = (wx, y, camX) => (wx - camX) * PX + CAM_X + (BOTTOM - y) * SKEW;

const MARKS_CALL = 1.8;
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const JUMP = ['Space', 'ArrowUp', 'KeyW'];
const DIP = ['ArrowDown', 'KeyS'];

const HURDLE_POSE = { lean: 0.62, thigh: [1.55, 0.75], knee: [0.12, 2.1], arm: [-0.45, 1.45], elbow: [1.1, 0.35], air: 0 };

const EVENTS = {
  sprint: {
    id: '100m',
    title: '100 metres',
    short: '100 M',
    dist: 100,
    vcap: 12.15,
    k: 1.06,
    tau: 1.05,
    hurdles: [],
    marks: { club: [11.0, 12.2], national: [10.15, 10.85], world: [9.76, 10.05] },
    wr: 9.58,
  },
  hurdles: {
    id: '110mh',
    title: '110 metres hurdles',
    short: '110 M HURDLES',
    dist: 110,
    vcap: 9.85,
    k: 0.87,
    tau: 1.0,
    hurdles: Array.from({ length: 10 }, (_, i) => 13.72 + 9.14 * i),
    marks: { club: [14.6, 16.2], national: [13.4, 14.2], world: [12.98, 13.4] },
    wr: 12.8,
  },
};

const INFO = {
  sprint: {
    title: '100 metres',
    record: 'World record 9.58',
    startLabel: 'Go to the blocks',
    againLabel: 'Race again',
    howTo: [
      'Wait for the gun. Moving after “Set”, or reacting in under 0.100 s, is a false start and you are disqualified.',
      'Alternate ← and → (or A and D) to sprint. A steady fast rhythm beats mashing one key.',
      'Dip with ↓ (or S) in the last two metres. Dip too early and you slow down.',
      'A tailwind over +2.0 m/s makes your time wind-assisted, so it does not count as a PB.',
    ],
  },
  hurdles: {
    title: '110 metres hurdles',
    record: 'World record 12.80',
    startLabel: 'Go to the blocks',
    againLabel: 'Race again',
    howTo: [
      'Same start rules as the 100 m: one false start and you are out.',
      'Alternate ← and → (or A and D) to run between hurdles.',
      'Jump with Space or ↑ about two metres before each hurdle. Clipping one costs speed; hitting it costs a lot.',
      'Dip with ↓ (or S) at the finish.',
    ],
  },
};

const stepLength = (v) => 0.9 + 0.13 * v;

function createRace(cfg, level, nationCode) {
  const { player, rivals } = makeField(nationCode, LANES - 1);
  const wind = rollWind();
  const lanes = shuffle([...Array(LANES).keys()].filter((i) => i !== PLAYER_LANE));
  const cpu = rivals.map((a, i) => {
    const T = sampleRange(cfg.marks[level]) * (1 - 0.005 * wind);
    const react = rand(0.125, 0.185);
    const tau = cfg.tau * rand(0.92, 1.1);
    const s = T - react;
    return {
      ...a,
      lane: lanes[i],
      cpu: true,
      T,
      react,
      tau,
      vmax: cfg.dist / (s - tau * (1 - Math.exp(-s / tau))),
      x: 0,
      v: 0,
      ph: rand(0, Math.PI * 2),
      air: 0,
      finishT: null,
      knocked: cfg.hurdles.map(() => Math.random() < 0.08),
    };
  });
  const me = {
    ...player,
    lane: PLAYER_LANE,
    cpu: false,
    x: 0,
    v: 0,
    ph: 0,
    air: 0,
    react: null,
    finishT: null,
    knocked: cfg.hurdles.map(() => false),
    nextH: 0,
    airT: 0,
    airDur: 0,
    jumpFor: -1,
    jumpQ: null,
    stumble: 0,
    dipT: null,
    dipEarly: false,
    torso: 0,
  };
  const athletes = [...cpu, me].sort((a, b) => a.lane - b.lane);
  return {
    phase: 'marks',
    t: 0,
    gunAt: MARKS_CALL + 1.1 + rand(0.4, 1.4),
    raceT: 0,
    wind,
    cad: createCadence(),
    athletes,
    me,
    camX: -6,
    msg: null,
    msgT: 0,
    endAt: null,
    reported: false,
  };
}

function say(g, msg, color = '#fff') {
  g.msg = { text: msg, color };
  g.msgT = 1.2;
}

// ---- Drawing ----

function drawTrack(ctx, cfg, camX) {
  drawStadium(ctx, W, camX * PX);
  ctx.fillStyle = '#b8472d';
  ctx.fillRect(0, TRACK_TOP, W, BOTTOM - TRACK_TOP);
  for (let i = 0; i < LANES; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, LANE_Y[i], W, laneH(i));
  }
  ctx.fillStyle = '#ececec';
  for (const y of LANE_Y) ctx.fillRect(0, y - 1, W, 2);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(0, BOTTOM + 1, W, 3);
  ctx.fillStyle = '#3f8a3a';
  ctx.fillRect(0, BOTTOM + 4, W, H - BOTTOM - 4);

  const across = (wx, width, color) => {
    const xt = sxAt(wx, TRACK_TOP, camX);
    const xb = sxAt(wx, BOTTOM, camX);
    if (Math.max(xt, xb) < -20 || Math.min(xt, xb) > W + 20) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(xt, TRACK_TOP);
    ctx.lineTo(xt + width, TRACK_TOP);
    ctx.lineTo(xb + width, BOTTOM);
    ctx.lineTo(xb, BOTTOM);
    ctx.fill();
  };
  across(0, 2.5, '#fff');
  across(cfg.dist, 5, '#fff');
  // Distance ticks every 10 m
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let m = 10; m < cfg.dist; m += 10) {
    for (const y of LANE_Y) {
      const x = sxAt(m, y, camX);
      if (x > -5 && x < W + 5) ctx.fillRect(x, y - 3, 2, 5);
    }
  }
  // Lane numbers before the start and after the finish
  for (let i = 0; i < LANES; i++) {
    const y = LANE_Y[i] + laneH(i) / 2;
    for (const wx of [-1.4, cfg.dist + 1.6]) {
      const x = sxAt(wx, y, camX);
      if (x > -20 && x < W + 20) {
        text(ctx, String(laneNumber(i)), x, y + 1, { size: 9 + i * 1.2, color: 'rgba(255,255,255,0.85)', weight: 800 });
      }
    }
    // Starting blocks
    const bx = sxAt(-0.35, groundY(i), camX);
    if (bx > -20 && bx < W + 20) {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(bx - 6 * laneScale(i), groundY(i) - 3, 14 * laneScale(i), 3);
    }
  }
  // Photo-finish post on the far side
  const px = sxAt(cfg.dist, TRACK_TOP, camX);
  if (px > -30 && px < W + 30) {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(px + 1, 150, 3, TRACK_TOP - 150);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px - 7, 140, 19, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(px + 7, 145, 3, 3);
  }
}

function drawHurdle(ctx, wx, i, camX, knocked) {
  const gy = groundY(i);
  const s = PX * laneScale(i);
  const x = sxAt(wx, gy, camX);
  if (x < -40 || x > W + 40) return;
  const depth = laneH(i) * 0.6;
  const xf = x + depth * SKEW;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = Math.max(1.2, 0.04 * s);
  const ln = (a, b, c, d) => {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  };
  if (!knocked) {
    const h = 1.0 * s;
    ln(x, gy, x - 0.32 * s, gy);
    ln(xf, gy - depth, xf - 0.32 * s, gy - depth);
    ln(x, gy, x, gy - h);
    ln(xf, gy - depth, xf, gy - depth - h);
    ctx.lineWidth = Math.max(2.5, 0.09 * s);
    ctx.strokeStyle = '#fafafa';
    ln(x, gy - h, xf, gy - depth - h);
    ctx.strokeStyle = '#18181b';
    ln(lerp(x, xf, 0.35), lerp(gy - h, gy - depth - h, 0.35), lerp(x, xf, 0.65), lerp(gy - h, gy - depth - h, 0.65));
  } else {
    const o = 0.55 * s;
    ln(x + o, gy - 1, x + o - 0.9 * s, gy - 2);
    ln(xf + o, gy - depth - 1, xf + o - 0.9 * s, gy - depth - 2);
    ctx.lineWidth = Math.max(2.5, 0.09 * s);
    ctx.strokeStyle = '#fafafa';
    ln(x + o, gy - 2, xf + o, gy - depth - 2);
  }
}

function athletePose(a, g) {
  if (g.phase === 'marks') return MARKS;
  const started = a.cpu ? g.phase !== 'set' && g.raceT > a.react : a.react != null;
  if (g.phase === 'set' || !started) {
    const t = clamp((g.t - MARKS_CALL) / 0.5, 0, 1);
    return lerpPose(MARKS, SET, t);
  }
  if (a.finishT != null && a.v < 2.5) return lerpPose(STAND, runPose(a.ph, 0.1, 0.4), clamp(a.v / 2.5, 0, 1));
  const amp = clamp(a.v / 7, 0.45, 1);
  let lean = lerp(0.72, 0.14, clamp(a.x / 30, 0, 1));
  if (a.dipT != null && g.raceT - a.dipT < 0.6) lean += 0.55;
  let p = runPose(a.ph, lean, amp);
  const sinceStart = g.raceT - a.react;
  if (sinceStart < 0.25) p = lerpPose(SET, p, sinceStart / 0.25);
  if (a.air > 0.02) p = lerpPose(p, { ...HURDLE_POSE }, clamp(a.air / 0.35, 0, 1));
  return { ...p, air: a.air };
}

// ---- Component ----

const TrackRace = ({ kind, championship }) => {
  const cfg = EVENTS[kind];
  const info = INFO[kind];
  const input = useGameInput();
  const session = useEventSession(cfg.id, { lowerIsBetter: true, championship });
  const game = useRef(null);

  const start = () => {
    unlockAudio();
    input.clear();
    game.current = createRace(cfg, session.level, session.nation);
    session.setRows(null);
    session.setStage('live');
  };

  const report = (g) => {
    g.reported = true;
    const me = g.me;
    const rows = g.athletes.map((a) => {
      const base = { name: a.name, nation: a.nation, isPlayer: a.isPlayer };
      if (!a.cpu) {
        if (g.falseStart) return { ...base, mark: null, display: 'DQ', note: 'False start' };
        if (a.finishT == null) return { ...base, mark: null, display: 'DNF', note: '' };
        const mark = timeMark(a.finishT);
        const windy = g.wind > 2.0;
        const rec = windy ? '' : recordNote(mark, { best: session.best, wr: cfg.wr, lowerIsBetter: true });
        const notes = [rec, `RT ${a.react.toFixed(3)}`, windy ? 'Wind-assisted' : ''].filter(Boolean);
        return { ...base, mark, tie: a.finishT, display: fmtTime(mark), note: notes.join(' · ') };
      }
      return { ...base, mark: timeMark(a.T), tie: a.T, display: fmtTime(a.T), note: `RT ${a.react.toFixed(3)}` };
    });
    if (!g.falseStart && me.finishT != null && g.wind <= 2.0) session.submitBest(timeMark(me.finishT));
    session.setRows(rankRows(rows, true));
    session.setStage('done');
  };

  const update = (g, dt) => {
    g.t += dt;
    g.msgT = Math.max(0, g.msgT - dt);
    const me = g.me;
    const left = input.consume(...LEFT);
    const right = input.consume(...RIGHT);
    const jump = input.consume(...JUMP);
    const dip = input.consume(...DIP);

    if (g.phase === 'marks') {
      if (g.t >= MARKS_CALL) g.phase = 'set';
      return;
    }
    if (g.phase === 'set') {
      if (g.t > MARKS_CALL + 0.3 && (left || right)) {
        g.falseStart = true;
        g.phase = 'over';
        g.endAt = g.t + 1.6;
        sfxGun();
        say(g, 'False start! You moved before the gun.', '#f87171');
        return;
      }
      if (g.t >= g.gunAt) {
        g.phase = 'race';
        sfxGun();
      }
      return;
    }
    if (g.phase === 'over') {
      if (g.t >= g.endAt && !g.reported) report(g);
      return;
    }

    g.raceT += dt;
    const T = g.raceT;

    // Rivals follow a smooth acceleration curve that ends exactly on their target time
    for (const a of g.athletes) {
      if (!a.cpu) continue;
      if (a.finishT == null) {
        const u = T - a.react;
        if (u > 0) {
          const e = Math.exp(-u / a.tau);
          a.x = a.vmax * (u - a.tau * (1 - e));
          a.v = a.vmax * (1 - e);
        }
        if (T >= a.T) a.finishT = a.T;
      } else {
        a.v += -a.v * dt * 0.7;
        a.x += a.v * dt;
      }
      a.ph += (dt * Math.PI * a.v) / stepLength(a.v);
      a.air = 0;
      for (const h of cfg.hurdles) {
        const d = a.x - (h - 2.0);
        if (d > 0 && d < 3.4) a.air = Math.sin((Math.PI * d) / 3.4) * 0.55;
      }
    }

    // Player
    if (me.react == null) {
      if (left || right) {
        me.react = T - dt / 2;
        if (me.react < 0.1) {
          g.falseStart = true;
          g.phase = 'over';
          g.endAt = g.t + 1.8;
          sfxGun();
          say(g, `False start! Reaction ${me.react.toFixed(3)} s (limit 0.100)`, '#f87171');
          return;
        }
        cadenceTap(g.cad, left ? 'L' : 'R', T);
      }
    } else if (me.finishT == null) {
      if (left) cadenceTap(g.cad, 'L', T);
      if (right) cadenceTap(g.cad, 'R', T);
    }

    if (me.react != null) {
      if (me.finishT == null) {
        const rate = cadenceRate(g.cad, T);
        const tail = 0.6 * cfg.dist;
        const fatigue = me.x > tail ? 1 - (0.04 * (me.x - tail)) / (cfg.dist - tail) : 1;
        let vT = Math.min(cfg.vcap * fatigue, rate * cfg.k) * (1 + 0.005 * g.wind);
        if (me.stumble > 0) {
          me.stumble -= dt;
          vT *= 0.55;
        }
        if (me.dipEarly) vT *= 0.95;
        if (me.airDur > 0) me.v -= me.v * 0.05 * dt;
        else me.v += ((vT - me.v) * dt) / (vT > me.v ? cfg.tau : 0.7);
      } else {
        me.v += -me.v * dt * 0.7;
      }
      me.x += me.v * dt;
      me.ph += (dt * Math.PI * me.v) / stepLength(me.v);
    }

    // Hurdles
    if (cfg.hurdles.length && me.react != null && me.finishT == null) {
      const hx = cfg.hurdles[me.nextH];
      if (jump && me.airDur === 0 && me.v > 1) {
        me.airDur = 3.4 / Math.max(me.v, 4);
        me.airT = 0;
        const d = hx == null ? 99 : hx - me.x;
        me.jumpFor = d <= 4.5 && d >= 0 ? me.nextH : -1;
        me.jumpQ = d >= 1.7 && d <= 2.6 ? 'clean' : (d >= 1.25 && d < 1.7) || (d > 2.6 && d <= 3.1) ? 'clip' : 'bad';
        if (me.jumpFor === -1) me.v *= 0.92;
      }
      if (me.airDur > 0) {
        me.airT += dt;
        me.air = Math.sin(Math.PI * Math.min(1, me.airT / me.airDur)) * 0.55;
        if (me.airT >= me.airDur) {
          me.airDur = 0;
          me.air = 0;
          if (me.jumpFor !== -1 && me.jumpFor === me.nextH) {
            if (me.jumpQ === 'clean') say(g, 'Clean', '#86efac');
            else if (me.jumpQ === 'clip') {
              me.knocked[me.nextH] = true;
              me.v *= 0.88;
              say(g, 'Clipped the hurdle', '#fde047');
            } else {
              me.knocked[me.nextH] = true;
              me.v *= 0.6;
              me.stumble = 0.3;
              say(g, 'Bad take-off: hit the hurdle', '#f87171');
            }
            me.nextH++;
          }
        }
      } else if (hx != null && hx - me.x < 0.3) {
        me.knocked[me.nextH] = true;
        me.v *= 0.45;
        me.stumble = 0.5;
        me.nextH++;
        say(g, 'Ran into the hurdle!', '#f87171');
      }
    }

    // Dip at the line
    if (dip && me.react != null && me.finishT == null && me.dipT == null) {
      const togo = cfg.dist - me.x;
      if (togo < 9) {
        me.dipT = T;
        if (togo > 2.3) {
          me.dipEarly = true;
          say(g, 'Dipped too early', '#fde047');
        }
      }
    }

    // Finish: the torso crossing the line counts
    const dipping = me.dipT != null && T - me.dipT < 0.6;
    const torso = me.x + (dipping ? 0.32 : 0.1);
    if (me.react != null && me.finishT == null && torso >= cfg.dist) {
      const frac = (torso - cfg.dist) / Math.max(torso - me.torso, 1e-6);
      me.finishT = T - dt * clamp(frac, 0, 1);
      const place = 1 + g.athletes.filter((a) => a.cpu && a.T < me.finishT).length;
      say(g, `${ordinal(place)} · ${fmtTime(me.finishT)}`, place <= 3 ? '#fde047' : '#fff');
      g.msgT = 3;
    }
    me.torso = torso;

    const everyone = g.athletes.every((a) => a.finishT != null);
    if (everyone && g.endAt == null) g.endAt = T + 1.6;
    if (me.finishT == null && T > cfg.dist / 4 + 15) {
      g.endAt = T;
    }
    if (g.endAt != null && T >= g.endAt && !g.reported) report(g);
  };

  const draw = (ctx, g) => {
    const camX = g?.camX ?? -6;
    drawTrack(ctx, cfg, camX);
    for (let i = 0; i < LANES; i++) {
      const a = g?.athletes.find((x) => x.lane === i);
      for (let h = 0; h < cfg.hurdles.length; h++) {
        drawHurdle(ctx, cfg.hurdles[h], i, camX, a ? a.knocked[h] && a.x > cfg.hurdles[h] : false);
      }
      if (!a) continue;
      const gy = groundY(i);
      const s = PX * laneScale(i);
      drawAthlete(ctx, sxAt(a.x, gy, camX), gy, s, athletePose(a, g), lookOf(a));
      if (a.isPlayer && (g.phase === 'marks' || g.phase === 'set' || g.raceT < 2)) {
        const x = sxAt(a.x, gy, camX);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(x - 6, gy - 2.25 * s);
        ctx.lineTo(x + 6, gy - 2.25 * s);
        ctx.lineTo(x, gy - 2.25 * s + 8);
        ctx.fill();
      }
    }
    if (g) hud(ctx, g);
  };

  const hud = (ctx, g) => {
    const me = g.me;
    // Clock and athlete telemetry
    panel(ctx, 12, 10, 236, 100);
    text(ctx, `${cfg.short} · ${levelLabel(session.level).toUpperCase()}`, 24, 26, { size: 11, align: 'left', color: '#93c5fd', weight: 700 });
    const clock = me.finishT ?? (g.phase === 'race' ? g.raceT : 0);
    text(ctx, fmtTime(clock), 24, 52, { size: 28, align: 'left', weight: 800, font: '800 28px ui-monospace, SFMono-Regular, Menlo, monospace' });
    const kmh = me.v * 3.6;
    text(ctx, `${kmh.toFixed(1)} km/h`, 236, 52, { size: 13, align: 'right', color: '#e5e7eb' });
    const rate = cadenceRate(g.cad, g.raceT);
    text(ctx, `Cadence ${rate.toFixed(1)} steps/s`, 24, 80, { size: 11, align: 'left', color: '#cbd5e1', weight: 500 });
    const ideal = cfg.vcap / cfg.k;
    meter(ctx, 24, 90, 212, 8, rate / 14, { zone: [ideal / 14, 1] });

    panel(ctx, W - 150, 10, 138, 46);
    text(ctx, 'WIND', W - 138, 25, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, fmtWind(g.wind), W - 138, 43, { size: 15, align: 'left', color: g.wind > 2 ? '#fde047' : '#fff', weight: 700 });
    if (g.wind > 2) text(ctx, 'assisted', W - 22, 43, { size: 10, align: 'right', color: '#fde047' });

    // Race tracker
    const tx0 = 280;
    const tx1 = 600;
    panel(ctx, tx0 - 14, 10, tx1 - tx0 + 28, 46);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(tx0, 33, tx1 - tx0, 2);
    for (const h of cfg.hurdles) ctx.fillRect(tx0 + (h / cfg.dist) * (tx1 - tx0), 29, 1, 9);
    ctx.fillStyle = '#fff';
    ctx.fillRect(tx1, 24, 2, 20);
    for (const a of g.athletes) {
      const x = tx0 + (clamp(a.x, 0, cfg.dist) / cfg.dist) * (tx1 - tx0);
      const y = 20 + a.lane * 3;
      ctx.fillStyle = a.nation.kit;
      ctx.beginPath();
      ctx.arc(x, y + 4, a.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (a.isPlayer) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Start list during the start sequence
    if (g.phase === 'marks' || g.phase === 'set') {
      for (const a of g.athletes) {
        const y = LANE_Y[a.lane] + laneH(a.lane) / 2;
        panel(ctx, 520, y - 9, 180, 18, 0.7);
        text(ctx, String(laneNumber(a.lane)), 532, y + 1, { size: 11, weight: 800, color: '#93c5fd' });
        kitChip(ctx, 544, y - 5, 16, 10, a.nation);
        text(ctx, `${a.nation.code}  ${a.name}`, 566, y + 1, {
          size: 11,
          align: 'left',
          color: a.isPlayer ? '#facc15' : '#fff',
          weight: a.isPlayer ? 800 : 500,
        });
      }
      const call = g.phase === 'marks' ? 'On your marks…' : 'Set…';
      banner(ctx, call, W / 2, 150, { size: 28 });
    }
    if (g.phase === 'race' && g.raceT < 0.6 && me.react == null) {
      banner(ctx, 'GO!', W / 2, 150, { size: 34, color: '#fde047' });
    }
    if (g.msgT > 0 && g.msg) {
      banner(ctx, g.msg.text, W / 2, 185, { size: 22, color: g.msg.color, alpha: Math.min(1, g.msgT * 2) });
    }
  };

  const onFrame = (ctx, dt) => {
    const g = game.current;
    if (g && session.stage === 'live') {
      update(g, dt);
      g.camX += (g.me.x - 6 - g.camX) * Math.min(1, dt * 6);
    }
    draw(ctx, g);
    input.endFrame();
  };

  const bestText = session.best != null ? fmtTime(session.best) : '—';
  return (
    <div>
      <SessionBar
        session={session}
        stats={[
          ['Event', cfg.title],
          ['Personal best', bestText],
          ['World record', fmtTime(cfg.wr)],
        ]}
      />
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        <StageOverlay session={session} info={info} onStart={start} />
      </GameCanvas>
      <TouchControls
        input={input}
        left={[{ code: 'ArrowLeft', label: 'Left' }]}
        right={[
          ...(cfg.hurdles.length ? [{ code: 'Space', label: 'Jump' }] : []),
          { code: 'ArrowDown', label: 'Dip' },
          { code: 'ArrowRight', label: 'Right' },
        ]}
      />
      {session.rows && <ResultsTable rows={session.rows} title={`${cfg.title} · ${levelLabel(session.level)}`} />}
    </div>
  );
};

export const Sprint100 = ({ championship }) => <TrackRace kind="sprint" championship={championship} />;
export const Hurdles110 = ({ championship }) => <TrackRace kind="hurdles" championship={championship} />;
