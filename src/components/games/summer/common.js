// Shared data and helpers for the Summer Games events (track, field, archery, pool).
import { useCallback, useState } from 'react';
import { useBest } from '../shared/hooks';
import { lerp, pick, rand, shuffle } from '../shared/utils';

export const NATIONS = [
  { code: 'IND', name: 'India', kit: '#ff8f1f', trim: '#0b7a3b' },
  { code: 'USA', name: 'United States', kit: '#1f3f99', trim: '#d22030' },
  { code: 'JAM', name: 'Jamaica', kit: '#ffd21f', trim: '#0a8a3a' },
  { code: 'KEN', name: 'Kenya', kit: '#c8102e', trim: '#151515' },
  { code: 'GBR', name: 'Great Britain', kit: '#14245c', trim: '#d22030' },
  { code: 'JPN', name: 'Japan', kit: '#f2f2f2', trim: '#c8102e' },
  { code: 'BRA', name: 'Brazil', kit: '#ffdc1f', trim: '#1a8f3c' },
  { code: 'FRA', name: 'France', kit: '#1f4fa8', trim: '#f2f2f2' },
  { code: 'GER', name: 'Germany', kit: '#1b1b1b', trim: '#e0b000' },
  { code: 'AUS', name: 'Australia', kit: '#0b7a45', trim: '#ffc61f' },
  { code: 'CAN', name: 'Canada', kit: '#d52b1e', trim: '#f2f2f2' },
  { code: 'ITA', name: 'Italy', kit: '#1f6fd1', trim: '#f2f2f2' },
  { code: 'NGR', name: 'Nigeria', kit: '#0b8a4f', trim: '#f2f2f2' },
  { code: 'CHN', name: 'China', kit: '#d8231b', trim: '#ffd21f' },
  { code: 'RSA', name: 'South Africa', kit: '#0b6b45', trim: '#ffb81c' },
  { code: 'NED', name: 'Netherlands', kit: '#ff6a13', trim: '#f2f2f2' },
];

export const nationOf = (code) => NATIONS.find((n) => n.code === code) ?? NATIONS[0];

// Fictional athletes: common surnames only.
const SURNAMES = {
  IND: ['Sharma', 'Nair', 'Rao', 'Singh', 'Pillai'],
  USA: ['Carter', 'Brooks', 'Hayes', 'Coleman', 'Reed'],
  JAM: ['Campbell', 'Morgan', 'Reid', 'Barrett', 'Grant'],
  KEN: ['Kiprop', 'Chebet', 'Wanjiru', 'Mutai', 'Otieno'],
  GBR: ['Walsh', 'Hughes', 'Bennett', 'Foster', 'Clarke'],
  JPN: ['Sato', 'Kimura', 'Hayashi', 'Mori', 'Ishida'],
  BRA: ['Souza', 'Lima', 'Costa', 'Rocha', 'Alves'],
  FRA: ['Moreau', 'Girard', 'Lefevre', 'Fontaine', 'Roux'],
  GER: ['Becker', 'Wolf', 'Krause', 'Vogel', 'Hartmann'],
  AUS: ['Mitchell', 'Kelly', 'Ryan', 'Doyle', 'Harper'],
  CAN: ['Tremblay', 'Gagnon', 'Roy', 'Leblanc', 'Fraser'],
  ITA: ['Ricci', 'Marino', 'Greco', 'Conti', 'Gallo'],
  NGR: ['Okafor', 'Adeyemi', 'Eze', 'Bello', 'Nwosu'],
  CHN: ['Wang', 'Liu', 'Zhao', 'Chen', 'Sun'],
  RSA: ['Botha', 'Ndlovu', 'Dlamini', 'Naidoo', 'Mokoena'],
  NED: ['de Vries', 'Bakker', 'Visser', 'Smit', 'Mulder'],
};
const INITIALS = 'ABCDEGHJKLMNPRSTVW';
const SKINS = ['#f1c7a3', '#e0ac69', '#c68642', '#a86b3c', '#8d5524', '#5c3a21'];

export const LEVELS = [
  { id: 'club', label: 'Club meet' },
  { id: 'national', label: 'National final' },
  { id: 'world', label: 'World final' },
];
export const levelLabel = (id) => LEVELS.find((l) => l.id === id)?.label ?? id;

/** Player plus `count` rivals from other nations. */
export function makeField(playerCode, count = 7) {
  const codes = shuffle(NATIONS.map((n) => n.code).filter((c) => c !== playerCode)).slice(0, count);
  const rivals = codes.map((code) => ({
    name: `${pick(INITIALS)}. ${pick(SURNAMES[code])}`,
    nation: nationOf(code),
    skin: pick(SKINS),
    isPlayer: false,
  }));
  const player = { name: 'You', nation: nationOf(playerCode), skin: pick(SKINS), isPlayer: true };
  return { player, rivals };
}

export const lookOf = (a) => ({ kit: a.nation.kit, trim: a.nation.trim, skin: a.skin });

