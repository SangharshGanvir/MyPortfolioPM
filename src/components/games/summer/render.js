// Drawing for the Summer Games: stadium backdrop, broadcast-style panels and an articulated athlete.
import { hash01, lerp, roundRect, text } from '../shared/utils';

// ---- Colours ----

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (f < 0) {
    r *= 1 + f;
    g *= 1 + f;
    b *= 1 + f;
  } else {
    r += (255 - r) * f;
    g += (255 - g) * f;
    b += (255 - b) * f;
  }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// ---- Stadium backdrop (pre-rendered tiles, scrolled with parallax) ----

// Muted shirt colours so the crowd reads as a backdrop rather than noise
const CROWD = ['#9f4a4d', '#46628f', '#b9bcc4', '#a8903f', '#4f7a5a', '#a86a3e', '#6d5a8a', '#2b3345', '#3f7c78', '#8c5a72'];
const CROWD_SKIN = ['#c9a487', '#b48a5c', '#9c6c42', '#74492a', '#4e3220'];
const tiles = {};

function tile(name, w, h, paint) {
  if (!tiles[name]) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h);
    tiles[name] = c;
  }
  return tiles[name];
}

const standsTile = () =>
  tile('stands', 840, 140, (x, w, h) => {
    x.fillStyle = '#20263a';
    x.fillRect(0, 0, w, h);
    const rows = 15;
    for (let row = 0; row < rows; row++) {
      const y = 4 + row * 9;
      x.fillStyle = row % 2 ? '#283047' : '#242b40';
      x.fillRect(0, y, w, 9);
      for (let col = 0; col < 120; col++) {
        const seed = row * 977 + col * 13;
        if (hash01(seed) < 0.18) continue;
        const cx = col * 7 + (row % 2) * 3.5;
        x.fillStyle = CROWD[Math.floor(hash01(seed + 5) * CROWD.length)];
        x.fillRect(cx, y + 4, 5, 5);
        x.fillStyle = CROWD_SKIN[Math.floor(hash01(seed + 9) * CROWD_SKIN.length)];
        x.fillRect(cx + 1, y + 0.5, 3, 3.5);
      }
    }
    // Aisles, and shade that deepens towards the back rows
    x.fillStyle = '#1a1f2e';
    for (let a = 0; a < w; a += 210) x.fillRect(a + 100, 0, 6, h);
    const depth = x.createLinearGradient(0, 0, 0, h);
    depth.addColorStop(0, 'rgba(10,14,26,0.55)');
    depth.addColorStop(1, 'rgba(10,14,26,0.15)');
    x.fillStyle = depth;
    x.fillRect(0, 0, w, h);
  });

const BOARDS = [
  { bg: '#135bec', fg: '#ffffff', label: 'SUMMER GAMES 2026' },
  { bg: '#f5f5f5', fg: '#0f172a', label: 'RUN · JUMP · THROW' },
  { bg: '#0f172a', fg: '#facc15', label: 'FAIR PLAY' },
  { bg: '#16a34a', fg: '#ffffff', label: 'CITIUS · ALTIUS' },
];

const boardsTile = () =>
  tile('boards', 960, 24, (x, w, h) => {
    BOARDS.forEach((b, i) => {
      x.fillStyle = b.bg;
      x.fillRect(i * 240, 0, 240, h);
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.fillRect(i * 240 + 238, 0, 2, h);
      text(x, b.label, i * 240 + 120, h / 2 + 1, { size: 12, color: b.fg, weight: 800 });
    });
  });

function repeatX(ctx, img, offset, y, h, W) {
  const w = img.width;
  let start = -(((offset % w) + w) % w);
  for (let x = start; x < W; x += w) ctx.drawImage(img, x, y, w, h);
}

/**
 * Sky, roof, crowd, front wall and advertising boards. camPx is the camera position in
 * screen pixels; the crowd scrolls at a fraction of it for parallax.
 */
