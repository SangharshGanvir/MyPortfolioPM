import { useRef, useState } from 'react';
import { GameCanvas, Overlay, OverlayButton, StatBar, TouchControls } from './shared/ui';
import { useBest, useGameInput } from './shared/hooks';
import { circle, rand, roundRect, text } from './shared/utils';

const W = 800;
const H = 300;
const GROUND = 250;
const PX = 120;
const GRAVITY = 2100;

function newRun() {
  return {
    y: 0, vy: 0, jumps: 0, sliding: false, speed: 330, dist: 0, coins: 0, t: 0,
    obstacles: [], coinList: [], nextSpawn: 500, dead: false, pending: false,
  };
}

function spawn(r) {
  const x = W + 40;
  const roll = Math.random();
  if (r.dist > 1500 && roll < 0.3) {
    r.obstacles.push({ type: 'bat', x, w: 34, h: 18, alt: 40, phase: rand(0, 6) });
  } else if (roll < 0.42 && r.dist > 800) {
    r.obstacles.push({ type: 'rock', x, w: 70, h: 30 });
  } else {
    const h = rand(28, 50);
    r.obstacles.push({ type: 'rock', x, w: rand(28, 42), h });
  }
  if (Math.random() < 0.45) {
    const base = x + rand(160, 240);
    const high = Math.random() < 0.5;
    for (let i = 0; i < 5; i++) {
      r.coinList.push({ x: base + i * 28, alt: high ? 70 + Math.sin((i / 4) * Math.PI) * 50 : 22 });
    }
  }
  r.nextSpawn = rand(300, 520) + r.speed * 0.35;
}

function update(r, dt, input) {
  const jump = input.consume('Space', 'ArrowUp', 'KeyW') || r.pending;
  r.pending = false;
  const down = input.isDown('ArrowDown', 'KeyS');
  r.t += dt;
  r.speed = Math.min(760, 330 + r.t * 9);
  r.dist += r.speed * dt;

  if (jump && (r.y === 0 || r.jumps < 2)) {
    r.vy = r.y === 0 ? 700 : 600;
    r.jumps = r.y === 0 ? 1 : r.jumps + 1;
  }
  r.vy -= GRAVITY * dt * (down && r.y > 0 ? 2 : 1);
  r.y += r.vy * dt;
  if (r.y <= 0) {
    r.y = 0;
    r.vy = 0;
    r.jumps = 0;
  }
  r.sliding = down && r.y === 0;

  r.obstacles.forEach((o) => {
    o.x -= r.speed * dt;
  });
  r.coinList.forEach((c) => {
    c.x -= r.speed * dt;
  });
  r.obstacles = r.obstacles.filter((o) => o.x + o.w > -20);
  r.coinList = r.coinList.filter((c) => c.x > -20 && !c.taken);
  r.nextSpawn -= r.speed * dt;
  if (r.nextSpawn <= 0) spawn(r);

  // Hit boxes (y measured upward from the ground)
  const ph = r.sliding ? 24 : 50;
  const pw = r.sliding ? 40 : 24;
  const box = { l: PX - pw / 2, r: PX + pw / 2, b: r.y, t: r.y + ph };
  for (const o of r.obstacles) {
    const ob = o.type === 'bat' ? { l: o.x, r: o.x + o.w, b: o.alt, t: o.alt + o.h } : { l: o.x + 3, r: o.x + o.w - 3, b: 0, t: o.h - 3 };
    if (box.l < ob.r && box.r > ob.l && box.b < ob.t && box.t > ob.b) {
      r.dead = true;
      return;
    }
  }
  for (const c of r.coinList) {
    if (Math.abs(c.x - PX) < 20 && c.alt > box.b - 10 && c.alt < box.t + 10) {
      c.taken = true;
      r.coins++;
    }
  }
}

const scoreOf = (r) => Math.floor(r.dist / 10) + r.coins * 10;

