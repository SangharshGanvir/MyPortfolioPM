import { useRef } from 'react';
import { GameCanvas, TouchControls } from '../shared/ui';
import { useGameInput } from '../shared/hooks';
import { clamp, lerp, rand, shuffle, text } from '../shared/utils';
import {
  MEDALS,
  fmtTime,
  levelLabel,
  makeField,
  ordinal,
  rankRows,
  recordNote,
  sampleRange,
  sfxBeep,
  sfxSplash,
  timeMark,
  unlockAudio,
  useEventSession,
} from './common';
import { banner, meter, panel } from './render';
import { ResultsTable, SessionBar, StageOverlay } from './ui';

const W = 800;
const H = 450;
const POOL_L = 70;
const POOL_R = 750;
const SPM = (POOL_R - POOL_L) / 50; // pixels per metre
const TOP = 62;
const LANE = 46;
const LANES = 8;
const PLAYER_LANE = 3; // lane 4

const IDEAL = 0.47; // seconds between arm strokes at race pace
const IMPULSE = 0.376;
// Rushed strokes slip through the water
const strokeEfficiency = (interval) => (interval >= 0.43 ? 1 : Math.max(0.5, 1 - (0.43 - interval) * 3));
const DRAG = 0.19;
const RANGES = { club: [55, 60.5], national: [49.6, 52.5], world: [47.0, 48.4] };
const WR = 46.4;

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const DIVE = ['Space', 'Enter'];
const BREATHE = ['ArrowUp', 'KeyW'];
const TURN = ['ArrowDown', 'KeyS'];

const INFO = {
  title: '100 m freestyle',
  record: `World record ${WR.toFixed(2)}`,
  startLabel: 'Step up on the block',
  againLabel: 'Swim again',
  howTo: [
    'Two lengths of a 50 m pool. Dive with Space on the beep. Going before the beep is a false start.',
    'Alternate ← and → (or A and D) for arm strokes. Hit the green tempo zone (about two strokes a second). Rushing slips water, waiting loses speed.',
    'Watch your air. Press ↑ (or W) to breathe on the next stroke. Turning your head costs a little speed.',
    'At the far wall, press ↓ (or S) about 1.5–2 m out for a flip turn. Too late and you hit the wall.',
  ],
};

const laneY = (i) => TOP + i * LANE + LANE / 2;
const poolX = (d) => POOL_L + (d <= 50 ? d : 100 - d) * SPM;

/** Race distance of a rival at time t: fast dive, steady first length, turn, steady second length. */
function cpuDistance(a, t) {
  const u = t - a.r;
  if (u <= 0) return 0;
  const t15 = 0.118 * a.T;
  const t50 = 0.483 * a.T;
  if (t < t15) {
    const f = clamp(u / (t15 - a.r), 0, 1);
    return 15 * (1 - Math.pow(1 - f, 1.4));
  }
  if (t < t50) return 15 + (35 * (t - t15)) / (t50 - t15);
  return Math.min(100, 50 + (50 * (t - t50)) / (a.T - t50));
}

function createRace(level, nationCode) {
  const { player, rivals } = makeField(nationCode, LANES - 1);
  const lanes = shuffle([...Array(LANES).keys()].filter((i) => i !== PLAYER_LANE));
  const cpu = rivals.map((a, i) => ({
    ...a,
    lane: lanes[i],
    cpu: true,
    T: sampleRange(RANGES[level]),
    r: rand(0.62, 0.74),
    d: 0,
    sp: rand(0, 1),
    finishT: null,
  }));
  const me = {
    ...player,
    lane: PLAYER_LANE,
    cpu: false,
    d: 0,
    v: 0,
    mode: 'block',
    modeT: 0,
    react: null,
    lastStroke: 0,
    side: null,
    o2: 1,
    breathPending: false,
    breathT: 0,
    sp: 0,
    breakout: 12,
    finishT: null,
    split: null,
    strokes: 0,
  };
  return {
    phase: 'marks',
    t: 0,
    beepAt: 1.6 + rand(0.8, 1.6),
    raceT: 0,
    athletes: [...cpu, me].sort((a, b) => a.lane - b.lane),
    me,
    wr: { r: 0.62, T: WR },
    msg: null,
    msgT: 0,
    endAt: null,
    reported: false,
    ripples: [],
  };
}