export function drawStadium(ctx, W, camPx, { boardsY = 212, top = 0 } = {}) {
  const sky = ctx.createLinearGradient(0, top, 0, top + 70);
  sky.addColorStop(0, '#5b8fd1');
  sky.addColorStop(1, '#a9cbee');
  ctx.fillStyle = sky;
  ctx.fillRect(0, top, W, 70);
  // Roof edge with floodlights
  ctx.fillStyle = '#1b2030';
  ctx.fillRect(0, top + 40, W, 22);
  const lightOff = -(((camPx * 0.3) % 160) + 160) % 160;
  for (let x = lightOff; x < W + 160; x += 160) {
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + 20, top + 44, 26, 5);
    ctx.fillStyle = 'rgba(254,249,195,0.25)';
    ctx.fillRect(x + 16, top + 49, 34, 4);
  }
  repeatX(ctx, standsTile(), camPx * 0.35, top + 62, boardsY - top - 74, W);
  ctx.fillStyle = '#11151f';
  ctx.fillRect(0, boardsY - 12, W, 12);
  repeatX(ctx, boardsTile(), camPx, boardsY, 24, W);
}

// ---- Broadcast graphics ----

export function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(8, 12, 26, ${alpha})`;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
}

/** Centred message on a dark strip so it stays readable over any backdrop. */
export function banner(ctx, str, x, y, { size = 24, color = '#fff', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px 'Inter Variable', Inter, system-ui, sans-serif`;
  const w = ctx.measureText(str).width + size * 1.4;
  panel(ctx, x - w / 2, y - size * 0.95, w, size * 1.9, 0.72);
  text(ctx, str, x, y + 1, { size, color, weight: 800 });
  ctx.restore();
}

/** Coloured flag-style chip for a nation. */
export function kitChip(ctx, x, y, w, h, nation) {
  ctx.fillStyle = nation.kit;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = nation.trim;
  ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
}

/** Horizontal meter with an optional highlighted target zone. */
export function meter(ctx, x, y, w, h, value, { zone, color = '#38bdf8' } = {}) {
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y, w, h);
  if (zone) {
    ctx.fillStyle = 'rgba(34,197,94,0.45)';
    ctx.fillRect(x + w * zone[0], y, w * (zone[1] - zone[0]), h);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, value)), h);
}

// ---- Athlete ----
// Pose angles are radians measured from "straight down", positive = towards the direction
// of travel. Index 0 is the limb nearest the camera, index 1 the far one.

const LIMB = { th: 0.46, sh: 0.47, to: 0.56, ua: 0.3, fa: 0.28, nk: 0.09, hd: 0.115 };
const footDrop = (a, k) => LIMB.th * Math.cos(a) + LIMB.sh * Math.cos(a - k);

/** Height of the hip above the ground when the lowest foot touches it. */
export const hipHeight = (p) => Math.max(footDrop(p.thigh[0], p.knee[0]), footDrop(p.thigh[1], p.knee[1]), 0.12);

export const STAND = { lean: 0.03, thigh: [0.06, -0.06], knee: [0.08, 0.08], arm: [0.12, -0.08], elbow: [0.3, 0.3] };
export const MARKS = { lean: 1.0, thigh: [1.5, 0.9], knee: [2.4, 2.2], arm: [0, 0.02], elbow: [0, 0] };
export const SET = { lean: 1.7, thigh: [1.2, 0.3], knee: [1.9, 1.3], arm: [0, 0.02], elbow: [0, 0] };

/** Sprinting gait. ph advances by 2π every two steps. */
export function runPose(ph, lean = 0.14, amp = 1) {
  const leg = (q) => ({
    a: 0.28 + 0.82 * amp * Math.sin(q),
    k: 0.25 + 1.75 * amp * Math.pow(Math.max(0, Math.cos(q - 0.5)), 1.4),
  });
  const n = leg(ph);
  const f = leg(ph + Math.PI);
  return {
    lean,
    thigh: [n.a, f.a],
    knee: [n.k, f.k],
    arm: [0.1 - 0.95 * amp * Math.sin(ph), 0.1 + 0.95 * amp * Math.sin(ph)],
    elbow: [1.25 + 0.4 * Math.max(0, -Math.sin(ph)), 1.25 + 0.4 * Math.max(0, Math.sin(ph))],
  };
}

