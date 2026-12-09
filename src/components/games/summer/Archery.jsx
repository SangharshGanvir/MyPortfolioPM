import { useRef } from 'react';
import { GameCanvas, TouchControls } from '../shared/ui';
import { useGameInput } from '../shared/hooks';
import { clamp, easeOut, hash01, rand, roundRect, text } from '../shared/utils';
import { levelLabel, makeField, rankRows, recordNote, sfxThud, unlockAudio, useEventSession } from './common';
import { banner, panel } from './render';
import { ResultsTable, SessionBar, StageOverlay } from './ui';

const W = 800;
const H = 450;
const CX = 380;
const CY = 220;
const R_CM = 61; // 122 cm face
const PXCM = 118 / R_CM;
const ARROWS = 10;
const ARROW_TIME = 30;
const DRAW_TIME = 0.8;
const FLIGHT = 0.95;
const SWAY = 7.5; // cm
const DRIFT = 4; // cm of drift per m/s of crosswind at 70 m
const RANGES = { club: [7.6, 8.6], national: [8.7, 9.35], world: [9.3, 9.75] };

const RING_COLORS = ['#f5f5f5', '#f5f5f5', '#111827', '#111827', '#2563eb', '#2563eb', '#dc2626', '#dc2626', '#facc15', '#facc15'];
const valueColor = (v) => (v === 'M' ? '#52525b' : RING_COLORS[(v === 'X' ? 10 : v) - 1]);
const points = (v) => (v === 'X' ? 10 : v === 'M' ? 0 : v);

const INFO = {
  title: 'Archery · 70 m',
  record: 'Perfect score 100',
  startLabel: 'Take your position',
  againLabel: 'Shoot again',
  howTo: [
    'Ten arrows at a 122 cm target 70 m away. Gold is 9–10, the inner gold ring is X.',
    'Hold Space (or press and hold on the target) to draw. Aim with the arrow keys (or by moving the pointer), then let go to shoot.',
    'Your sight sways with your heartbeat, and sways more the longer you hold at full draw.',
    'Watch the wind flag. A crosswind pushes the arrow about 4 cm per m/s, so aim into it.',
    'An arrow touching a line scores the higher ring. You have 30 seconds per arrow.',
  ],
};

function scoreAt(x, y) {
  const r = Math.hypot(x, y) - 0.4; // line-cutter: the shaft touching a line counts
  if (r > R_CM) return 'M';
  if (r <= 3.05) return 'X';
  return Math.max(1, 10 - Math.floor(r / 6.1));
}

function rivalArrow(mu) {
  const v = Math.round(mu + rand(-1, 1) + rand(-0.6, 0.6));
  if (v >= 10) return Math.random() < 0.45 ? 'X' : 10;
  return Math.max(1, v);
}

function newArrow(g) {
  g.phase = 'ready';
  g.t = 0;
  g.clock = ARROW_TIME;
  g.aim = { x: 0, y: 0 };
  g.aimTarget = null;
  g.wind = clamp(g.baseWind + rand(-1, 1), -4, 4);
  g.phases = Array.from({ length: 6 }, () => rand(0, Math.PI * 2));
}

