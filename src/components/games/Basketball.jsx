import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, Pill, TouchControls } from './shared/ui';
import { useGameInput } from './shared/hooks';
import { circle, clamp, lerp, line, rand, roundRect, shuffle, text } from './shared/utils';

const W = 800;
const H = 520;
const HOOP = { x: 400, y: 72 };
const ARC_R = 238;
const GAME_TIME = 120;
const SHOT_CLOCK = 12;
const TEAM_COLORS = ['#135bec', '#e0473e'];

const ROSTER = [
  { id: 'jet', name: 'Jet', num: 3, spd: 9, sht: 6, def: 5 },
  { id: 'splash', name: 'Splash', num: 30, spd: 6, sht: 9, def: 4 },
  { id: 'wall', name: 'Wall', num: 55, spd: 4, sht: 4, def: 9 },
  { id: 'blaze', name: 'Blaze', num: 7, spd: 8, sht: 7, def: 5 },
  { id: 'titan', name: 'Titan', num: 33, spd: 5, sht: 5, def: 8 },
  { id: 'swift', name: 'Swift', num: 1, spd: 9, sht: 5, def: 6 },
  { id: 'ice', name: 'Ice', num: 14, spd: 6, sht: 8, def: 6 },
  { id: 'rook', name: 'Rook', num: 21, spd: 7, sht: 6, def: 7 },
];

const SPOT_SETS = {
  1: [{ x: 400, y: 350 }],
  2: [{ x: 250, y: 300 }, { x: 550, y: 300 }],
  3: [{ x: 400, y: 360 }, { x: 170, y: 230 }, { x: 630, y: 230 }],
};
const EXTRA_SPOTS = [
  { x: 90, y: 90 }, { x: 710, y: 90 }, { x: 400, y: 170 }, { x: 300, y: 380 }, { x: 500, y: 380 },
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const speedOf = (p) => 105 + p.spd * 13;

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
}

function distToSegment(p, a, b) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby || 1;
  const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / len2, 0, 1);
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

// ---------- game state ----------

function createGame(myPicks, cpuPicks) {
  const mk = (p, team, i) => ({ ...p, team, i, x: 0, y: 0, target: null, retarget: 0, decide: 0, stealCd: 0 });
  const g = {
    teams: [myPicks.map((p, i) => mk(p, 0, i)), cpuPicks.map((p, i) => mk(p, 1, i))],
    score: [0, 0],
    clock: GAME_TIME,
    shotClock: SHOT_CLOCK,
    offense: 0,
    ball: null,
    ctrl: null,
    msg: '',
    msgT: 0,
    pause: 0,
    over: false,
    overtime: false,
    time: 0,
  };
  setupPossession(g, 0);
  flash(g, 'Tip off!');
  return g;
}

function flash(g, msg) {
  g.msg = msg;
  g.msgT = 1.6;
}

function assignSpots(g) {
  const off = g.teams[g.offense];
  const spots = SPOT_SETS[off.length];
  off.forEach((p, i) => {
    p.target = spots[i];
    p.retarget = rand(1.5, 3.5);
  });
}

function setupPossession(g, team) {
  g.offense = team;
  const off = g.teams[team];
  const def = g.teams[1 - team];
  const spots = SPOT_SETS[off.length];
  off.forEach((p, i) => {
    p.x = spots[i].x;
    p.y = spots[i].y + 40;
  });
  def.forEach((p, i) => {
    const m = off[i];
    p.x = lerp(m.x, HOOP.x, 0.22);
    p.y = lerp(m.y, HOOP.y, 0.22);
  });
  assignSpots(g);
  g.ball = { state: 'held', holder: off[0] };
  g.shotClock = SHOT_CLOCK;
  g.pause = 0.9;
  if (team === 0) g.ctrl = off[0];
}