export function lerpPose(a, b, t) {
  const l2 = (k) => [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
  return {
    lean: lerp(a.lean, b.lean, t),
    thigh: l2('thigh'),
    knee: l2('knee'),
    arm: l2('arm'),
    elbow: l2('elbow'),
    air: lerp(a.air ?? 0, b.air ?? 0, t),
  };
}

/**
 * Draw an athlete whose hip is at x, standing on ground line gy, s pixels per metre.
 * pose.air lifts the body off the ground (metres). Returns key joint positions.
 */
export function drawAthlete(ctx, x, gy, s, p, look, { facing = 1, shadow = true } = {}) {
  const f = facing;
  const drop = hipHeight(p);
  const hip = [x, gy - (drop + (p.air ?? 0)) * s];
  const along = (o, ang, len) => [o[0] + Math.sin(ang) * len * s * f, o[1] + Math.cos(ang) * len * s];
  const shoulder = [hip[0] + Math.sin(p.lean) * LIMB.to * s * f, hip[1] - Math.cos(p.lean) * LIMB.to * s];
  const neck = LIMB.nk + LIMB.hd;
  const head = [shoulder[0] + Math.sin(p.lean) * neck * s * f, shoulder[1] - Math.cos(p.lean) * neck * s];

  if (shadow) {
    const lift = Math.max(0, Math.min(1, (p.air ?? 0) / 2));
    ctx.fillStyle = `rgba(0,0,0,${0.28 * (1 - lift)})`;
    ctx.beginPath();
    ctx.ellipse(x, gy, 0.42 * s, 0.07 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const seg = (a, b, w, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, w * s);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  };
  const leg = (i, d) => {
    const knee = along(hip, p.thigh[i], LIMB.th);
    const shinA = p.thigh[i] - p.knee[i];
    const foot = along(knee, shinA, LIMB.sh);
    const toe = [foot[0] + Math.cos(shinA) * 0.17 * s * f, foot[1] - Math.sin(shinA) * 0.17 * s];
    seg(knee, foot, 0.1, shade(look.skin, d));
    seg(hip, knee, 0.14, shade(look.skin, d));
    seg(foot, toe, 0.085, shade(look.shoe ?? '#f4f4f5', d));
    seg(hip, [lerp(hip[0], knee[0], 0.45), lerp(hip[1], knee[1], 0.45)], 0.18, shade(look.trim, d));
    return foot;
  };
  const arm = (i, d) => {
    const elbow = along(shoulder, p.arm[i], LIMB.ua);
    const hand = along(elbow, p.arm[i] + p.elbow[i], LIMB.fa);
    seg(shoulder, elbow, 0.085, shade(look.skin, d));
    seg(elbow, hand, 0.075, shade(look.skin, d));
    return hand;
  };

  const farHand = arm(1, -0.3);
  leg(1, -0.3);
  // Singlet with a trim stripe
  seg(hip, shoulder, 0.27, look.kit);
  seg(
    [lerp(hip[0], shoulder[0], 0.25), lerp(hip[1], shoulder[1], 0.25)],
    [lerp(hip[0], shoulder[0], 0.55), lerp(hip[1], shoulder[1], 0.55)],
    0.1,
    look.trim,
  );
  seg(shoulder, head, 0.08, look.skin);
  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.arc(head[0], head[1], LIMB.hd * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  // Hair over the crown and the back of the head
  ctx.arc(head[0], head[1], LIMB.hd * s * 1.02, f > 0 ? Math.PI * 0.75 : Math.PI * 1.25, f > 0 ? Math.PI * 1.85 : Math.PI * 0.15 + Math.PI * 2);
  ctx.fill();
  const nearFoot = leg(0, 0);
  const hand = arm(0, 0);
  return { hip, shoulder, head, hand, farHand, foot: nearFoot };
}
