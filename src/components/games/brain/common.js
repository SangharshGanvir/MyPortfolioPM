// Shared helpers for the brain tests and logic puzzles.
import { useEffect, useState } from 'react';

export const clamp100 = (v) => Math.round(Math.max(0, Math.min(100, v)));

/** Plain-language band for a 0–100 score. */
export const ratingFor = (score) =>
  score >= 85 ? 'Exceptional' : score >= 70 ? 'Excellent' : score >= 50 ? 'Above average' : score >= 35 ? 'Average' : 'Keep practising';

/** A timestamp (performance.now) refreshed every `step` ms while active. */
export function useNow(active, step = 100) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setNow(performance.now()), step);
    return () => clearInterval(id);
  }, [active, step]);
  return now;
}

export const fmtSecs = (ms) => `${(ms / 1000).toFixed(1)} s`;
export const fmtClock = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Best value per key (e.g. per board size) kept in one localStorage entry. */
export function useBestMap(storageKey, { lowerIsBetter = true } = {}) {
  const [map, setMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) ?? {};
    } catch {
      return {};
    }
  });
  const submit = (key, value) =>
    setMap((prev) => {
      const old = prev[key];
      if (old != null && (lowerIsBetter ? value >= old : value <= old)) return prev;
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  return [map, submit];
}

// ---- Scores (0–100) used by the Brain Check-up, anchored on typical adult results ----

export const SCORE = {
  reaction: (avgMs) => clamp100(((400 - avgMs) / 250) * 100), // 150 ms → 100, ~275 ms → 50
  digits: (span) => clamp100(((span - 3) / 9) * 100), // 7 digits ≈ 44, 12 → 100
  stroop: (perMinute, accuracy) => clamp100(((perMinute - 20) / 70) * 100 * accuracy * accuracy), // 55/min ≈ 50, 90/min → 100
  visual: (levels) => clamp100((levels / 14) * 100), // 8 levels ≈ 57
  schulte: (ms) => clamp100(((60000 - ms) / 48000) * 100), // 12 s → 100, 36 s → 50
};