function giveBall(g, p, { resetClock = false, msg } = {}) {
  const changed = p.team !== g.offense;
  g.offense = p.team;
  g.ball = { state: 'held', holder: p };
  if (changed || resetClock) g.shotClock = SHOT_CLOCK;
  if (changed) assignSpots(g);
  if (p.team === 0) g.ctrl = p;
  if (msg) flash(g, msg);
}

function ballPos(g) {
  const b = g.ball;
  if (b.state === 'held') return { x: b.holder.x + 12, y: b.holder.y + 4, z: 0 };
  return { x: b.x, y: b.y, z: b.z || 0 };
}

function bestReceiver(g, p) {
  const mates = g.teams[p.team].filter((q) => q !== p);
  if (!mates.length) return null;
  const defs = g.teams[1 - p.team];
  return mates
    .map((q) => ({ q, open: Math.min(...defs.map((d) => dist(d, q))) }))
    .sort((a, b) => b.open - a.open)[0].q;
}

function shoot(g, p) {
  const d = dist(p, HOOP);
  const three = d > ARC_R;
  const defenders = g.teams[1 - p.team];
  const contest = Math.min(...defenders.map((q) => dist(q, p)));
  let prob = d < 75 ? 0.66 : d < 170 ? 0.5 : three ? 0.37 - Math.max(0, d - 290) * 0.004 : 0.44;
  prob += (p.sht - 6) * 0.035;
  if (contest < 50) prob -= 0.3 * (1 - contest / 50);
  prob = clamp(prob, 0.03, 0.92);
  // CPU-controlled defenders may block automatically; the human blocks with the action key
  const blocker = defenders.find((q) => q !== g.ctrl && dist(q, p) < 30 && Math.random() < 0.06 + q.def * 0.018);
  g.ball = {
    state: 'shot', shooter: p, sx: p.x, sy: p.y, x: p.x, y: p.y, z: 0, t: 0,
    dur: 0.55 + d / 850, made: Math.random() < prob, value: three ? 3 : 2, peak: 45 + d * 0.32, blocker,
  };
}

function pass(g, from, to) {
  const stealer = g.teams[1 - from.team].find(
    (d) => distToSegment(d, from, to) < 20 && Math.random() < 0.25 + d.def * 0.03,
  );
  g.ball = {
    state: 'pass', from, to, sx: from.x + 10, sy: from.y, x: from.x, y: from.y, z: 0, t: 0,
    dur: clamp(dist(from, to) / 650, 0.18, 0.7), stealer,
  };
}

function looseBall(g, fx, fy, tx, ty) {
  g.ball = { state: 'loose', sx: fx, sy: fy, tx: clamp(tx, 30, W - 30), ty: clamp(ty, 40, H - 24), x: fx, y: fy, z: 24, t: 0 };
}

// ---------- update ----------

function update(g, dt, input) {
  g.time += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  if (g.over) return;
  if (g.pause > 0) {
    g.pause -= dt;
    return;
  }

  const live = g.ball.state === 'held' || g.ball.state === 'pass';
  if (!g.overtime) g.clock = Math.max(0, g.clock - dt);
  if (live) g.shotClock -= dt;
  if (live && g.shotClock <= 0) {
    flash(g, 'Shot clock violation');
    setupPossession(g, 1 - g.offense);
    return;
  }
  if (!g.overtime && g.clock <= 0 && g.ball.state !== 'shot') {
    if (g.score[0] === g.score[1]) {
      g.overtime = true;
      setupPossession(g, Math.random() < 0.5 ? 0 : 1);
      flash(g, 'Overtime! Next basket wins');
    } else {
      g.over = true;
    }
    return;
  }

  pickControlled(g);
  humanControl(g, dt, input);
  aiPlayers(g, dt);
  separate(g);
  updateBall(g, dt);
}

function pickControlled(g) {
  const b = g.ball;
  if (b.state === 'held' && b.holder.team === 0) {
    g.ctrl = b.holder;
    return;
  }
  if (b.state === 'pass' && b.to.team === 0) return;
  const bp = ballPos(g);
  const nearest = g.teams[0].reduce((a, c) => (dist(c, bp) < dist(a, bp) ? c : a));
  if (!g.ctrl || dist(nearest, bp) < dist(g.ctrl, bp) - 45) g.ctrl = nearest;
}

