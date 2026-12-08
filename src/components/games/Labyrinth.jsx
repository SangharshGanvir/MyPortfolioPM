import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, StatBar, TouchControls } from './shared/ui';
import { useBest, useGameInput } from './shared/hooks';
import { circle, pick, randInt, roundRect, text } from './shared/utils';

const W = 800;
const H = 500;
const HUD_H = 40;
const DIRS = { n: [0, -1, 's'], e: [1, 0, 'w'], s: [0, 1, 'n'], w: [-1, 0, 'e'] };

function makeMaze(cols, rows) {
  const cells = Array.from({ length: cols * rows }, () => ({ n: true, e: true, s: true, w: true, seen: false }));
  const stack = [0];
  cells[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    const options = Object.entries(DIRS).filter(([, [dx, dy]]) => {
      const nx = cx + dx;
      const ny = cy + dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny * cols + nx].seen;
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [dir, [dx, dy, opposite]] = pick(options);
    const next = (cy + dy) * cols + cx + dx;
    cells[cur][dir] = false;
    cells[next][opposite] = false;
    cells[next].seen = true;
    stack.push(next);
  }
  // Open a few extra passages so there is more than one route
  for (let k = 0; k < Math.floor(cols * rows * 0.06); k++) {
    const i = randInt(0, cols * rows - 1);
    if (i % cols < cols - 1) {
      cells[i].e = false;
      cells[i + 1].w = false;
    }
  }
  return cells;
}

function bfs(cells, cols, rows, start) {
  const dist = Array(cols * rows).fill(-1);
  dist[start] = 0;
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
      if (cells[cur][dir]) continue;
      const n = (cy + dy) * cols + cx + dx;
      if (dist[n] === -1) {
        dist[n] = dist[cur] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}

const argmax = (arr, skip = []) =>
  arr.reduce((best, v, i) => (skip.includes(i) || (best !== -1 && v <= arr[best]) ? best : i), -1);

function newLevel(level) {
  const cols = Math.min(8 + level * 2, 26);
  const rows = Math.min(5 + level, 15);
  const cells = makeMaze(cols, rows);
  const fromStart = bfs(cells, cols, rows, 0);
  const key = argmax(fromStart, [0]);
  const fromKey = bfs(cells, cols, rows, key);
  const combined = fromKey.map((d, i) => d + fromStart[i] * 0.5);
  const exit = argmax(combined, [0, key]);
  const oils = [];
  while (oils.length < 2) {
    const i = randInt(1, cols * rows - 1);
    if (i !== key && i !== exit && !oils.includes(i)) oils.push(i);
  }
  const size = Math.floor(Math.min((W - 20) / cols, (H - HUD_H - 16) / rows));
  return {
    level, cols, rows, cells, size, key, exit, oils, hasKey: false,
    ox: Math.floor((W - size * cols) / 2), oy: HUD_H + Math.floor((H - HUD_H - size * rows) / 2),
    pos: 0, drawX: 0, drawY: 0, moveCd: 0, time: Math.round(25 + cols * rows * 0.4), flash: `Level ${level}`, flashT: 1.5,
  };
}

function update(m, dt, input) {
  m.flashT = Math.max(0, m.flashT - dt);
  m.time -= dt;
  m.moveCd -= dt;
  const cx = m.pos % m.cols;
  const cy = Math.floor(m.pos / m.cols);
  m.drawX += (cx - m.drawX) * Math.min(1, dt * 18);
  m.drawY += (cy - m.drawY) * Math.min(1, dt * 18);

  const pressed =
    (input.isDown('ArrowUp', 'KeyW') && 'n') ||
    (input.isDown('ArrowDown', 'KeyS') && 's') ||
    (input.isDown('ArrowLeft', 'KeyA') && 'w') ||
    (input.isDown('ArrowRight', 'KeyD') && 'e');
  if (pressed && m.moveCd <= 0 && !m.cells[m.pos][pressed]) {
    const [dx, dy] = DIRS[pressed];
    m.pos = (cy + dy) * m.cols + cx + dx;
    m.moveCd = 0.11;
    if (m.pos === m.key && !m.hasKey) {
      m.hasKey = true;
      m.flash = 'Key found! Now find the exit';
      m.flashT = 1.6;
    }
    if (m.oils.includes(m.pos)) {
      m.oils = m.oils.filter((o) => o !== m.pos);
      m.time += 8;
      m.flash = '+8s torch oil';
      m.flashT = 1.2;
    }
    if (m.pos === m.exit && m.hasKey) return 'escaped';
    if (m.pos === m.exit) {
      m.flash = 'Locked — you need the key';
      m.flashT = 1.2;
    }
  }
  return m.time <= 0 ? 'dark' : null;
}

function draw(ctx, m, t) {
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, W, H);
  const { size, ox, oy, cols } = m;
  const cellXY = (i) => [ox + (i % cols) * size + size / 2, oy + Math.floor(i / cols) * size + size / 2];

  // Floor & items
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(ox, oy, size * cols, size * m.rows);
  const [ex, ey] = cellXY(m.exit);
  ctx.fillStyle = m.hasKey ? '#16a34a' : '#7f1d1d';
  roundRect(ctx, ex - size * 0.3, ey - size * 0.35, size * 0.6, size * 0.7, 3);
  ctx.fill();
  if (!m.hasKey) {
    const [kx, ky] = cellXY(m.key);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.max(2, size * 0.08);
    circle(ctx, kx - size * 0.12, ky, size * 0.14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + size * 0.28, ky);
    ctx.lineTo(kx + size * 0.28, ky + size * 0.12);
    ctx.stroke();
  }
  m.oils.forEach((o) => {
    const [x, y] = cellXY(o);
    circle(ctx, x, y + size * 0.05, size * 0.16, '#fb923c');
  });

  // Walls
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  m.cells.forEach((c, i) => {
    const x = ox + (i % cols) * size;
    const y = oy + Math.floor(i / cols) * size;
    if (c.n) { ctx.moveTo(x, y); ctx.lineTo(x + size, y); }
    if (c.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + size); }
    if (c.e) { ctx.moveTo(x + size, y); ctx.lineTo(x + size, y + size); }
    if (c.s) { ctx.moveTo(x, y + size); ctx.lineTo(x + size, y + size); }
  });
  ctx.stroke();

  // Player
  const px = ox + m.drawX * size + size / 2;
  const py = oy + m.drawY * size + size / 2;
  circle(ctx, px, py, size * 0.28, '#60a5fa');

  // Darkness with torch light
  const light = size * (2.4 + Math.min(1, m.time / 10) * 0.8) + Math.sin(t * 10) * 2;
  const dark = ctx.createRadialGradient(px, py, light * 0.35, px, py, light);
  dark.addColorStop(0, 'rgba(2,6,15,0)');
  dark.addColorStop(1, 'rgba(2,6,15,0.97)');
  ctx.fillStyle = dark;
  ctx.fillRect(0, HUD_H, W, H - HUD_H);

  // After the key is found the exit glows through the dark
  if (m.hasKey) {
    const glow = ctx.createRadialGradient(ex, ey, 1, ex, ey, size * 1.2);
    glow.addColorStop(0, `rgba(74,222,128,${0.55 + Math.sin(t * 4) * 0.2})`);
    glow.addColorStop(1, 'rgba(74,222,128,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ex - size * 1.2, ey - size * 1.2, size * 2.4, size * 2.4);
  }

  // HUD
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, W, HUD_H);
  text(ctx, `Level ${m.level}`, 16, HUD_H / 2, { size: 15, align: 'left', weight: 700 });
  const secs = Math.max(0, Math.ceil(m.time));
  text(ctx, `🔥 ${secs}s`, W / 2, HUD_H / 2, { size: 15, weight: 700, color: secs <= 10 ? '#f87171' : '#fbbf24' });
  text(ctx, m.hasKey ? '🗝️ Key found' : '🗝️ Find the key', W - 16, HUD_H / 2, {
    size: 14, align: 'right', color: m.hasKey ? '#4ade80' : '#cbd5e1',
  });
  if (m.flashT > 0) {
    ctx.globalAlpha = Math.min(1, m.flashT * 2);
    text(ctx, m.flash, W / 2, H / 2, { size: 28, weight: 800, stroke: 'rgba(0,0,0,0.8)' });
    ctx.globalAlpha = 1;
  }
}