function drawRunner(ctx, r) {
  const base = GROUND - r.y;
  const phase = r.dist / 22;
  if (r.sliding) {
    roundRect(ctx, PX - 20, base - 22, 40, 18, 8);
    ctx.fillStyle = '#135bec';
    ctx.fill();
    circle(ctx, PX + 16, base - 22, 9, '#f1c27d');
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(PX + 8, base - 20);
    ctx.lineTo(PX - 22, base - 26 + Math.sin(phase * 2) * 3);
    ctx.stroke();
    return;
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  const leg = r.y > 0 ? 0.6 : Math.sin(phase);
  ctx.beginPath();
  ctx.moveTo(PX, base - 20);
  ctx.lineTo(PX + leg * 10, base);
  ctx.moveTo(PX, base - 20);
  ctx.lineTo(PX - leg * 10, base);
  ctx.stroke();
  roundRect(ctx, PX - 9, base - 44, 18, 26, 7);
  ctx.fillStyle = '#135bec';
  ctx.fill();
  circle(ctx, PX + 2, base - 52, 9, '#f1c27d');
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(PX - 8, base - 62, 18, 5);
  circle(ctx, PX + 5, base - 53, 1.6, '#111');
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(PX - 4, base - 42);
  ctx.lineTo(PX - 24, base - 46 + Math.sin(phase * 2) * 4);
  ctx.stroke();
}

function draw(ctx, r) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#fde68a');
  sky.addColorStop(1, '#fb923c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);
  circle(ctx, 640, 70, 36, '#fff7ed');

  // Parallax canyon layers
  const layer = (speed, color, peaks, top) => {
    const off = (r.dist * speed) % 400;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    for (let x = -off; x < W + 400; x += 400) {
      peaks.forEach(([px, py]) => ctx.lineTo(x + px, top + py));
    }
    ctx.lineTo(W, GROUND);
    ctx.fill();
  };
  layer(0.1, '#f59e0b', [[0, 70], [60, 20], [120, 20], [180, 80], [260, 40], [330, 40], [400, 70]], 60);
  layer(0.35, '#c2410c', [[0, 90], [50, 40], [140, 40], [170, 110], [250, 60], [340, 60], [400, 90]], 90);

  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, GROUND, W, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  const off = r.dist % 60;
  for (let x = -off; x < W; x += 60) ctx.fillRect(x, GROUND + 20, 26, 4);

  r.coinList.forEach((c) => {
    circle(ctx, c.x, GROUND - c.alt, 8, '#facc15');
    circle(ctx, c.x - 2, GROUND - c.alt - 2, 3, '#fef9c3');
  });
  r.obstacles.forEach((o) => {
    if (o.type === 'bat') {
      const y = GROUND - o.alt - o.h / 2;
      const flap = Math.sin(r.t * 18 + o.phase) * 8;
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.moveTo(o.x + 17, y);
      ctx.lineTo(o.x, y - flap);
      ctx.lineTo(o.x + 10, y + 4);
      ctx.lineTo(o.x + 17, y + 2);
      ctx.lineTo(o.x + 24, y + 4);
      ctx.lineTo(o.x + 34, y - flap);
      ctx.fill();
      circle(ctx, o.x + 17, y + 2, 6, '#3b0764');
      circle(ctx, o.x + 15, y + 1, 1.4, '#facc15');
    } else {
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(o.x, GROUND);
      ctx.lineTo(o.x + o.w * 0.12, GROUND - o.h * 0.7);
      ctx.lineTo(o.x + o.w * 0.45, GROUND - o.h);
      ctx.lineTo(o.x + o.w * 0.85, GROUND - o.h * 0.8);
      ctx.lineTo(o.x + o.w, GROUND);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(o.x + o.w * 0.3, GROUND - o.h * 0.85, o.w * 0.2, 4);
    }
  });
  drawRunner(ctx, r);
  text(ctx, String(scoreOf(r)).padStart(5, '0'), W - 16, 22, { size: 18, align: 'right', weight: 800, color: '#7c2d12' });
  text(ctx, `🪙 ${r.coins}`, W - 16, 46, { size: 14, align: 'right', weight: 700, color: '#7c2d12' });
}

const Runner = () => {
  const input = useGameInput();
  const [phase, setPhase] = useState('menu');
  const [last, setLast] = useState(null);
  const [best, submitBest] = useBest('minigames.runner.best');
  const runRef = useRef(null);

  const start = () => {
    runRef.current = newRun();
    setPhase('playing');
  };

  const onFrame = (ctx, dt) => {
    if (!runRef.current) runRef.current = newRun();
    const r = runRef.current;
    if (phase === 'playing' && !r.dead) {
      update(r, dt, input);
      if (r.dead) {
        const s = scoreOf(r);
        submitBest(s);
        setLast({ score: s, coins: r.coins });
        setPhase('over');
      }
    }
    draw(ctx, r);
    input.endFrame();
  };

  const onPointer = (type) => {
    if (type === 'down' && phase === 'playing' && runRef.current) runRef.current.pending = true;
  };

  return (
    <div>
      <StatBar stats={[['Last score', last?.score ?? '–'], ['Best', best ?? '–']]} />
      <GameCanvas width={W} height={H} onFrame={onFrame} onPointer={onPointer}>
        {phase === 'menu' && (
          <Overlay title="Canyon Dash 🏃" subtitle="Jump boulders (double jump in mid-air), slide under bats and grab coins. It gets faster the further you run.">
            <OverlayButton onClick={start}>Run!</OverlayButton>
          </Overlay>
        )}
        {phase === 'over' && last && (
          <Overlay title="Wiped out!" subtitle={`Score ${last.score} · ${last.coins} coins`}>
            <OverlayButton onClick={start}>Run again</OverlayButton>
          </Overlay>
        )}
      </GameCanvas>
      <TouchControls
        input={input}
        left={[{ code: 'ArrowDown', label: 'Slide' }]}
        right={[{ code: 'Space', label: 'Jump' }]}
      />
    </div>
  );
};

export default Runner;