function humanControl(g, dt, input) {
  const p = g.ctrl;
  const mx = (input.isDown('ArrowRight', 'KeyD') ? 1 : 0) - (input.isDown('ArrowLeft', 'KeyA') ? 1 : 0);
  const my = (input.isDown('ArrowDown', 'KeyS') ? 1 : 0) - (input.isDown('ArrowUp', 'KeyW') ? 1 : 0);
  if (mx || my) {
    const l = Math.hypot(mx, my);
    p.x += (mx / l) * speedOf(p) * dt;
    p.y += (my / l) * speedOf(p) * dt;
  }
  const action = input.consume('Space', 'KeyJ');
  const passKey = input.consume('KeyE', 'KeyK');
  const b = g.ball;

  if (b.state === 'held' && b.holder === p) {
    if (action) shoot(g, p);
    else if (passKey) {
      const r = bestReceiver(g, p);
      if (r) pass(g, p, r);
    }
    return;
  }
  if (!action) return;
  if (b.state === 'held' && b.holder.team === 1 && dist(p, b.holder) < 42 && p.stealCd <= 0) {
    p.stealCd = 0.7;
    if (Math.random() < 0.2 + p.def * 0.035 - b.holder.spd * 0.012) giveBall(g, p, { msg: 'Steal!' });
  } else if (b.state === 'shot' && b.shooter.team === 1 && b.t < 0.3 && !b.contested && dist(p, b.shooter) < 45) {
    b.contested = true;
    if (Math.random() < 0.3 + p.def * 0.025) b.blocker = p;
  }
}

function handlerAI(g, p, dt) {
  const defs = g.teams[1 - p.team];
  const dHoop = dist(p, HOOP);
  const pressure = Math.min(...defs.map((d) => dist(d, p)));
  p.decide -= dt;
  if (p.decide <= 0) {
    p.decide = rand(0.3, 0.7);
    if (g.shotClock < 2.2 && dHoop < 340) return shoot(g, p);
    const open = pressure > 55;
    const shotChance = dHoop < 80 ? 0.8 : dHoop < ARC_R + 30 ? (open ? 0.35 + (p.sht - 6) * 0.05 : 0.08) : 0;
    if (Math.random() < shotChance) return shoot(g, p);
    const r = bestReceiver(g, p);
    if (r && pressure < 45 && Math.random() < 0.45) return pass(g, p, r);
    p.target =
      Math.random() < 0.55
        ? { x: HOOP.x + rand(-50, 50), y: HOOP.y + rand(40, 90) }
        : { x: rand(140, 660), y: rand(200, 380) };
  }
  if (p.target) moveToward(p, p.target.x, p.target.y, speedOf(p) * 0.85, dt);
}

function aiPlayers(g, dt) {
  const ball = g.ball;
  const bp = ballPos(g);
  const off = g.teams[g.offense];

  // Nearest non-human player on each team chases a loose ball
  const chasers = new Set();
  if (ball.state === 'loose') {
    for (const team of g.teams) {
      const cands = team.filter((p) => p !== g.ctrl);
      if (cands.length) chasers.add(cands.reduce((a, c) => (dist(c, bp) < dist(a, bp) ? c : a)));
    }
  }

  for (const p of [...g.teams[0], ...g.teams[1]]) {
    p.stealCd -= dt;
    if (p === g.ctrl) continue;
    const sp = speedOf(p);
    if (chasers.has(p)) {
      moveToward(p, bp.x, bp.y, sp, dt);
      continue;
    }
    if (p.team === g.offense) {
      if (ball.state === 'held' && ball.holder === p) {
        handlerAI(g, p, dt);
      } else {
        p.retarget -= dt;
        if (p.retarget <= 0) {
          p.retarget = rand(2, 4);
          const opts = [...SPOT_SETS[off.length], ...EXTRA_SPOTS];
          p.target = opts[Math.floor(Math.random() * opts.length)];
        }
        moveToward(p, p.target.x, p.target.y, sp * 0.75, dt);
      }
    } else {
      const man = off[p.i] ?? off[0];
      moveToward(p, lerp(man.x, HOOP.x, 0.18), lerp(man.y, HOOP.y, 0.18), sp * 0.95, dt);
      if (ball.state === 'held' && ball.holder === man && dist(p, man) < 32 && p.stealCd <= 0) {
        p.stealCd = 0.5;
        if (Math.random() < 0.02 + p.def * 0.007 - man.spd * 0.004) {
          giveBall(g, p, { msg: p.team === 1 ? 'Stolen!' : 'Steal!' });
        }
      }
    }
  }
}

