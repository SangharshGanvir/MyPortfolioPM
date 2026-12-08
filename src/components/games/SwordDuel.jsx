import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, TouchControls } from './shared/ui';
import { useGameInput } from './shared/hooks';
import { circle, clamp, lerp, line, rand, roundRect, text } from './shared/utils';

const W = 800;
const H = 400;
const GROUND = 335;
const ROUND_TIME = 60;
const WINS_NEEDED = 2;

const ATTACKS = {
  light: { windup: 0.13, active: 0.1, recover: 0.22, dmg: 8, range: 82, stam: 12, knock: 160 },
  heavy: { windup: 0.38, active: 0.12, recover: 0.45, dmg: 20, range: 96, stam: 26, knock: 320 },
};
const LEVELS = {
  easy: { react: 0.22, block: 0.3, aggr: 0.35, think: 0.45, parry: false },
  normal: { react: 0.12, block: 0.55, aggr: 0.5, think: 0.3, parry: false },
  hard: { react: 0.07, block: 0.8, aggr: 0.6, think: 0.2, parry: true },
};
const KEYS_SOLO = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp'],
  light: ['KeyF', 'KeyJ'], heavy: ['KeyG', 'KeyK'], block: ['KeyH', 'KeyL'],
};
const KEYS_P1 = { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], light: ['KeyF'], heavy: ['KeyG'], block: ['KeyH'] };
const KEYS_P2 = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], light: ['KeyJ'], heavy: ['KeyK'], block: ['KeyL'],
};
const NO_INPUT = { left: false, right: false, jump: false, light: false, heavy: false, block: false };

const makeFighter = (x, facing, color, name, canParry) => ({
  x, y: 0, vy: 0, vx: 0, facing, color, name, canParry, hp: 100, st: 100, state: 'idle', timer: 0,
  atk: null, hitDone: false, blockT: 0, walk: 0, moving: false, flash: 0, ai: {},
});

function freshFighters(mode, level) {
  return [
    makeFighter(230, 1, '#3b82f6', mode === 'pvp' ? 'Player 1' : 'You', true),
    makeFighter(570, -1, '#ef4444', mode === 'pvp' ? 'Player 2' : 'CPU', mode === 'pvp' || LEVELS[level].parry),
  ];
}

function newMatch(mode, level, demo = false) {
  return {
    mode, level, round: 1, wins: [0, 0], fighters: freshFighters(mode, level), phase: demo ? 'demo' : 'intro',
    phaseT: 1.6, clock: ROUND_TIME, sparks: [], msg: '', msgT: 0, over: false, winner: null, time: 0,
  };
}

const readKeys = (input, map) => ({
  left: input.isDown(...map.left),
  right: input.isDown(...map.right),
  jump: input.consume(...map.jump),
  light: input.consume(...map.light),
  heavy: input.consume(...map.heavy),
  block: input.isDown(...map.block),
});

function say(g, msg) {
  g.msg = msg;
  g.msgT = 1.1;
}

function sparks(g, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(80, 320);
    g.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rand(0.25, 0.5), color });
  }
}

function tryHit(a, d, g) {
  const A = ATTACKS[a.atk];
  const dx = (d.x - a.x) * a.facing;
  if (dx < 0 || dx > A.range || Math.abs(d.y - a.y) > 70 || d.state === 'ko') return;
  a.hitDone = true;
  const hx = a.x + a.facing * 55;
  const hy = GROUND - 80 - a.y;
  const facingAttacker = d.facing === -a.facing;

  if (d.state === 'block' && facingAttacker) {
    if (d.canParry && d.blockT < 0.15) {
      a.state = 'stun';
      a.timer = 0.75;
      sparks(g, hx, hy, '#facc15', 18);
      say(g, 'PARRY!');
      return;
    }
    d.hp -= A.dmg * (a.atk === 'heavy' ? 0.35 : 0.1);
    d.st -= a.atk === 'heavy' ? 34 : 14;
    d.vx = a.facing * A.knock * 0.6;
    sparks(g, hx, hy, '#bfdbfe', 10);
    if (d.st <= 0) {
      d.st = 0;
      d.state = 'stun';
      d.timer = 0.9;
      say(g, 'GUARD BREAK!');
    }
  } else {
    const counter = d.state === 'windup';
    d.hp -= A.dmg * (counter ? 1.3 : 1);
    d.state = 'hit';
    d.timer = a.atk === 'heavy' ? 0.42 : 0.24;
    d.vx = a.facing * A.knock;
    d.flash = 0.15;
    sparks(g, hx, hy, '#f87171', counter ? 20 : 12);
    if (counter) say(g, 'COUNTER!');
  }
  if (d.hp <= 0) {
    d.hp = 0;
    d.state = 'ko';
  }
}