function say(g, msg, color = '#fff', time = 1.4) {
  g.msg = { text: msg, color };
  g.msgT = time;
}

/** Swimmer seen from above. dir = +1 swimming right, −1 left. */
function drawSwimmer(ctx, x, y, dir, mode, sp, look, highlight, breath) {
  const under = mode === 'under' || mode === 'turn';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = under ? 0.45 : 1;
  if (mode === 'block') {
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.kit;
    ctx.beginPath();
    ctx.arc(-1, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const len = 1.8 * SPM;
  // Body and legs
  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.ellipse(-len * 0.35, 0, len * 0.42, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(-len * 0.45, 0, len * 0.16, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arms: streamlined underwater, alternating windmill at the surface
  ctx.strokeStyle = look.skin;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  if (under || mode === 'dive') {
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(12, -1);
    ctx.moveTo(-2, 2);
    ctx.lineTo(12, 1);
    ctx.stroke();
  } else {
    for (const [side, off] of [
      [-1, 0],
      [1, 0.5],
    ]) {
      const ph = (sp + off) % 1;
      const reach = Math.cos(ph * Math.PI * 2) * 13;
      const lift = ph > 0.5 ? 3 : 0;
      ctx.beginPath();
      ctx.moveTo(-3, side * 4);
      ctx.lineTo(-3 + reach, side * (6 + lift));
      ctx.stroke();
    }
  }
  // Head with cap in national colours
  ctx.fillStyle = look.kit;
  ctx.beginPath();
  ctx.ellipse(3, breath ? -2 : 0, 5.5, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.trim;
  ctx.fillRect(0, (breath ? -2 : 0) - 1, 3, 2);
  if (highlight) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(3, breath ? -2 : 0, 8, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // Wake behind the swimmer
  if (!under && mode !== 'dive') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let k = 1; k <= 5; k++) {
      ctx.beginPath();
      ctx.arc(x - dir * (len * 0.7 + k * 5), y + Math.sin(sp * 12 + k) * 3, 2.2 - k * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const Swimming = ({ championship }) => {
  const input = useGameInput();
  const session = useEventSession('100free', { lowerIsBetter: true, championship });
  const game = useRef(null);

  const start = () => {
    unlockAudio();
    input.clear();
    game.current = createRace(session.level, session.nation);
    session.setRows(null);
    session.setStage('live');
  };

  const report = (g) => {
    g.reported = true;
    const me = g.me;
    const rows = g.athletes.map((a) => {
      const base = { name: a.name, nation: a.nation, isPlayer: a.isPlayer };
      if (a.cpu) {
        return { ...base, mark: timeMark(a.T), tie: a.T, display: fmtTime(a.T), note: `50 m ${fmtTime(0.483 * a.T)}` };
      }
      if (g.falseStart) return { ...base, mark: null, display: 'DSQ', note: 'False start' };
      if (me.finishT == null) return { ...base, mark: null, display: 'DNF', note: '' };
      const mark = timeMark(me.finishT);
      const rec = recordNote(mark, { best: session.best, wr: WR, lowerIsBetter: true });
      return {
        ...base,
        mark,
        tie: me.finishT,
        display: fmtTime(mark),
        note: [rec, `RT ${me.react.toFixed(2)}`, me.split ? `50 m ${fmtTime(me.split)}` : ''].filter(Boolean).join(' · '),
      };
    });
    if (!g.falseStart && me.finishT != null) session.submitBest(timeMark(me.finishT));
    session.setRows(rankRows(rows, true));
    session.setStage('done');
  };

  const startTurn = (g, me, quality) => {
    me.mode = 'turn';
    me.modeT = 0;
    me.turnFrom = me.d;
    const q = {
      perfect: { dur: 0.75, push: 3.0, msg: 'Perfect flip turn', color: '#86efac' },
      good: { dur: 0.85, push: 2.6, msg: 'Good turn', color: '#fff' },
      early: { dur: 1.15, push: 2.0, msg: 'Turned too early', color: '#fde047' },
      late: { dur: 1.0, push: 2.3, msg: 'Late turn: jammed into the wall', color: '#fde047' },
      wall: { dur: 1.5, push: 2.1, msg: 'Missed the turn: hit the wall', color: '#f87171' },
    }[quality];
    me.turnDur = q.dur;
    me.pushV = q.push;
    say(g, q.msg, q.color);
  };

  const update = (g, dt) => {
    g.t += dt;
    g.msgT = Math.max(0, g.msgT - dt);
    const me = g.me;
    const left = input.consume(...LEFT);
    const right = input.consume(...RIGHT);
    const dive = input.consume(...DIVE);
    const breathe = input.consume(...BREATHE);
    const turn = input.consume(...TURN);

    if (g.phase === 'marks') {
      if (g.t > 1.6 && dive) {
        g.falseStart = true;
        g.phase = 'over';
        g.endAt = g.t + 1.8;
        say(g, 'False start! You left before the beep.', '#f87171', 2);
        return;
      }
      if (g.t >= g.beepAt) {
        g.phase = 'race';
        sfxBeep(1046, 0.4);
      }
      return;
    }
    if (g.phase === 'over') {
      if (g.t >= g.endAt && !g.reported) report(g);
      return;
    }

    g.raceT += dt;
    const T = g.raceT;

    for (const a of g.athletes) {
      if (!a.cpu) continue;
      a.d = cpuDistance(a, T);
      a.sp += dt * 1.05;
      if (a.finishT == null && T >= a.T) a.finishT = a.T;
    }

    // Player
    me.modeT += dt;
    if (me.mode === 'block') {
      if (dive) {
        me.react = T - dt / 2;
        me.mode = 'push';
        me.modeT = 0;
      }
    } else if (me.mode === 'push') {
      if (me.modeT >= 0.38) {
        me.mode = 'dive';
        me.modeT = 0;
      }
    } else if (me.mode === 'dive') {
      me.d = 3.8 * clamp(me.modeT / 0.34, 0, 1);
      if (me.modeT >= 0.34) {
        me.mode = 'under';
        me.v = 4.4;
        me.breakout = 12;
        sfxSplash();
        g.ripples.push({ d: me.d, y: laneY(me.lane), t: 0 });
      }
    } else if (me.mode === 'under') {
      me.v += (0.94 - 0.15 * me.v * me.v) * dt;
      me.d += me.v * dt;
      if (me.d >= me.breakout) {
        me.mode = 'swim';
        me.lastStroke = T - IDEAL;
      }
    } else if (me.mode === 'swim') {
      for (const [hit, side] of [
        [left, 'L'],
        [right, 'R'],
      ]) {
        if (!hit) continue;
        if (side === me.side) {
          say(g, 'Same arm twice: stroke lost', '#fde047', 0.8);
          continue;
        }
        const interval = T - me.lastStroke;
        const fatigue = 1 - 0.07 * (me.d / 100);
        const air = me.o2 < 0.3 ? 0.55 + 1.5 * me.o2 : 1;
        let imp = IMPULSE * Math.min(1, interval / IDEAL) * strokeEfficiency(interval) * fatigue * air;
        if (me.breathPending) {
          imp *= 0.88;
          me.o2 = 1;
          me.breathPending = false;
          me.breathT = 0.45;
        }
        me.v += imp;
        me.lastStroke = T;
        me.side = side;
        me.strokes++;
        me.sp = side === 'L' ? 0 : 0.5;
      }
      if (breathe) me.breathPending = true;
      me.v -= DRAG * me.v * me.v * dt;
      me.o2 = Math.max(0, me.o2 - 0.1 * dt);
      me.d += me.v * dt;
      me.sp += dt * 1.05;
      // Turn at the 50 m wall
      if (me.d < 50) {
        const toWall = 50 - me.d;
        if (turn && toWall < 3.6) {
          startTurn(g, me, toWall >= 1.5 && toWall <= 2.1 ? 'perfect' : toWall >= 1.0 && toWall <= 2.6 ? 'good' : toWall > 2.6 ? 'early' : 'late');
        } else if (toWall < 0.3) {
          startTurn(g, me, 'wall');
        }
      }
    } else if (me.mode === 'turn') {
      me.d = lerp(me.turnFrom, 50, clamp(me.modeT / me.turnDur, 0, 1));
      if (me.modeT >= me.turnDur) {
        me.d = 50;
        me.mode = 'under';
        me.v = me.pushV;
        me.breakout = 57;
      }
    }
    me.breathT = Math.max(0, me.breathT - dt);
    if (me.split == null && me.d >= 50) me.split = T;

    if (me.finishT == null && me.d >= 100) {
      const over = me.d - 100;
      me.finishT = T - over / Math.max(me.v, 0.5);
      me.d = 100;
      me.mode = 'done';
      const place = 1 + g.athletes.filter((a) => a.cpu && a.T < me.finishT).length;
      say(g, `${ordinal(place)} · ${fmtTime(me.finishT)}`, place <= 3 ? '#fde047' : '#fff', 3);
    }

    if (g.athletes.every((a) => a.finishT != null) && g.endAt == null) g.endAt = T + 1.6;
    if (me.finishT == null && T > 150) g.endAt = T;
    if (g.endAt != null && T >= g.endAt && !g.reported) report(g);
  };

  const drawPool = (ctx, g) => {
    // Deck
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(0, 0, W, H);
    // Water
    const water = ctx.createLinearGradient(0, TOP, 0, TOP + LANES * LANE);
    water.addColorStop(0, '#0e7490');
    water.addColorStop(1, '#0891b2');
    ctx.fillStyle = water;
    ctx.fillRect(POOL_L, TOP, POOL_R - POOL_L, LANES * LANE);
    // Caustic shimmer
    const time = g ? g.t : 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      ctx.beginPath();
      for (let x = POOL_L; x <= POOL_R; x += 20) {
        const y = TOP + 14 + k * 27 + Math.sin(x * 0.03 + time * 1.3 + k) * 5;
        if (x === POOL_L) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Lane lines on the bottom, with T-marks 2 m from each wall
    ctx.fillStyle = 'rgba(15,23,42,0.45)';
    for (let i = 0; i < LANES; i++) {
      const y = laneY(i);
      ctx.fillRect(POOL_L + 2 * SPM, y - 2, (POOL_R - POOL_L) - 4 * SPM, 4);
      ctx.fillRect(POOL_L + 2 * SPM - 2, y - 8, 4, 16);
      ctx.fillRect(POOL_R - 2 * SPM - 2, y - 8, 4, 16);
    }
    // Lane ropes: red near the walls, red marks at 15 m, blue and white in between
    for (let i = 1; i < LANES; i++) {
      const y = TOP + i * LANE;
      for (let x = POOL_L + 3; x < POOL_R; x += 7) {
        const m = (x - POOL_L) / SPM;
        const red = m < 5 || m > 45 || Math.abs(m - 15) < 0.4 || Math.abs(m - 35) < 0.4;
        ctx.fillStyle = red ? '#dc2626' : Math.floor(x / 7) % 2 ? '#1d4ed8' : '#f8fafc';
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Backstroke flags 5 m from each wall
    for (const m of [5, 45]) {
      const x = POOL_L + m * SPM;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, TOP - 6);
      ctx.lineTo(x, TOP + LANES * LANE + 6);
      ctx.stroke();
      for (let y = TOP; y < TOP + LANES * LANE; y += 12) {
        ctx.fillStyle = Math.floor(y / 12) % 2 ? '#ef4444' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x, y + 6);
        ctx.fill();
      }
    }
    // Walls with touch pads, and the starting blocks
    ctx.fillStyle = '#facc15';
    ctx.fillRect(POOL_L - 3, TOP, 3, LANES * LANE);
    ctx.fillRect(POOL_R, TOP, 3, LANES * LANE);
    for (let i = 0; i < LANES; i++) {
      const y = laneY(i);
      ctx.fillStyle = '#f5f5f4';
      ctx.fillRect(POOL_L - 30, y - 13, 24, 26);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(POOL_L - 30, y - 13, 24, 5);
      text(ctx, String(i + 1), POOL_L - 18, y + 4, { size: 12, color: '#1c1917', weight: 800 });
      text(ctx, String(i + 1), POOL_R + 24, y, { size: 13, color: '#44403c', weight: 800 });
    }
  };

  const draw = (ctx, g) => {
    drawPool(ctx, g);
    if (!g) return;
    const T = g.raceT;
    // World-record pace line
    if (g.phase === 'race' && T > 1) {
      const wrD = cpuDistance(g.wr, T);
      if (wrD < 100) {
        const x = poolX(wrD);
        ctx.fillStyle = 'rgba(34,197,94,0.85)';
        ctx.fillRect(x - 1.5, TOP, 3, LANES * LANE);
        panel(ctx, x - 16, TOP - 16, 32, 14, 0.8);
        text(ctx, 'WR', x, TOP - 9, { size: 9, color: '#86efac', weight: 800 });
      }
    }
    // Entry ripples
    for (const r of g.ripples) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.6 - r.t)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(poolX(r.d), r.y, 6 + r.t * 30, 4 + r.t * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const a of g.athletes) {
      const y = laneY(a.lane);
      let mode;
      const dir = a.d < 50 || (!a.cpu && a.mode === 'turn') ? 1 : -1;
      if (a.cpu) {
        const u = T - a.r;
        if (g.phase !== 'race' || u <= 0) mode = 'block';
        else if (a.d < 3.8) mode = 'dive';
        else if (a.d < 12 || (a.d >= 50 && a.d < 56)) mode = 'under';
        else mode = 'swim';
        if (a.finishT != null) mode = 'swim';
      } else {
        mode = a.mode === 'push' ? 'block' : a.mode === 'done' ? 'swim' : a.mode;
      }
      const x = mode === 'block' ? POOL_L - 18 : poolX(a.d);
      const sp = a.finishT != null ? 0.25 : a.sp;
      drawSwimmer(ctx, x, y, dir, mode, sp, { kit: a.nation.kit, trim: a.nation.trim, skin: a.skin }, a.isPlayer, !a.cpu && a.breathT > 0);
      // Finishing places at the wall, TV style
      if (a.finishT != null) {
        const place = 1 + g.athletes.filter((b) => b.finishT != null && b.finishT < a.finishT).length;
        panel(ctx, POOL_L + 6, y - 11, 64, 22, 0.85);
        text(ctx, place <= 3 ? MEDALS[place - 1] : ordinal(place), POOL_L + 20, y + 1, { size: 12, weight: 800 });
        text(ctx, fmtTime(a.finishT), POOL_L + 64, y + 1, { size: 11, align: 'right', weight: 700, color: a.isPlayer ? '#facc15' : '#fff' });
      }
    }
    hud(ctx, g);
  };

  const hud = (ctx, g) => {
    const me = g.me;
    panel(ctx, 8, 6, 250, 50);
    text(ctx, `100 M FREESTYLE · ${levelLabel(session.level).toUpperCase()}`, 18, 20, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    const clock = me.finishT ?? (g.phase === 'race' ? g.raceT : 0);
    text(ctx, fmtTime(clock), 18, 42, { size: 22, align: 'left', font: '800 22px ui-monospace, SFMono-Regular, Menlo, monospace' });
    if (me.split != null) text(ctx, `50 m ${fmtTime(me.split)}`, 248, 42, { size: 12, align: 'right', color: '#e5e7eb' });

    // Stroke tempo: time since the last stroke, with the ideal window
    panel(ctx, 268, 6, 240, 50);
    text(ctx, 'TEMPO', 278, 20, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    const since = me.mode === 'swim' ? g.raceT - me.lastStroke : 0;
    meter(ctx, 278, 30, 150, 10, since / 0.8, { zone: [0.43 / 0.8, 0.53 / 0.8], color: since > 0.53 ? '#f87171' : '#38bdf8' });
    text(ctx, me.mode === 'under' ? 'Underwater' : me.mode === 'turn' ? 'Turning' : `${(me.v * 3.6).toFixed(1)} km/h`, 498, 35, {
      size: 11,
      align: 'right',
      color: '#e5e7eb',
    });
    text(ctx, `Strokes ${me.strokes}`, 278, 49, { size: 10, align: 'left', color: '#cbd5e1', weight: 500 });

    panel(ctx, 518, 6, 274, 50);
    text(ctx, 'AIR', 528, 20, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    meter(ctx, 528, 30, 120, 10, me.o2, { color: me.o2 < 0.3 ? '#f87171' : '#a5f3fc' });
    text(ctx, me.breathPending ? 'Breath on next stroke' : me.o2 < 0.3 ? 'Breathe! (↑)' : '', 528, 49, {
      size: 10,
      align: 'left',
      color: me.o2 < 0.3 ? '#fca5a5' : '#86efac',
    });
    if (me.d < 50 && me.mode === 'swim') {
      const toWall = 50 - me.d;
      text(ctx, `Wall ${toWall.toFixed(1)} m`, 782, 35, { size: 13, align: 'right', weight: 800, color: toWall < 2.7 ? '#fde047' : '#fff' });
    }

    if (g.phase === 'marks') {
      const call = g.t < 1.6 ? 'Step up…' : 'Take your marks…';
      banner(ctx, call, (POOL_L + POOL_R) / 2, TOP + LANE * 4, { size: 26 });
    }
    if (g.phase === 'race' && me.mode === 'block' && g.raceT < 2) {
      banner(ctx, 'DIVE! (Space)', (POOL_L + POOL_R) / 2, TOP + LANE * 4, { size: 30, color: '#fde047' });
    }
    if (g.msgT > 0 && g.msg) {
      banner(ctx, g.msg.text, (POOL_L + POOL_R) / 2, TOP + LANE * 4, { size: 24, color: g.msg.color, alpha: Math.min(1, g.msgT * 2) });
    }
  };

  const onFrame = (ctx, dt) => {
    const g = game.current;
    if (g && session.stage === 'live') {
      update(g, dt);
      for (const r of g.ripples) r.t += dt;
      g.ripples = g.ripples.filter((r) => r.t < 0.7);
    }
    draw(ctx, g);
    input.endFrame();
  };

  return (
    <div>
      <SessionBar
        session={session}
        stats={[
          ['Event', '100 m freestyle'],
          ['Personal best', session.best != null ? fmtTime(session.best) : '—'],
          ['World record', fmtTime(WR)],
        ]}
      />
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        <StageOverlay session={session} info={INFO} onStart={start} />
      </GameCanvas>
      <TouchControls
        input={input}
        left={[
          { code: 'ArrowLeft', label: 'Left' },
          { code: 'Space', label: 'Dive' },
        ]}
        right={[
          { code: 'ArrowUp', label: 'Breathe' },
          { code: 'ArrowDown', label: 'Turn' },
          { code: 'ArrowRight', label: 'Right' },
        ]}
      />
      {session.rows && <ResultsTable rows={session.rows} title={`100 m freestyle · ${levelLabel(session.level)}`} />}
    </div>
  );
};

export default Swimming;