function separate(g) {
  const all = [...g.teams[0], ...g.teams[1]];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const c = all[j];
      const d = dist(a, c);
      if (d < 26 && d > 0.01) {
        const push = (26 - d) / 2;
        const ux = (a.x - c.x) / d;
        const uy = (a.y - c.y) / d;
        a.x += ux * push;
        a.y += uy * push;
        c.x -= ux * push;
        c.y -= uy * push;
      }
    }
  }
  all.forEach((p) => {
    p.x = clamp(p.x, 24, W - 24);
    p.y = clamp(p.y, 34, H - 18);
  });
}

function updateBall(g, dt) {
  const b = g.ball;
  if (b.state === 'shot') {
    b.t += dt / b.dur;
    if (b.blocker && b.t > 0.12) {
      flash(g, 'Blocked!');
      looseBall(g, b.x, b.y, b.x + rand(-80, 80), b.y + rand(30, 90));
      return;
    }
    const t = Math.min(b.t, 1);
    b.x = lerp(b.sx, HOOP.x, t);
    b.y = lerp(b.sy, HOOP.y, t);
    b.z = Math.sin(Math.PI * t) * b.peak;
    if (b.t >= 1) {
      if (b.made) {
        const team = b.shooter.team;
        g.score[team] += b.value;
        flash(g, `${team === 0 ? 'You' : 'CPU'} +${b.value}`);
        if (g.overtime) {
          g.over = true;
          return;
        }
        setupPossession(g, 1 - team);
      } else {
        looseBall(g, HOOP.x, HOOP.y, HOOP.x + rand(-90, 90), HOOP.y + rand(35, 140));
        g.shotClock = SHOT_CLOCK;
      }
    }
  } else if (b.state === 'pass') {
    b.t += dt / b.dur;
    const t = Math.min(b.t, 1);
    b.x = lerp(b.sx, b.to.x, t);
    b.y = lerp(b.sy, b.to.y, t);
    b.z = Math.sin(Math.PI * t) * 12;
    if (b.stealer && b.t >= 0.55) giveBall(g, b.stealer, { msg: 'Intercepted!' });
    else if (b.t >= 1) giveBall(g, b.to);
  } else if (b.state === 'loose') {
    b.t = Math.min(1, b.t + dt / 0.45);
    b.x = lerp(b.sx, b.tx, b.t);
    b.y = lerp(b.sy, b.ty, b.t);
    b.z = (1 - b.t) * 24 + Math.abs(Math.sin(b.t * Math.PI * 2)) * 10 * (1 - b.t);
    if (b.t > 0.35) {
      const grab = [...g.teams[0], ...g.teams[1]]
        .filter((p) => dist(p, b) < 18)
        .sort((p, q) => dist(p, b) - dist(q, b))[0];
      if (grab) {
        const msg = grab.team !== g.offense ? (grab.team === 0 ? 'Defensive rebound!' : 'CPU rebound') : 'Offensive rebound!';
        giveBall(g, grab, { resetClock: true, msg });
      }
    }
  }
}

// ---------- drawing ----------