/** A rival's mark between [best, worst] of a level's range. */
export const sampleRange = ([best, worst]) => lerp(best, worst, Math.random());

export const rollWind = () => Math.round(rand(-1.6, 2.6) * 10) / 10;
export const fmtWind = (w) => `${w >= 0 ? '+' : '−'}${Math.abs(w).toFixed(1)} m/s`;

// Official rounding: times round up to 1/100 s, distances round down to the centimetre.
export const timeMark = (t) => Math.ceil(t * 100 - 1e-6) / 100;
export const distMark = (d) => Math.floor(d * 100 + 1e-6) / 100;

export const fmtTime = (t) => {
  if (t == null) return '—';
  const c = timeMark(t);
  if (c < 60) return c.toFixed(2);
  const m = Math.floor(c / 60);
  return `${m}:${(c - m * 60).toFixed(2).padStart(5, '0')}`;
};
export const fmtDist = (d) => (d == null ? '—' : `${distMark(d).toFixed(2)} m`);

export const MEDALS = ['🥇', '🥈', '🥉'];
export const MEDAL_NAMES = ['Gold', 'Silver', 'Bronze'];
export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** Sort result rows (mark = null means DQ / DNF / no mark) and number the places. */
export function rankRows(rows, lowerIsBetter) {
  const valid = rows
    .filter((r) => r.mark != null)
    .sort((a, b) => (lowerIsBetter ? a.mark - b.mark : b.mark - a.mark) || (a.tie ?? 0) - (b.tie ?? 0));
  const out = [];
  valid.forEach((r, i) => {
    const prev = out[i - 1];
    const tied = prev && prev.mark === r.mark && (prev.tie ?? 0) === (r.tie ?? 0);
    out.push({ ...r, place: tied ? prev.place : i + 1 });
  });
  return [...out, ...rows.filter((r) => r.mark == null).map((r) => ({ ...r, place: null }))];
}

/** Notes for the player's mark: world record, personal best. */
export function recordNote(mark, { best, wr, lowerIsBetter }) {
  if (mark == null) return '';
  const better = (a, b) => (lowerIsBetter ? a < b : a > b);
  if (wr != null && better(mark, wr)) return 'WR';
  if (best == null || better(mark, best)) return 'PB';
  return '';
}

// ---- Rhythm tapping (alternate left / right) ----

export const createCadence = () => ({ side: null, times: [] });

/** Register a step. Pressing the same side twice is a wasted step. */
export function cadenceTap(c, side, t) {
  if (c.side === side) return false;
  c.side = side;
  c.times.push(t);
  if (c.times.length > 6) c.times.shift();
  return true;
}

/** Steps per second from the last few taps, decaying when the taps stop. */
export function cadenceRate(c, t) {
  const ts = c.times;
  if (ts.length === 0) return 0;
  const last = ts[ts.length - 1];
  let rate = ts.length < 2 ? 2 : (ts.length - 1) / Math.max(last - ts[0], 0.02);
  const gap = t - last;
  if (gap > 1 / rate) rate = Math.min(rate, 1 / gap);
  return rate;
}

// ---- Sound (Web Audio, created on the first user gesture) ----

let audio = null;
export function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!audio && Ctx) audio = new Ctx();
    if (audio?.state === 'suspended') audio.resume();
  } catch {
    audio = null;
  }
}

function noiseBurst(duration, gain, filterFreq) {
  if (!audio) return;
  const len = Math.floor(audio.sampleRate * duration);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = audio.createBufferSource();
  src.buffer = buf;
  const f = audio.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = audio.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(audio.destination);
  src.start();
}

export const sfxGun = () => noiseBurst(0.35, 0.5, 4000);
export const sfxThud = () => noiseBurst(0.12, 0.4, 600);
export const sfxSplash = () => noiseBurst(0.5, 0.25, 1800);

export function sfxBeep(freq = 880, duration = 0.25) {
  if (!audio) return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.18, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + duration);
}

// ---- Settings and per-event session state ----

const SETTINGS_KEY = 'minigames.summer.settings';
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    if (s && NATIONS.some((n) => n.code === s.nation) && LEVELS.some((l) => l.id === s.level)) return s;
  } catch {
    /* ignore */
  }
  return { nation: 'IND', level: 'club' };
}

export function useSummerSettings() {
  const [settings, setSettings] = useState(loadSettings);
  const update = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);
  return [settings, update];
}

/**
 * Stage (intro → live → done), results and personal best for one event.
 * In a championship the level and nation come from the championship instead.
 */
export function useEventSession(id, { lowerIsBetter, championship }) {
  const [settings, update] = useSummerSettings();
  const [stage, setStage] = useState('intro');
  const [rows, setRows] = useState(null);
  const [best, submitBest] = useBest(`minigames.summer.${id}`, { lowerIsBetter });
  return {
    level: championship?.level ?? settings.level,
    nation: championship?.nation ?? settings.nation,
    update,
    stage,
    setStage,
    rows,
    setRows,
    best,
    submitBest,
    championship,
  };
}
