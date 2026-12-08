import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, StatBar, TouchControls } from './shared/ui';
import { useBest, useGameInput } from './shared/hooks';
import { randInt, shuffle, text } from './shared/utils';

const COLS = 40;
const ROWS = 25;
const TILE = 20;
const W = COLS * TILE;
const H = ROWS * TILE;
const WALL = 0;
const FLOOR = 1;
const STAIRS = 2;
const FOV = 7;

const MONSTERS = [
  { ch: 's', name: 'slime', color: '#4ade80', hp: 4, atk: [1, 2], minFloor: 1, slow: true },
  { ch: 'b', name: 'bat', color: '#c084fc', hp: 3, atk: [1, 3], minFloor: 1, erratic: true },
  { ch: 'k', name: 'skeleton', color: '#e5e7eb', hp: 8, atk: [2, 4], minFloor: 2 },
  { ch: 'O', name: 'orc', color: '#84cc16', hp: 13, atk: [3, 6], minFloor: 3 },
  { ch: 'W', name: 'wraith', color: '#38bdf8', hp: 16, atk: [4, 7], minFloor: 5 },
];
const ITEM_GLYPH = { potion: ['!', '#f87171'], gold: ['$', '#facc15'], chest: [']', '#22d3ee'] };

function carve(grid, x1, y1, x2, y2) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) if (grid[y1][x] === WALL) grid[y1][x] = FLOOR;
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) if (grid[y][x2] === WALL) grid[y][x2] = FLOOR;
}

function generateFloor(depth, player) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(WALL));
  const rooms = [];
  for (let tries = 0; tries < 400 && rooms.length < 9; tries++) {
    const w = randInt(4, 9);
    const h = randInt(3, 6);
    const x = randInt(1, COLS - w - 2);
    const y = randInt(1, ROWS - h - 2);
    if (rooms.some((r) => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy][xx] = FLOOR;
  }
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1];
    const b = rooms[i];
    if (Math.random() < 0.5) carve(grid, a.cx, a.cy, b.cx, b.cy);
    else {
      carve(grid, a.cx, a.cy, a.cx, b.cy);
      carve(grid, a.cx, b.cy, b.cx, b.cy);
    }
  }
  const start = rooms[0];
  const end = rooms[rooms.length - 1];
  grid[end.cy][end.cx] = STAIRS;
  player.x = start.cx;
  player.y = start.cy;

  const monsters = [];
  const items = [];
  const taken = (x, y) =>
    (x === player.x && y === player.y) ||
    grid[y][x] !== FLOOR ||
    monsters.some((m) => m.x === x && m.y === y) ||
    items.some((i) => i.x === x && i.y === y);
  const spot = () => {
    for (let k = 0; k < 200; k++) {
      const r = rooms[randInt(Math.min(1, rooms.length - 1), rooms.length - 1)];
      const x = randInt(r.x, r.x + r.w - 1);
      const y = randInt(r.y, r.y + r.h - 1);
      if (!taken(x, y)) return { x, y };
    }
    return null;
  };

  const eligible = MONSTERS.filter((m) => m.minFloor <= depth).slice(-3);
  const count = Math.min(4 + Math.floor(depth * 1.5), 16);
  for (let i = 0; i < count; i++) {
    const s = spot();
    if (!s) break;
    const t = eligible[randInt(0, eligible.length - 1)];
    const hp = t.hp + Math.floor(depth / 3) * 2;
    monsters.push({ ...t, ...s, hp, maxHp: hp, awake: false });
  }
  const addItems = (type, n, extra = () => ({})) => {
    for (let i = 0; i < n; i++) {
      const s = spot();
      if (s) items.push({ type, ...s, ...extra() });
    }
  };
  addItems('potion', randInt(1, 3));
  addItems('gold', randInt(3, 6), () => ({ amount: randInt(4, 12) * depth }));
  if (Math.random() < 0.75) addItems('chest', 1);

  return { grid, monsters, items, explored: grid.map((r) => r.map(() => false)), visible: new Set() };
}

function lineOfSight(grid, x0, y0, x1, y1) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  while (!(x === x1 && y === y1)) {
    if (!(x === x0 && y === y0) && grid[y][x] === WALL) return false;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
  return true;
}

function computeFov(f, p) {
  f.visible = new Set();
  for (let y = p.y - FOV; y <= p.y + FOV; y++) {
    for (let x = p.x - FOV; x <= p.x + FOV; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      if ((x - p.x) ** 2 + (y - p.y) ** 2 > FOV * FOV) continue;
      if (lineOfSight(f.grid, p.x, p.y, x, y)) {
        f.visible.add(y * COLS + x);
        f.explored[y][x] = true;
      }
    }
  }
}