function drawCourt(ctx) {
  ctx.fillStyle = '#c8915a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(90, 50, 20, 0.16)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 26) line(ctx, 0, y, W, y);

  ctx.fillStyle = 'rgba(19, 91, 236, 0.55)';
  ctx.fillRect(HOOP.x - 80, 20, 160, 190);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 20, W - 28, H - 26);
  ctx.strokeRect(HOOP.x - 80, 20, 160, 190);
  ctx.beginPath();
  ctx.arc(HOOP.x, 210, 60, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(HOOP.x, HOOP.y, ARC_R, 0, Math.PI);
  ctx.stroke();
  line(ctx, HOOP.x - ARC_R, 20, HOOP.x - ARC_R, HOOP.y);
  line(ctx, HOOP.x + ARC_R, 20, HOOP.x + ARC_R, HOOP.y);
  ctx.beginPath();
  ctx.arc(HOOP.x, H - 6, 62, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  line(ctx, HOOP.x - 32, 48, HOOP.x + 32, 48);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 3;
  circle(ctx, HOOP.x, HOOP.y, 11);
  ctx.stroke();
}

function drawPlayer(ctx, g, p) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p === g.ctrl) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    circle(ctx, p.x, p.y, 20);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 30);
    ctx.lineTo(p.x + 6, p.y - 30);
    ctx.lineTo(p.x, p.y - 23);
    ctx.fill();
  }
  circle(ctx, p.x, p.y, 15, TEAM_COLORS[p.team]);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(p.num), p.x, p.y + 1, { size: 12, weight: 700 });
  text(ctx, p.name, p.x, p.y + 28, { size: 11, color: '#1f2937', weight: 600 });
}

function draw(ctx, g, t) {
  drawCourt(ctx);
  const all = [...g.teams[0], ...g.teams[1]].sort((a, b) => a.y - b.y);
  all.forEach((p) => drawPlayer(ctx, g, p));

  const bp = ballPos(g);
  const z = g.ball.state === 'held' ? Math.abs(Math.sin(t * 9)) * 7 : bp.z;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(bp.x, bp.y + 4, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, bp.x, bp.y - z, 7 + z * 0.03, '#f97316');
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  line(ctx, bp.x - 7, bp.y - z, bp.x + 7, bp.y - z);

  // Scoreboard
  ctx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  roundRect(ctx, 22, 28, 190, 32, 8);
  ctx.fill();
  text(ctx, `YOU ${g.score[0]}`, 34, 44, { size: 15, align: 'left', color: '#93c5fd', weight: 700 });
  text(ctx, `${g.score[1]} CPU`, 200, 44, { size: 15, align: 'right', color: '#fca5a5', weight: 700 });
  text(ctx, '–', 117, 44, { size: 15, color: '#9ca3af' });

  ctx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  roundRect(ctx, W - 212, 28, 190, 32, 8);
  ctx.fill();
  const clock = g.overtime ? 'OT' : `${Math.floor(Math.ceil(g.clock) / 60)}:${String(Math.ceil(g.clock) % 60).padStart(2, '0')}`;
  text(ctx, clock, W - 196, 44, { size: 15, align: 'left', weight: 700 });
  const sc = Math.max(0, Math.ceil(g.shotClock));
  text(ctx, `Shot ${sc}`, W - 34, 44, { size: 15, align: 'right', weight: 700, color: sc <= 3 ? '#f87171' : '#fbbf24' });

  if (g.msgT > 0) {
    ctx.globalAlpha = Math.min(1, g.msgT * 1.5);
    text(ctx, g.msg, W / 2, H / 2 + 40, { size: 34, weight: 800, stroke: 'rgba(0,0,0,0.6)' });
    ctx.globalAlpha = 1;
  }
}

// ---------- component ----------

