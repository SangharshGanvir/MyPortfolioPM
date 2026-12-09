import { useState } from 'react';
import { Flag } from 'lucide-react';
import { Pill, StatBar } from '../shared/ui';
import { fmtClock, useBestMap, useNow } from './common';

const LEVELS = {
  beginner: { label: 'Beginner', rows: 9, cols: 9, mines: 10, cell: 'w-7 h-7 text-sm sm:w-9 sm:h-9 sm:text-base' },
  intermediate: { label: 'Intermediate', rows: 16, cols: 16, mines: 40, cell: 'w-7 h-7 text-sm' },
  expert: { label: 'Expert', rows: 16, cols: 30, mines: 99, cell: 'w-7 h-7 text-sm' },
};
const NUM_COLORS = ['', '#60a5fa', '#4ade80', '#f87171', '#a78bfa', '#fb923c', '#2dd4bf', '#e5e7eb', '#9ca3af'];

const neighbours = (i, rows, cols) => {
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
    }
  return out;
};

const emptyBoard = (lv) => Array.from({ length: lv.rows * lv.cols }, () => ({ mine: false, n: 0, open: false, flag: false }));

/** Lay mines after the first click so the first cell and its neighbours are always safe. */
function layMines(board, lv, safe) {
  const keep = new Set([safe, ...neighbours(safe, lv.rows, lv.cols)]);
  const spots = board.map((_, i) => i).filter((i) => !keep.has(i));
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const next = board.map((c) => ({ ...c }));
  spots.slice(0, lv.mines).forEach((i) => (next[i].mine = true));
  next.forEach((c, i) => (c.n = neighbours(i, lv.rows, lv.cols).filter((k) => next[k].mine).length));
  return next;
}

/** Open cells, flooding outwards from zeros. Returns true if a mine was hit. */
function open(board, lv, start) {
  const stack = [start];
  let boom = false;
  while (stack.length) {
    const i = stack.pop();
    const c = board[i];
    if (c.open || c.flag) continue;
    c.open = true;
    if (c.mine) boom = true;
    else if (c.n === 0) stack.push(...neighbours(i, lv.rows, lv.cols));
  }
  return boom;
}

const Minefield = () => {
  const [levelId, setLevelId] = useState('beginner');
  const lv = LEVELS[levelId];
  const [board, setBoard] = useState(() => emptyBoard(LEVELS.beginner));
  const [state, setState] = useState('ready'); // ready | playing | won | lost
  const [flagMode, setFlagMode] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const [time, setTime] = useState(0);
  const [hit, setHit] = useState(null);
  const [bests, submitBest] = useBestMap('minigames.minefield.best');
  const now = useNow(state === 'playing', 250);

  const reset = (id = levelId) => {
    setLevelId(id);
    setBoard(emptyBoard(LEVELS[id]));
    setState('ready');
    setHit(null);
    setTime(0);
  };

  const settle = (next, at, boomAt, t0) => {
    if (boomAt != null) {
      next.forEach((c) => c.mine && (c.open = true));
      setHit(boomAt);
      setState('lost');
      setTime(at - t0);
    } else if (next.every((c) => c.mine || c.open)) {
      next.forEach((c) => c.mine && (c.flag = true));
      const t = at - t0;
      setTime(t);
      setState('won');
      submitBest(levelId, Math.round(t));
    }
    setBoard(next);
  };

  const reveal = (i, at) => {
    if (state === 'won' || state === 'lost') return;
    let next = board.map((c) => ({ ...c }));
    const t0 = state === 'ready' ? at : startAt;
    if (state === 'ready') {
      next = layMines(next, lv, i);
      setStartAt(at);
      setState('playing');
    }
    const c = next[i];
    if (c.flag) return;
    if (c.open && c.n > 0) {
      // Chord: open the neighbours when enough flags surround a number
      const around = neighbours(i, lv.rows, lv.cols);
      if (around.filter((k) => next[k].flag).length !== c.n) return;
      let boomAt = null;
      around.forEach((k) => {
        if (open(next, lv, k)) boomAt = k;
      });
      settle(next, at, boomAt, t0);
      return;
    }
    settle(next, at, open(next, lv, i) ? i : null, t0);
  };

  const toggleFlag = (i) => {
    if (state !== 'playing' || board[i].open) return;
    setBoard(board.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c)));
  };

  const flags = board.filter((c) => c.flag).length;
  const elapsed = state === 'playing' ? Math.max(0, now - startAt) : time;
  const face = state === 'won' ? '😎' : state === 'lost' ? '😵' : '🙂';

  return (
    <div>
      <StatBar
        stats={[
          ['Mines left', lv.mines - flags],
          ['Time', fmtClock(elapsed)],
          ['Best', bests[levelId] != null ? fmtClock(bests[levelId]) : '—'],
        ]}
      >
        {Object.entries(LEVELS).map(([id, l]) => (
          <Pill key={id} active={levelId === id} onClick={() => reset(id)}>
            {l.label}
          </Pill>
        ))}
      </StatBar>
      <div className="flex items-center justify-center gap-3 mb-4">
        <button type="button" onClick={() => reset()} className="text-3xl" aria-label="New game">
          {face}
        </button>
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          aria-pressed={flagMode}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium"
          style={flagMode ? { borderColor: '#ef4444', color: '#ef4444' } : { borderColor: 'rgba(128,128,128,0.4)' }}
        >
          <Flag size={16} /> Flag mode {flagMode ? 'on' : 'off'}
        </button>
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="grid gap-0.5 mx-auto w-max" style={{ gridTemplateColumns: `repeat(${lv.cols}, auto)` }} onContextMenu={(e) => e.preventDefault()}>
          {board.map((c, i) => {
            const wrongFlag = state === 'lost' && c.flag && !c.mine;
            return (
              <button
                key={i}
                type="button"
                onClick={(e) => (flagMode ? toggleFlag(i) : reveal(i, e.timeStamp))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  toggleFlag(i);
                }}
                aria-label={c.open ? (c.mine ? 'Mine' : c.n ? `${c.n}` : 'Empty') : c.flag ? 'Flagged' : 'Hidden'}
                className={`${lv.cell} rounded-sm font-bold flex items-center justify-center select-none`}
                style={{
                  background: c.open ? (i === hit ? '#b91c1c' : 'rgba(128,128,128,0.12)') : 'rgba(128,128,128,0.38)',
                  color: c.open && !c.mine ? NUM_COLORS[c.n] : undefined,
                  boxShadow: c.open ? 'none' : 'inset 0 -2px 0 rgba(0,0,0,0.25)',
                }}
              >
                {wrongFlag ? '❌' : c.flag ? '🚩' : c.open ? (c.mine ? '💣' : c.n || '') : ''}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-center mt-4 font-semibold h-6" aria-live="polite">
        {state === 'won' ? `Cleared in ${fmtClock(time)}! 🎉` : state === 'lost' ? 'Boom! Click the face to try again.' : state === 'ready' ? 'Your first click is always safe.' : ''}
      </p>
    </div>
  );
};

export default Minefield;