function newRun() {
  const player = { x: 0, y: 0, hp: 24, maxHp: 24, atk: [2, 4], weapon: 0, def: 0, gold: 0, kills: 0 };
  const g = { depth: 1, player, floor: null, log: ['You enter the dungeon. Find the stairs (>) to go deeper.'], turns: 0, dead: false };
  g.floor = generateFloor(1, player);
  computeFov(g.floor, player);
  return g;
}

function log(g, msg) {
  g.log = [...g.log.slice(-4), msg];
}

function monstersAct(g) {
  const p = g.player;
  const f = g.floor;
  for (const m of f.monsters) {
    if (f.visible.has(m.y * COLS + m.x)) m.awake = true;
    if (!m.awake) continue;
    if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1) {
      const dmg = Math.max(0, randInt(m.atk[0], m.atk[1]) - p.def);
      p.hp -= dmg;
      log(g, dmg ? `The ${m.name} hits you for ${dmg}.` : `You block the ${m.name}'s attack.`);
      if (p.hp <= 0) {
        p.hp = 0;
        g.dead = true;
        log(g, `You were slain by a ${m.name} on floor ${g.depth}.`);
        return;
      }
      continue;
    }
    if (m.slow && g.turns % 2) continue;
    let steps;
    if (m.erratic && Math.random() < 0.4) {
      steps = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    } else {
      const sx = Math.sign(p.x - m.x);
      const sy = Math.sign(p.y - m.y);
      steps = (Math.abs(p.x - m.x) > Math.abs(p.y - m.y) ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]]).filter(([a, b]) => a || b);
    }
    for (const [ax, ay] of steps) {
      const nx = m.x + ax;
      const ny = m.y + ay;
      if (f.grid[ny][nx] === WALL || (nx === p.x && ny === p.y)) continue;
      if (f.monsters.some((o) => o !== m && o.x === nx && o.y === ny)) continue;
      m.x = nx;
      m.y = ny;
      break;
    }
  }
}

function playerTurn(g, dx, dy) {
  const p = g.player;
  const f = g.floor;
  if (dx || dy) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    const m = f.monsters.find((o) => o.x === nx && o.y === ny);
    if (m) {
      const dmg = randInt(p.atk[0], p.atk[1]) + p.weapon;
      m.hp -= dmg;
      if (m.hp <= 0) {
        f.monsters = f.monsters.filter((o) => o !== m);
        p.kills++;
        log(g, `You defeat the ${m.name}!`);
        if (Math.random() < 0.4) f.items.push({ type: 'gold', x: m.x, y: m.y, amount: randInt(3, 8) * g.depth });
      } else {
        log(g, `You hit the ${m.name} for ${dmg}.`);
      }
    } else if (f.grid[ny]?.[nx] !== undefined && f.grid[ny][nx] !== WALL) {
      p.x = nx;
      p.y = ny;
      const it = f.items.find((i) => i.x === nx && i.y === ny);
      if (it) {
        f.items = f.items.filter((i) => i !== it);
        if (it.type === 'potion') {
          p.hp = Math.min(p.maxHp, p.hp + 10);
          log(g, 'You drink a potion. +10 HP');
        } else if (it.type === 'gold') {
          p.gold += it.amount;
          log(g, `You pick up ${it.amount} gold.`);
        } else {
          const r = Math.random();
          if (r < 0.4) {
            p.weapon++;
            log(g, 'Chest: a sharper sword! +1 attack');
          } else if (r < 0.75) {
            p.def++;
            log(g, 'Chest: sturdier armour! +1 defence');
          } else {
            p.maxHp += 5;
            p.hp += 5;
            log(g, 'Chest: a vitality charm! +5 max HP');
          }
        }
      }
      if (f.grid[ny][nx] === STAIRS) {
        g.depth++;
        g.floor = generateFloor(g.depth, p);
        p.hp = Math.min(p.maxHp, p.hp + 3);
        log(g, `You descend to floor ${g.depth}. The air grows colder…`);
        computeFov(g.floor, p);
        return true;
      }
    } else {
      return false; // bumped a wall
    }
  } else if (Math.random() < 0.35) {
    p.hp = Math.min(p.maxHp, p.hp + 1);
  }
  g.turns++;
  if (g.turns % 10 === 0) p.hp = Math.min(p.maxHp, p.hp + 1);
  monstersAct(g);
  computeFov(g.floor, p);
  return true;
}

const MOVES = [
  [['ArrowUp', 'KeyW', 'KeyK'], 0, -1],
  [['ArrowDown', 'KeyS', 'KeyJ'], 0, 1],
  [['ArrowLeft', 'KeyA', 'KeyH'], -1, 0],
  [['ArrowRight', 'KeyD', 'KeyL'], 1, 0],
  [['Space', 'Period'], 0, 0],
];