function updateFighter(f, c, o, dt, g) {
  f.flash = Math.max(0, f.flash - dt);
  f.moving = false;
  const busy = ['windup', 'active', 'recover', 'stun', 'hit'].includes(f.state);
  f.st = Math.min(100, f.st + (busy || f.state === 'block' ? 6 : 20) * dt);

  if (f.state === 'ko') {
    // fall through to physics only
  } else if (busy) {
    f.timer -= dt;
    if (f.state === 'active' && !f.hitDone) tryHit(f, o, g);
    if (f.timer <= 0) {
      if (f.state === 'windup') {
        f.state = 'active';
        f.timer = ATTACKS[f.atk].active;
        f.hitDone = false;
      } else if (f.state === 'active') {
        f.state = 'recover';
        f.timer = ATTACKS[f.atk].recover;
      } else {
        f.state = 'idle';
      }
    }
  } else {
    f.facing = o.x > f.x ? 1 : -1;
    if (c.block && f.st > 1 && f.y === 0) {
      if (f.state !== 'block') {
        f.state = 'block';
        f.blockT = 0;
      }
      f.blockT += dt;
    } else {
      f.state = 'idle';
      const atk = c.heavy ? 'heavy' : c.light ? 'light' : null;
      if (atk && f.st >= ATTACKS[atk].stam) {
        f.st -= ATTACKS[atk].stam;
        f.state = 'windup';
        f.atk = atk;
        f.timer = ATTACKS[atk].windup;
      } else {
        const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
        if (dir) {
          f.x += dir * 230 * dt;
          f.moving = true;
          f.walk += dt * 12;
        }
        if (c.jump && f.y === 0) f.vy = 560;
      }
    }
  }

  f.y += f.vy * dt;
  f.vy -= 1500 * dt;
  if (f.y <= 0) {
    f.y = 0;
    f.vy = 0;
  }
  f.x += f.vx * dt;
  f.vx *= Math.pow(0.02, dt);
  f.x = clamp(f.x, 40, W - 40);
}

function aiControls(me, opp, dt, L) {
  const ai = me.ai;
  const c = { ...NO_INPUT };
  const dx = opp.x - me.x;
  const dist = Math.abs(dx);
  const toward = dx > 0 ? 'right' : 'left';
  const away = dx > 0 ? 'left' : 'right';

  if (opp.state === 'windup' && dist < 120) {
    ai.threat = (ai.threat ?? 0) + dt;
    if (ai.willBlock === undefined) ai.willBlock = Math.random() < L.block;
    if (ai.willBlock && ai.threat >= L.react) {
      c.block = true;
      ai.holdBlock = 0.25;
      return c;
    }
  } else {
    ai.threat = 0;
    ai.willBlock = undefined;
  }
  if (ai.holdBlock > 0) {
    ai.holdBlock -= dt;
    c.block = true;
    return c;
  }

  ai.think = (ai.think ?? 0) - dt;
  if (ai.think <= 0) {
    ai.think = L.think * rand(0.6, 1.4);
    if (me.st < 22) ai.plan = 'retreat';
    else if (dist > 88) ai.plan = Math.random() < 0.85 ? 'approach' : 'wait';
    else {
      const r = Math.random();
      ai.plan = r < L.aggr ? (Math.random() < 0.7 ? 'light' : 'heavy') : r < L.aggr + 0.25 ? 'guard' : 'retreat';
    }
    if (Math.random() < 0.05) c.jump = true;
  }
  if (ai.plan === 'approach') c[toward] = true;
  else if (ai.plan === 'retreat') c[away] = true;
  else if (ai.plan === 'guard') c.block = true;
  else if (ai.plan === 'light' || ai.plan === 'heavy') {
    c[ai.plan] = true;
    ai.plan = 'wait';
  }
  return c;
}

function endRound(g) {
  const [p1, p2] = g.fighters;
  const w = p1.hp > p2.hp ? 0 : p2.hp > p1.hp ? 1 : -1;
  if (w >= 0) g.wins[w]++;
  say(g, g.clock <= 0 ? 'TIME!' : 'K.O.!');
  g.roundWinner = w;
  g.phase = 'ko';
  g.phaseT = 2.2;
}