const StatLine = ({ label, value }) => (
  <div className="mb-1.5">
    <div className="flex justify-between text-xs text-gray-400 mb-0.5">
      <span>{label}</span>
      <span>{value}</span>
    </div>
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(128,128,128,0.25)' }}>
      <div className="h-full rounded-full" style={{ width: `${value * 10}%`, background: '#135bec' }} />
    </div>
  </div>
);

const Basketball = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('setup');
  const [size, setSize] = useState(3);
  const [picks, setPicks] = useState([]);
  const [cpuTeam, setCpuTeam] = useState([]);
  const [result, setResult] = useState(null);
  const gameRef = useRef(null);

  const togglePick = (p) =>
    setPicks((cur) =>
      cur.some((c) => c.id === p.id) ? cur.filter((c) => c.id !== p.id) : cur.length < size ? [...cur, p] : cur,
    );

  const start = (team, cpu) => {
    const opp = cpu ?? shuffle(ROSTER.filter((r) => !team.some((t) => t.id === r.id))).slice(0, team.length);
    setCpuTeam(opp);
    gameRef.current = createGame(team, opp);
    setResult(null);
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    const g = gameRef.current;
    if (!g) return;
    update(g, dt, input);
    draw(ctx, g, t);
    input.endFrame();
    if (g.over && !g.reported) {
      g.reported = true;
      setResult([...g.score]);
      setPhase('over');
    }
  };

  if (phase === 'setup') {
    return (
      <div>
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <span className="text-sm text-gray-400">Game mode:</span>
          {[1, 2, 3].map((n) => (
            <Pill
              key={n}
              active={size === n}
              onClick={() => {
                setSize(n);
                setPicks((p) => p.slice(0, n));
              }}
            >
              {n} vs {n}
            </Pill>
          ))}
        </div>
        <p className="text-sm text-gray-400 mb-4">
          Draft {size} player{size > 1 ? 's' : ''} for your team ({picks.length}/{size} picked). The CPU drafts from
          the rest.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {ROSTER.map((p) => {
            const sel = picks.some((c) => c.id === p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePick(p)}
                aria-pressed={sel}
                className={`text-left p-4 rounded-xl border transition-all ${
                  sel ? 'border-primary bg-primary/10' : 'bg-dark-bg border-dark-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: sel ? '#135bec' : '#4b5563', color: '#fff' }}
                  >
                    {p.num}
                  </span>
                  <span className="font-semibold">{p.name}</span>
                </div>
                <StatLine label="Speed" value={p.spd} />
                <StatLine label="Shooting" value={p.sht} />
                <StatLine label="Defense" value={p.def} />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={picks.length !== size}
          onClick={() => start(picks)}
        >
          Tip off
        </button>
      </div>
    );
  }

  const won = result && result[0] > result[1];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-sm">
        <p className="text-gray-400">
          <span className="font-semibold" style={{ color: '#135bec' }}>You:</span>{' '}
          {picks.map((p) => p.name).join(', ')}
          <span className="mx-2">vs</span>
          <span className="font-semibold" style={{ color: '#e0473e' }}>CPU:</span>{' '}
          {cpuTeam.map((p) => p.name).join(', ')}
        </p>
        <button type="button" className="btn-secondary !py-1.5 !px-3 text-sm" onClick={() => setPhase('setup')}>
          Change team
        </button>
      </div>
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        {phase === 'over' && result && (
          <Overlay title={won ? 'You win! 🏆' : 'CPU wins this one'} subtitle={`Final score ${result[0]} – ${result[1]}`}>
            <div className="flex flex-wrap gap-3 justify-center">
              <OverlayButton onClick={() => start(picks, cpuTeam)}>Rematch</OverlayButton>
              <OverlayButton secondary onClick={() => setPhase('setup')}>
                Change team
              </OverlayButton>
            </div>
          </Overlay>
        )}
      </GameCanvas>
      <TouchControls
        input={input}
        dpad
        right={[
          { code: 'KeyE', label: 'Pass' },
          { code: 'Space', label: 'Shoot' },
        ]}
      />
    </div>
  );
};

export default Basketball;