const Labyrinth = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [reached, setReached] = useState(1);
  const [best, submitBest] = useBest('minigames.maze.bestLevel');
  const mazeRef = useRef(null);

  const start = () => {
    mazeRef.current = newLevel(1);
    setReached(1);
    setPhase('playing');
  };

  const onFrame = (ctx, dt, t) => {
    if (!mazeRef.current) mazeRef.current = newLevel(1);
    const m = mazeRef.current;
    if (phase === 'playing' && !m.done) {
      const res = update(m, dt, input);
      if (res === 'escaped') {
        submitBest(m.level);
        mazeRef.current = newLevel(m.level + 1);
        setReached(m.level + 1);
      } else if (res === 'dark') {
        m.done = true;
        setPhase('over');
      }
    }
    draw(ctx, mazeRef.current, t);
    input.endFrame();
  };

  return (
    <div>
      <StatBar stats={[['Level', reached], ['Best level cleared', best ?? '–']]} />
      <GameCanvas width={W} height={H} onFrame={onFrame}>
        {phase === 'menu' && (
          <Overlay
            title="Labyrinth Escape 🔦"
            subtitle="Your torch only lights a few steps ahead. Find the golden key, then reach the exit before the flame dies. Orange flasks add time. Mazes grow every level."
          >
            <OverlayButton onClick={start}>Light the torch</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && (
          <Overlay title="Your torch went out 🕯️" subtitle={`You made it to level ${reached}.`}>
            <OverlayButton onClick={start}>Try again</OverlayButton>
          </Overlay>
        )}
      </GameCanvas>
      <TouchControls input={input} dpad />
    </div>
  );
};

export default Labyrinth;