function nextRound(g) {
  if (g.wins[0] >= WINS_NEEDED || g.wins[1] >= WINS_NEEDED) {
    g.over = true;
    g.winner = g.wins[0] > g.wins[1] ? 0 : 1;
    g.phase = 'done';
    return;
  }
  g.round++;
  g.fighters = freshFighters(g.mode, g.level);
  g.clock = ROUND_TIME;
  g.phase = 'intro';
  g.phaseT = 1.6;
}

function update(g, dt, input) {
  g.time += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  g.sparks.forEach((s) => {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 600 * dt;
    s.life -= dt;
  });
  g.sparks = g.sparks.filter((s) => s.life > 0);
  const [p1, p2] = g.fighters;

  if (g.phase === 'demo' || g.phase === 'done') return;
  if (g.phase === 'intro') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) {
      g.phase = 'fight';
      say(g, 'FIGHT!');
    }
    return;
  }
  if (g.phase === 'ko') {
    const slow = dt * 0.35;
    updateFighter(p1, NO_INPUT, p2, slow, g);
    updateFighter(p2, NO_INPUT, p1, slow, g);
    g.phaseT -= dt;
    if (g.phaseT <= 0) nextRound(g);
    return;
  }

  g.clock -= dt;
  const pvp = g.mode === 'pvp';
  const c1 = readKeys(input, pvp ? KEYS_P1 : KEYS_SOLO);
  const c2 = pvp ? readKeys(input, KEYS_P2) : aiControls(p2, p1, dt, LEVELS[g.level]);
  updateFighter(p1, c1, p2, dt, g);
  updateFighter(p2, c2, p1, dt, g);

  // Keep fighters from overlapping
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < 44 && Math.abs(p1.y - p2.y) < 60) {
    const push = (44 - Math.abs(gap)) / 2;
    const s = gap >= 0 ? 1 : -1;
    p1.x = clamp(p1.x - push * s, 40, W - 40);
    p2.x = clamp(p2.x + push * s, 40, W - 40);
  }

  if (p1.state === 'ko' || p2.state === 'ko' || g.clock <= 0) endRound(g);
}

// ---------- drawing ----------

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.6, '#3b2a5a');
  sky.addColorStop(1, '#9a3412');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);
  circle(ctx, 640, 125, 30, '#fde68a');
  circle(ctx, 651, 118, 26, 'rgba(15,23,42,0.25)');
  ctx.fillStyle = '#1e1b3a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  [[0, 220], [90, 170], [190, 230], [300, 150], [420, 220], [520, 180], [640, 240], [740, 160], [800, 200], [800, GROUND]].forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
  // Castle silhouette
  ctx.fillStyle = '#140f2a';
  ctx.fillRect(330, 170, 140, GROUND - 170);
  for (let i = 0; i < 7; i++) ctx.fillRect(330 + i * 22, 160, 12, 12);
  ctx.fillRect(310, 130, 34, GROUND - 130);
  ctx.fillRect(456, 130, 34, GROUND - 130);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(390, 220, 8, 12);
  ctx.fillRect(408, 220, 8, 12);
  // Ground
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 2;
  line(ctx, 0, GROUND, W, GROUND);
  line(ctx, 0, GROUND + 32, W, GROUND + 32);
  for (let x = 0; x < W; x += 50) {
    line(ctx, x, GROUND, x, GROUND + 32);
    line(ctx, x + 25, GROUND + 32, x + 25, H);
  }
  // Torches
  [40, 760].forEach((x, i) => {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(x - 3, GROUND - 70, 6, 70);
    const f = 10 + Math.sin(time * 12 + i * 2) * 3;
    circle(ctx, x, GROUND - 78, f, 'rgba(251, 146, 60, 0.85)');
    circle(ctx, x, GROUND - 80, f * 0.5, '#fde68a');
  });
}

function swordAngle(f, t) {
  switch (f.state) {
    case 'windup': {
      const p = 1 - f.timer / ATTACKS[f.atk].windup;
      return lerp(-0.9, -2.6, clamp(p, 0, 1));
    }
    case 'active': {
      const p = 1 - f.timer / ATTACKS[f.atk].active;
      return lerp(-2.6, 0.6, clamp(p, 0, 1));
    }
    case 'recover':
      return 0.5;
    case 'block':
      return -1.45;
    case 'hit':
      return -0.3;
    case 'stun':
      return 1.0;
    default:
      return -0.9 + Math.sin(t * 2) * 0.05;
  }
}

