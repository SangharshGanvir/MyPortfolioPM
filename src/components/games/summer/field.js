// Shared scoring for field events with three attempts (long jump, javelin).
import { rand } from '../shared/utils';
import { distMark, fmtDist, rankRows, recordNote, sampleRange } from './common';

export const ATTEMPTS = 3;

/** Give each rival three attempts around a level-based ability. */
export function makeRivalSeries(rivals, range, { foulRate = 0.22, spread = [-0.3, 0.04] } = {}) {
  return rivals.map((a) => {
    const base = sampleRange(range);
    const attempts = Array.from({ length: ATTEMPTS }, () =>
      Math.random() < foulRate ? { foul: true } : { mark: distMark(base + rand(spread[0], spread[1])) },
    );
    return { ...a, attempts };
  });
}

const validMarks = (atts) =>
  atts
    .filter((a) => a && !a.foul)
    .map((a) => a.mark)
    .sort((x, y) => y - x);

export const bestMark = (atts) => validMarks(atts)[0] ?? null;

export const seriesText = (atts) =>
  atts
    .filter(Boolean)
    .map((a) => (a.foul ? 'X' : `${a.mark.toFixed(2)}${a.windy ? 'w' : ''}`))
    .join(' · ');

/** Best rival mark after `round` attempts have been revealed. */
export function leaderAfter(rivals, round) {
  let best = null;
  for (const r of rivals) {
    for (let i = 0; i < round; i++) {
      const a = r.attempts[i];
      if (a && !a.foul && (!best || a.mark > best.mark)) best = { mark: a.mark, nation: r.nation, name: r.name };
    }
  }
  return best;
}

/** Final standings. Ties are split by the second-best mark. */
export function fieldResults({ player, attempts, rivals, best, wr }) {
  const row = (a, atts, isPlayer, note) => {
    const v = validMarks(atts);
    return {
      name: a.name,
      nation: a.nation,
      isPlayer,
      mark: v[0] ?? null,
      tie: -(v[1] ?? 0),
      display: v[0] != null ? fmtDist(v[0]) : 'NM',
      note,
    };
  };
  const legal = attempts.filter((a) => a && !a.foul && !a.windy).map((a) => a.mark);
  const legalBest = legal.length ? Math.max(...legal) : null;
  const rec = legalBest != null ? recordNote(legalBest, { best, wr, lowerIsBetter: false }) : '';
  const rows = rivals.map((r) => row(r, r.attempts, false, seriesText(r.attempts)));
  rows.push(row(player, attempts, true, [rec, seriesText(attempts)].filter(Boolean).join(' · ')));
  return { rows: rankRows(rows, false), legalBest };
}