function draw(ctx, g, t) {
  const f = g.floor;
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);
  const font = 'bold 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!f.explored[y][x]) continue;
      const vis = f.visible.has(y * COLS + x);
      const tile = f.grid[y][x];
      ctx.fillStyle = tile === WALL ? (vis ? '#4b5368' : '#22262f') : vis ? '#262b38' : '#12151c';
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      if (tile === WALL && vis) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x * TILE, y * TILE + TILE - 4, TILE, 4);
      }
      if (tile === STAIRS) text(ctx, '>', x * TILE + 10, y * TILE + 11, { font, color: vis ? '#fff' : '#6b7280' });
    }
  }
  for (const it of f.items) {
    if (!f.visible.has(it.y * COLS + it.x)) continue;
    const [ch, color] = ITEM_GLYPH[it.type];
    text(ctx, ch, it.x * TILE + 10, it.y * TILE + 11, { font, color });
  }
  for (const m of f.monsters) {
    if (!f.visible.has(m.y * COLS + m.x)) continue;
    text(ctx, m.ch, m.x * TILE + 10, m.y * TILE + 11, { font, color: m.color });
    if (m.hp < m.maxHp) {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(m.x * TILE + 2, m.y * TILE + 1, TILE - 4, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(m.x * TILE + 2, m.y * TILE + 1, (TILE - 4) * (m.hp / m.maxHp), 2);
    }
  }
  const p = g.player;
  const glow = ctx.createRadialGradient(p.x * TILE + 10, p.y * TILE + 10, 2, p.x * TILE + 10, p.y * TILE + 10, 18 + Math.sin(t * 4));
  glow.addColorStop(0, 'rgba(96,165,250,0.45)');
  glow.addColorStop(1, 'rgba(96,165,250,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x * TILE - 20, p.y * TILE - 20, 60, 60);
  text(ctx, '@', p.x * TILE + 10, p.y * TILE + 11, { font, color: '#60a5fa' });
}

const Dungeon = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [hud, setHud] = useState(null);
  const [best, submitBest] = useBest('minigames.dungeon.bestFloor');
  const gameRef = useRef(null);

  const snapshot = (g) => ({ ...g.player, depth: g.depth, log: g.log });

  const start = () => {
    gameRef.current = newRun();
    setHud(snapshot(gameRef.current));
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    if (!gameRef.current) gameRef.current = newRun();
    const g = gameRef.current;
    if (phase === 'playing' && !g.dead) {
      for (const [codes, dx, dy] of MOVES) {
        if (input.consume(...codes)) {
          if (playerTurn(g, dx, dy)) setHud(snapshot(g));
          break;
        }
      }
      if (g.dead) {
        submitBest(g.depth);
        setPhase('over');
      }
    }
    draw(ctx, g, t);
    input.endFrame();
  };

  const p = hud;
  return (
    <div>
      <StatBar
        stats={[
          ['Floor', p?.depth ?? 1],
          ['HP', p ? `${p.hp}/${p.maxHp}` : '24/24'],
          ['ATK', p ? `${p.atk[0] + p.weapon}–${p.atk[1] + p.weapon}` : '2–4'],
          ['DEF', p?.def ?? 0],
          ['Gold', p?.gold ?? 0],
          ['Best floor', best ?? '–'],
        ]}
      />
      {p && (
        <div className="h-2 rounded-full overflow-hidden mb-4" style={{ background: 'rgba(128,128,128,0.25)' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${(p.hp / p.maxHp) * 100}%`, background: p.hp / p.maxHp > 0.35 ? '#22c55e' : '#ef4444' }}
          />
        </div>
      )}
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        {phase === 'menu' && (
          <Overlay
            title="Dungeon Delve 🗝️"
            subtitle="Explore, fight and dive as deep as you can. Walk into monsters to attack. Grab potions (!), gold ($) and chests (]). Take the stairs (>) down."
          >
            <OverlayButton onClick={start}>Enter the dungeon</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && p && (
          <Overlay title="You have fallen ☠️" subtitle={`Reached floor ${p.depth} · ${p.kills} monsters defeated · ${p.gold} gold`}>
            <OverlayButton onClick={start}>New run</OverlayButton>
          </Overlay>
        )}
      </GameCanvas>
      <div className="mt-4 rounded-lg border border-dark-border bg-dark-bg p-3 font-mono text-xs md:text-sm min-h-[7.5rem]" aria-live="polite">
        {(p?.log ?? []).map((l, i, arr) => (
          <p key={`${i}-${l}`} className={i === arr.length - 1 ? 'text-white' : 'text-gray-500'}>
            {l}
          </p>
        ))}
      </div>
      <TouchControls input={input} dpad right={[{ code: 'Space', label: 'Wait' }]} />
    </div>
  );
};

export default Dungeon;