function drawFighter(ctx, f, t) {
  ctx.save();
  ctx.translate(f.x, GROUND - f.y);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    ctx.translate(0, -6);
    ctx.rotate(-Math.PI / 2);
  }
  const body = f.flash > 0 ? '#ffffff' : f.color;
  ctx.lineCap = 'round';

  // Legs
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 7;
  const ph = f.moving && f.y === 0 ? Math.sin(f.walk) * 11 : 0;
  const tuck = f.y > 0 ? 10 : 0;
  line(ctx, 0, -50, -8 + ph, -tuck);
  line(ctx, 0, -50, 8 - ph, -tuck);

  // Torso & head
  ctx.strokeStyle = body;
  ctx.lineWidth = 16;
  line(ctx, 0, -52, 0, -92);
  circle(ctx, 0, -110, 13, '#94a3b8');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(3, -113, 10, 4);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-4, -122);
  ctx.lineTo(-18, -136);
  ctx.lineTo(4, -124);
  ctx.fill();

  // Shield
  ctx.fillStyle = f.state === 'block' ? '#e2e8f0' : '#64748b';
  ctx.strokeStyle = body;
  ctx.lineWidth = 3;
  if (f.state === 'block') {
    roundRect(ctx, 14, -112, 13, 52, 5);
  } else {
    roundRect(ctx, 4, -90, 10, 34, 4);
  }
  ctx.fill();
  ctx.stroke();

  // Sword arm
  const a = swordAngle(f, t);
  const sx = 0;
  const sy = -88;
  const hx = sx + Math.cos(a) * 24;
  const hy = sy + Math.sin(a) * 24;
  ctx.strokeStyle = body;
  ctx.lineWidth = 6;
  line(ctx, sx, sy, hx, hy);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  line(ctx, hx, hy, hx + Math.cos(a) * 58, hy + Math.sin(a) * 58);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 4;
  const pa = a + Math.PI / 2;
  line(ctx, hx - Math.cos(pa) * 7, hy - Math.sin(pa) * 7, hx + Math.cos(pa) * 7, hy + Math.sin(pa) * 7);

  // Swing trail
  if (f.state === 'active') {
    ctx.strokeStyle = f.atk === 'heavy' ? 'rgba(251,146,60,0.6)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = f.atk === 'heavy' ? 10 : 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 72, -2.4, a);
    ctx.stroke();
  }
  ctx.restore();

  if (f.state === 'stun') {
    for (let i = 0; i < 3; i++) {
      const ang = t * 5 + (i * Math.PI * 2) / 3;
      text(ctx, '★', f.x + Math.cos(ang) * 18, GROUND - f.y - 140 + Math.sin(ang) * 5, { size: 12, color: '#facc15' });
    }
  }
}

function drawBars(ctx, g) {
  const [p1, p2] = g.fighters;
  const drawBar = (x, y, w, h, ratio, color, fromRight) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    const fw = Math.max(0, w * ratio);
    ctx.fillStyle = color;
    roundRect(ctx, fromRight ? x + w - fw : x, y, fw, h, h / 2);
    ctx.fill();
  };
  drawBar(20, 20, 320, 16, p1.hp / 100, p1.hp > 30 ? '#22c55e' : '#ef4444', false);
  drawBar(460, 20, 320, 16, p2.hp / 100, p2.hp > 30 ? '#22c55e' : '#ef4444', true);
  drawBar(20, 40, 220, 6, p1.st / 100, '#facc15', false);
  drawBar(560, 40, 220, 6, p2.st / 100, '#facc15', true);
  text(ctx, p1.name, 20, 62, { size: 13, align: 'left', color: '#93c5fd', weight: 700 });
  text(ctx, p2.name, 780, 62, { size: 13, align: 'right', color: '#fca5a5', weight: 700 });
  for (let i = 0; i < WINS_NEEDED; i++) {
    circle(ctx, 80 + i * 14 + p1.name.length * 4, 62, 5, i < g.wins[0] ? '#facc15' : 'rgba(255,255,255,0.2)');
    circle(ctx, 720 - i * 14 - p2.name.length * 4, 62, 5, i < g.wins[1] ? '#facc15' : 'rgba(255,255,255,0.2)');
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, W / 2 - 30, 14, 60, 34, 8);
  ctx.fill();
  text(ctx, String(Math.max(0, Math.ceil(g.clock))), W / 2, 31, { size: 20, weight: 800 });
}