const Archery = ({ championship }) => {
  const input = useGameInput();
  const session = useEventSession('archery', { lowerIsBetter: false, championship });
  const game = useRef(null);

  const start = () => {
    unlockAudio();
    input.clear();
    const { player, rivals } = makeField(session.nation, 7);
    const range = RANGES[session.level];
    const g = {
      player,
      rivals: rivals.map((r) => {
        const mu = rand(range[0], range[1]);
        return { ...r, arrows: Array.from({ length: ARROWS }, () => rivalArrow(mu)) };
      }),
      arrows: [],
      hits: [],
      baseWind: (Math.random() < 0.5 ? -1 : 1) * rand(0.8, 2.6),
      time: 0,
      reported: false,
    };
    newArrow(g);
    game.current = g;
    session.setRows(null);
    session.setStage('live');
  };

  const report = (g) => {
    if (g.reported) return;
    g.reported = true;
    g.phase = 'over';
    const tally = (arr) => ({
      total: arr.reduce((s, v) => s + points(v), 0),
      xs: arr.filter((v) => v === 'X').length,
      tens: arr.filter((v) => v === 'X' || v === 10).length,
    });
    const series = (arr) => arr.map((v) => String(v)).join(' ');
    const rows = g.rivals.map((r) => {
      const t = tally(r.arrows);
      return {
        name: r.name,
        nation: r.nation,
        isPlayer: false,
        mark: t.total,
        tie: -(t.tens * 100 + t.xs),
        display: String(t.total),
        note: `${t.tens}×10 · ${t.xs}X`,
      };
    });
    const me = tally(g.arrows);
    const rec = recordNote(me.total, { best: session.best, wr: null, lowerIsBetter: false });
    rows.push({
      name: g.player.name,
      nation: g.player.nation,
      isPlayer: true,
      mark: me.total,
      tie: -(me.tens * 100 + me.xs),
      display: String(me.total),
      note: [rec, `${me.tens}×10 · ${me.xs}X`, series(g.arrows)].filter(Boolean).join(' · '),
    });
    session.submitBest(me.total);
    session.setRows(rankRows(rows, false));
    session.setStage('done');
  };

  const sway = (g) => {
    if (g.phase !== 'drawing' && g.phase !== 'anchored') return { x: 0, y: 0 };
    const t = g.time;
    const ph = g.phases;
    const hold = g.phase === 'anchored' ? g.t : 0;
    const amp = SWAY * (1 + Math.max(0, hold - 4) * 0.5);
    const beat = (g.time * 1.25) % 1;
    const heart = beat < 0.12 ? Math.sin((beat / 0.12) * Math.PI) * 0.7 : 0;
    return {
      x: amp * (0.55 * Math.sin(1.9 * t + ph[0]) + 0.3 * Math.sin(3.7 * t + ph[1]) + 0.15 * Math.sin(7.3 * t + ph[2])),
      y: amp * (0.55 * Math.sin(1.6 * t + ph[3]) + 0.3 * Math.sin(3.1 * t + ph[4]) + 0.15 * Math.sin(6.7 * t + ph[5])) - heart,
    };
  };

  // Where the sight is now, in cm from the centre of the target
  const sightAt = (g) => {
    const s = sway(g);
    const raise = g.phase === 'drawing' ? (1 - easeOut(clamp(g.t / DRAW_TIME, 0, 1))) * 70 : 0;
    return { x: g.aim.x + s.x, y: g.aim.y + s.y + raise };
  };

  const loose = (g) => {
    const sight = sightAt(g);
    const early = g.phase === 'drawing' ? 1 - clamp(g.t / DRAW_TIME, 0, 1) : 0;
    const impact = {
      x: sight.x + g.wind * DRIFT + rand(-2.6, 2.6) + rand(-2, 2),
      y: sight.y + early * rand(60, 110) + rand(-2.6, 2.6) + rand(-2, 2),
    };
    g.shot = { from: { x: CX + 30, y: H + 40 }, impact, early: early > 0.05 };
    g.phase = 'flight';
    g.t = 0;
  };

  const update = (g, dt) => {
    g.time += dt;
    g.t += dt;
    g.msgT = Math.max(0, (g.msgT ?? 0) - dt);
    const keyDown = input.isDown('Space');
    const pressed = input.consume('Space');

    // Aim: keys nudge, a pointer pulls the sight towards it
    if (g.phase === 'ready' || g.phase === 'drawing' || g.phase === 'anchored') {
      const sp = 18 * dt;
      if (input.isDown('ArrowLeft', 'KeyA')) g.aim.x -= sp;
      if (input.isDown('ArrowRight', 'KeyD')) g.aim.x += sp;
      if (input.isDown('ArrowUp', 'KeyW')) g.aim.y -= sp;
      if (input.isDown('ArrowDown', 'KeyS')) g.aim.y += sp;
      if (g.aimTarget) {
        const k = Math.min(1, dt / 0.2);
        g.aim.x += (g.aimTarget.x - g.aim.x) * k;
        g.aim.y += (g.aimTarget.y - g.aim.y) * k;
      }
      g.aim.x = clamp(g.aim.x, -90, 90);
      g.aim.y = clamp(g.aim.y, -90, 90);
      g.clock -= dt;
      if (g.clock <= 0) {
        g.arrows.push('M');
        g.msg = { text: 'Time! The arrow scores M', color: '#f87171' };
        g.msgT = 1.4;
        g.phase = 'scored';
        g.t = 0;
        return;
      }
    }

    if (g.phase === 'ready' && (pressed || g.pointerDown)) {
      g.phase = 'drawing';
      g.t = 0;
    } else if (g.phase === 'drawing') {
      if (!keyDown && !g.pointerDown) loose(g);
      else if (g.t >= DRAW_TIME) {
        g.phase = 'anchored';
        g.t = 0;
      }
    } else if (g.phase === 'anchored') {
      if (!keyDown && !g.pointerDown) loose(g);
    } else if (g.phase === 'flight') {
      if (g.t >= FLIGHT) {
        const { impact, early } = g.shot;
        const v = scoreAt(impact.x, impact.y);
        g.arrows.push(v);
        if (v !== 'M') g.hits.push({ ...impact, n: g.arrows.length });
        sfxThud();
        g.msg = {
          text: early ? `${v === 'M' ? 'Miss' : v} — released before full draw` : v === 'M' ? 'Miss' : v === 'X' ? 'X — inner ten!' : `${v}`,
          color: v === 'X' || v === 10 ? '#fde047' : v === 'M' ? '#f87171' : '#fff',
        };
        g.msgT = 1.4;
        g.phase = 'scored';
        g.t = 0;
      }
    } else if (g.phase === 'scored' && g.t > 1.5) {
      if (g.arrows.length >= ARROWS) report(g);
      else newArrow(g);
    }
  };

  const onPointer = (type, x, y, e) => {
    const g = game.current;
    if (!g || session.stage !== 'live') return;
    const target = { x: (x - CX) / PXCM, y: (y - CY) / PXCM };
    if (type === 'down') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      g.pointerDown = true;
      g.aimTarget = target;
    } else if (type === 'move') {
      if (g.pointerDown || e.pointerType === 'mouse') g.aimTarget = target;
    } else if (type === 'up') {
      g.pointerDown = false;
    }
  };

  const drawScene = (ctx, g) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, '#7fb2e5');
    sky.addColorStop(1, '#cfe3f5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 120);
    // Distant tree line
    ctx.fillStyle = '#2f5d3a';
    ctx.beginPath();
    ctx.moveTo(0, 120);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, 96 - hash01(x) * 22);
    ctx.lineTo(W, 120);
    ctx.fill();
    // Field with mown stripes
    ctx.fillStyle = '#5f9c4a';
    ctx.fillRect(0, 120, W, H - 120);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      const y0 = 120 + i * i * 4.4;
      const y1 = 120 + (i + 1) * (i + 1) * 4.4;
      ctx.fillRect(0, y0, W, y1 - y0);
    }
    // Neighbouring targets in the distance
    for (const dx of [-300, 320]) {
      ctx.fillStyle = '#d6c08a';
      ctx.fillRect(CX + dx - 34, CY - 60, 68, 68);
      for (let r = 5; r >= 1; r--) {
        ctx.fillStyle = ['#facc15', '#dc2626', '#2563eb', '#111827', '#f5f5f5'][r - 1];
        ctx.beginPath();
        ctx.arc(CX + dx, CY - 26, r * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Target stand and straw boss
    ctx.strokeStyle = '#7c5a36';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(CX - 110, CY + 150);
    ctx.lineTo(CX - 150, H + 10);
    ctx.moveTo(CX + 110, CY + 150);
    ctx.lineTo(CX + 150, H + 10);
    ctx.stroke();
    ctx.fillStyle = '#d6bf86';
    roundRect(ctx, CX - 150, CY - 150, 300, 300, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(CX - 150, CY - 140 + i * 21);
      ctx.lineTo(CX + 150, CY - 140 + i * 21 + 6);
      ctx.stroke();
    }
    // Face: ten scoring rings plus the inner X ring
    for (let ring = 1; ring <= 10; ring++) {
      const r = (R_CM - (ring - 1) * 6.1) * PXCM;
      ctx.fillStyle = RING_COLORS[ring - 1];
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ring === 3 || ring === 4 ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(CX, CY, 3.05 * PXCM, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CX - 3, CY);
    ctx.lineTo(CX + 3, CY);
    ctx.moveTo(CX, CY - 3);
    ctx.lineTo(CX, CY + 3);
    ctx.stroke();
    // Target number
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(CX - 18, CY - 182, 36, 26);
    text(ctx, '7', CX, CY - 168, { size: 18, color: '#111', weight: 800 });

    // Wind flag on a pole
    const wind = g ? g.wind + 0.4 * Math.sin(g.time * 0.7) : 0.8;
    const fx = 245;
    const fy = 128;
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(fx - 2, fy, 4, 170);
    const len = 22 + Math.min(4, Math.abs(wind)) * 10;
    const dir = wind >= 0 ? 1 : -1;
    const time = g?.time ?? 0;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const droop = (1 - Math.min(1, Math.abs(wind) / 3)) * u * 26;
      ctx.lineTo(fx + dir * len * u, fy + droop + Math.sin(time * 9 + u * 6) * 3 * u);
    }
    for (let i = 8; i >= 0; i--) {
      const u = i / 8;
      const droop = (1 - Math.min(1, Math.abs(wind) / 3)) * u * 26;
      ctx.lineTo(fx + dir * len * u, fy + 18 + droop + Math.sin(time * 9 + u * 6) * 3 * u);
    }
    ctx.fill();
  };

  const drawArrowHit = (ctx, x, y, n) => {
    const fl = ['#ef4444', '#22c55e', '#3b82f6'][n % 3];
    ctx.strokeStyle = fl;
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + n;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  };

  const draw = (ctx, g) => {
    drawScene(ctx, g);
    if (!g) return;
    for (const h of g.hits) drawArrowHit(ctx, CX + h.x * PXCM, CY + h.y * PXCM, h.n);

    // Arrow in flight, seen from behind and shrinking into the distance
    if (g.phase === 'flight') {
      const u = clamp(g.t / FLIGHT, 0, 1);
      const e = 1 - Math.pow(1 - u, 2.2);
      const tx = CX + g.shot.impact.x * PXCM;
      const ty = CY + g.shot.impact.y * PXCM;
      const x = g.shot.from.x + (tx - g.shot.from.x) * e;
      const y = g.shot.from.y + (ty - g.shot.from.y) * e - Math.sin(u * Math.PI) * 30;
      const size = 34 * (1 - e) + 3;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(1.5, size / 8);
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3 + u * 6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
        ctx.stroke();
      }
    }

    // Sight ring and pin
    if (g.phase === 'ready' || g.phase === 'drawing' || g.phase === 'anchored') {
      const s = sightAt(g);
      const x = CX + s.x * PXCM;
      const y = CY + s.y * PXCM;
      ctx.strokeStyle = g.phase === 'anchored' ? 'rgba(34,197,94,0.95)' : 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 34, y);
      ctx.lineTo(x - 26, y);
      ctx.moveTo(x + 26, y);
      ctx.lineTo(x + 34, y);
      ctx.moveTo(x, y + 26);
      ctx.lineTo(x, y + 40);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    hud(ctx, g);
  };

  const hud = (ctx, g) => {
    const total = g.arrows.reduce((s, v) => s + points(v), 0);
    panel(ctx, 12, 10, 220, 92);
    text(ctx, `ARCHERY 70 M · ${levelLabel(session.level).toUpperCase()}`, 24, 26, { size: 11, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, `Arrow ${Math.min(g.arrows.length + 1, ARROWS)} of ${ARROWS}`, 24, 50, { size: 18, align: 'left', weight: 800 });
    text(ctx, `${total}`, 220, 50, { size: 24, align: 'right', weight: 800, color: '#fde047' });
    const clock = Math.max(0, Math.ceil(g.clock));
    const live = g.phase === 'ready' || g.phase === 'drawing' || g.phase === 'anchored';
    text(ctx, live ? `Time ${clock} s` : ' ', 24, 76, { size: 12, align: 'left', color: clock <= 10 ? '#fca5a5' : '#e5e7eb' });
    const holdText = g.phase === 'anchored' ? (g.t > 4 ? 'Shaking — shoot!' : 'Full draw') : g.phase === 'drawing' ? 'Drawing…' : '';
    text(ctx, holdText, 220, 76, { size: 12, align: 'right', color: g.t > 4 && g.phase === 'anchored' ? '#fca5a5' : '#86efac' });

    // Wind readout
    panel(ctx, 52, 120, 140, 40);
    text(ctx, 'WIND', 64, 140, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    text(ctx, `${g.wind >= 0 ? '→' : '←'} ${Math.abs(g.wind).toFixed(1)} m/s`, 180, 140, { size: 13, align: 'right', weight: 700 });

    // Score card
    panel(ctx, W - 196, 10, 184, 74);
    text(ctx, 'SCORE CARD', W - 184, 26, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    for (let i = 0; i < ARROWS; i++) {
      const v = g.arrows[i];
      const x = W - 172 + (i % 5) * 33;
      const y = 46 + Math.floor(i / 5) * 26;
      ctx.fillStyle = v ? valueColor(v) : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      if (v) {
        const dark = v === 'X' || v === 10 || v === 9 || v === 1 || v === 2;
        text(ctx, String(v), x, y + 1, { size: 11, weight: 800, color: dark ? '#111' : '#fff' });
      }
    }

    // Live standings after the same number of arrows
    const n = g.arrows.length;
    const standings = [
      ...g.rivals.map((r) => ({ code: r.nation.code, total: r.arrows.slice(0, n).reduce((s, v) => s + points(v), 0), me: false })),
      { code: g.player.nation.code, total, me: true },
    ].sort((a, b) => b.total - a.total);
    panel(ctx, W - 196, 94, 184, 116);
    text(ctx, `STANDINGS · ${n} ARROW${n === 1 ? '' : 'S'}`, W - 184, 110, { size: 10, align: 'left', color: '#93c5fd', weight: 700 });
    standings.slice(0, 4).forEach((s, i) => {
      const y = 132 + i * 20;
      text(ctx, `${i + 1}. ${s.me ? 'You' : s.code}`, W - 184, y, { size: 12, align: 'left', color: s.me ? '#facc15' : '#fff', weight: s.me ? 800 : 500 });
      text(ctx, String(s.total), W - 24, y, { size: 12, align: 'right', color: s.me ? '#facc15' : '#fff', weight: 700 });
    });

    if (g.phase === 'ready') {
      banner(ctx, 'Hold Space (or press on the target) to draw', CX, H - 40, { size: 16 });
    }
    if (g.msgT > 0 && g.msg) {
      banner(ctx, g.msg.text, CX, H - 40, { size: 26, color: g.msg.color, alpha: Math.min(1, g.msgT * 2) });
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
          ['Event', 'Archery 70 m'],
          ['Personal best', session.best != null ? String(session.best) : '—'],
          ['Maximum', '100'],
        ]}
      />
      <GameCanvas width={W} height={H} onFrame={onFrame} onPointer={onPointer}>
        <StageOverlay session={session} info={INFO} onStart={start} />
      </GameCanvas>
      <TouchControls input={input} dpad right={[{ code: 'Space', label: 'Draw' }]} />
      {session.rows && <ResultsTable rows={session.rows} title={`Archery 70 m · ${levelLabel(session.level)}`} />}
    </div>
  );
};

export default Archery;