function draw(ctx, g, t) {
  drawBackground(ctx, t);
  const [p1, p2] = g.fighters;
  [p1, p2].forEach((f) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND + 3, 26 - Math.min(f.y, 80) * 0.15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  drawFighter(ctx, p1, t);
  drawFighter(ctx, p2, t);
  g.sparks.forEach((s) => circle(ctx, s.x, s.y, 2.5, s.color));
  if (g.phase !== 'demo') drawBars(ctx, g);

  if (g.phase === 'intro') {
    text(ctx, `ROUND ${g.round}`, W / 2, H / 2 - 30, { size: 44, weight: 800, stroke: 'rgba(0,0,0,0.6)' });
  }
  if (g.msgT > 0) {
    ctx.globalAlpha = Math.min(1, g.msgT * 2);
    text(ctx, g.msg, W / 2, H / 2 - 30, { size: 40, weight: 800, color: '#facc15', stroke: 'rgba(0,0,0,0.7)' });
    ctx.globalAlpha = 1;
  }
  if (g.phase === 'ko' && g.phaseT < 1.6) {
    const w = g.roundWinner;
    text(ctx, w < 0 ? 'Draw round' : `${g.fighters[w].name} take${w === 0 && g.mode !== 'pvp' ? '' : 's'} the round`, W / 2, H / 2 + 20, {
      size: 22, weight: 700, stroke: 'rgba(0,0,0,0.6)',
    });
  }
}

// ---------- component ----------

const SwordDuel = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [level, setLevel] = useState('normal');
  const [mode, setMode] = useState('cpu');
  const [winner, setWinner] = useState(null);
  const gameRef = useRef(null);

  const start = (m = mode, l = level) => {
    gameRef.current = newMatch(m, l);
    setWinner(null);
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    if (!gameRef.current) gameRef.current = newMatch('cpu', 'normal', true);
    const g = gameRef.current;
    update(g, dt, input);
    draw(ctx, g, t);
    input.endFrame();
    if (g.over && !g.reported) {
      g.reported = true;
      setWinner(g.fighters[g.winner].name);
      setPhase('over');
    }
  };

  const winTitle = winner === 'You' ? 'Victory! 🏆' : winner === 'CPU' ? 'Defeated…' : `${winner} wins! 🏆`;

  return (
    <div>
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        {phase === 'menu' && (
          <Overlay title="Blade Duel ⚔️" subtitle="Best of 3 rounds. Block just before a hit lands to parry and stun your rival.">
            <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.7)' }}>Mode</p>
            <div className="flex flex-wrap gap-2 justify-center mb-4">
              <OverlayButton secondary active={mode === 'cpu'} onClick={() => setMode('cpu')}>vs CPU</OverlayButton>
              <OverlayButton secondary active={mode === 'pvp'} onClick={() => setMode('pvp')}>2 Players</OverlayButton>
            </div>
            {mode === 'cpu' && (
              <>
                <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.7)' }}>Difficulty</p>
                <div className="flex flex-wrap gap-2 justify-center mb-5">
                  {Object.keys(LEVELS).map((l) => (
                    <OverlayButton key={l} secondary active={level === l} onClick={() => setLevel(l)}>
                      {l[0].toUpperCase() + l.slice(1)}
                    </OverlayButton>
                  ))}
                </div>
              </>
            )}
            {mode === 'pvp' && (
              <p className="text-xs mb-5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                P1: A/D move · W jump · F light · G heavy · H block — P2: ←/→ · ↑ · J · K · L
              </p>
            )}
            <OverlayButton onClick={() => start()}>Fight!</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && (
          <Overlay title={winTitle} subtitle="Draw your blade again?">
            <div className="flex flex-wrap gap-3 justify-center">
              <OverlayButton onClick={() => start()}>Rematch</OverlayButton>
              <OverlayButton secondary onClick={() => setPhase('menu')}>Change mode</OverlayButton>
            </div>
          </Overlay>
        )}
      </GameCanvas>
      <TouchControls
        input={input}
        left={[
          { code: 'KeyA', label: '◀' },
          { code: 'KeyD', label: '▶' },
          { code: 'KeyW', label: 'Jump' },
        ]}
        right={[
          { code: 'KeyH', label: 'Block' },
          { code: 'KeyF', label: 'Light' },
          { code: 'KeyG', label: 'Heavy' },
        ]}
      />
    </div>
  );
};

export default SwordDuel;
