import { useRef, useState } from 'react';
import { Pill, StatBar } from '../shared/ui';
import { fmtClock, useBestMap, useNow } from './common';

const SIZES = { 5: 'h-10 w-10', 10: 'h-7 w-7', 15: 'h-5 w-5' };
const EMPTY = 0;
const FILL = 1;
const CROSS = 2;

/** Run lengths of filled cells in a line, e.g. [1,1,0,1] → [2,1]. */
const runs = (line) => {
  const out = [];
  let k = 0;
  for (const v of line) {
    if (v === FILL) k++;
    else if (k) {
      out.push(k);
      k = 0;
    }
  }
  if (k) out.push(k);
  return out;
};
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const rowOf = (g, n, r) => g.slice(r * n, r * n + n);
const colOf = (g, n, c) => Array.from({ length: n }, (_, r) => g[r * n + c]);

function puzzle(n) {
  // Random picture with no blank rows or columns
  for (;;) {
    const sol = Array.from({ length: n * n }, () => (Math.random() < 0.58 ? FILL : EMPTY));
    const rows = Array.from({ length: n }, (_, r) => runs(rowOf(sol, n, r)));
    const cols = Array.from({ length: n }, (_, c) => runs(colOf(sol, n, c)));
    if (rows.every((r) => r.length) && cols.every((c) => c.length)) return { rows, cols };
  }
}

const Nonogram = () => {
  const [n, setN] = useState(10);
  const [clues, setClues] = useState(() => puzzle(10));
  const [grid, setGrid] = useState(() => Array(100).fill(EMPTY));
  const [mode, setMode] = useState(FILL);
  const [state, setState] = useState('ready'); // ready | playing | won
  const [startAt, setStartAt] = useState(0);
  const [time, setTime] = useState(0);
  const [bests, submitBest] = useBestMap('minigames.nonogram.best');
  const paint = useRef(null); // value being painted while dragging
  const gridRef = useRef(grid); // latest grid for rapid pointer events between renders
  const now = useNow(state === 'playing', 250);

  const reset = (size = n) => {
    setN(size);
    setClues(puzzle(size));
    gridRef.current = Array(size * size).fill(EMPTY);
    setGrid(gridRef.current);
    setState('ready');
    setTime(0);
  };

  const rowDone = (g, r) => same(runs(rowOf(g, n, r)), clues.rows[r]);
  const colDone = (g, c) => same(runs(colOf(g, n, c)), clues.cols[c]);

  const apply = (i, value, at) => {
    if (state === 'won' || gridRef.current[i] === value) return;
    const next = [...gridRef.current];
    next[i] = value;
    gridRef.current = next;
    let t0 = startAt;
    if (state === 'ready') {
      t0 = at;
      setStartAt(at);
      setState('playing');
    }
    setGrid(next);
    const solved = Array.from({ length: n }, (_, k) => k).every((k) => rowDone(next, k) && colDone(next, k));
    if (solved) {
      const t = at - t0;
      setTime(t);
      setState('won');
      submitBest(String(n), Math.round(t));
    }
  };

  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-cell]');
    return el ? Number(el.dataset.cell) : null;
  };

  const down = (e, i) => {
    e.preventDefault();
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const want = e.button === 2 ? CROSS : mode;
    // Pressing a cell that already has this mark clears it, and the drag clears too
    const value = gridRef.current[i] === want ? EMPTY : want;
    paint.current = value;
    apply(i, value, e.timeStamp);
  };

  const move = (e) => {
    if (paint.current == null) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i != null) apply(i, paint.current, e.timeStamp);
  };

  const up = () => {
    paint.current = null;
  };

  const maxRow = Math.max(...clues.rows.map((r) => r.length));
  const maxCol = Math.max(...clues.cols.map((c) => c.length));
  const cell = SIZES[n];
  const elapsed = state === 'playing' ? Math.max(0, now - startAt) : time;
  const border = (k) => (k % 5 === 4 && k !== n - 1 ? '2px solid rgba(128,128,128,0.6)' : '1px solid rgba(128,128,128,0.25)');

  return (
    <div>
      <StatBar stats={[['Time', fmtClock(elapsed)], ['Best', bests[n] != null ? fmtClock(bests[n]) : '—']]}>
        {[5, 10, 15].map((s) => (
          <Pill key={s} active={n === s} onClick={() => reset(s)}>
            {s}×{s}
          </Pill>
        ))}
      </StatBar>
      <p className="text-sm text-gray-400 mb-4">
        Numbers give the runs of filled squares in each row and column, in order, with at least one gap between runs. Fill the grid
        to match every clue. Drag to paint; right-click or Cross mode marks squares you know are empty.
      </p>
      <div className="flex justify-center gap-2 mb-4">
        <Pill active={mode === FILL} onClick={() => setMode(FILL)}>
          ■ Fill
        </Pill>
        <Pill active={mode === CROSS} onClick={() => setMode(CROSS)}>
          ✕ Cross
        </Pill>
        <button type="button" onClick={() => reset()} className="btn-secondary !py-1.5 !px-3 text-sm">
          New puzzle
        </button>
      </div>
      <div className="overflow-x-auto pb-2">
        <table
          className="mx-auto border-collapse select-none touch-none"
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          onPointerCancel={up}
          onContextMenu={(e) => e.preventDefault()}
        >
          <thead>
            <tr>
              <th />
              {clues.cols.map((c, k) => (
                <th
                  key={k}
                  className="align-bottom font-semibold text-xs leading-tight px-0.5 pb-1"
                  style={{ height: `${maxCol * 1.05}rem`, opacity: colDone(grid, k) ? 0.35 : 1 }}
                >
                  {c.map((v, j) => (
                    <div key={j}>{v}</div>
                  ))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clues.rows.map((r, row) => (
              <tr key={row}>
                <th
                  className="font-semibold text-xs pr-2 whitespace-nowrap"
                  style={{ minWidth: `${maxRow * 1.1}rem`, opacity: rowDone(grid, row) ? 0.35 : 1 }}
                >
                  <span className="flex justify-end gap-2">
                    {r.map((v, j) => (
                      <span key={j}>{v}</span>
                    ))}
                  </span>
                </th>
                {Array.from({ length: n }, (_, col) => {
                  const i = row * n + col;
                  const v = grid[i];
                  return (
                    <td
                      key={col}
                      data-cell={i}
                      onPointerDown={(e) => down(e, i)}
                      className={`${cell} p-0 text-center cursor-pointer`}
                      style={{
                        background: v === FILL ? (state === 'won' ? '#135bec' : '#e2e8f0') : 'rgba(128,128,128,0.08)',
                        color: '#94a3b8',
                        borderRight: border(col),
                        borderBottom: border(row),
                        borderLeft: '1px solid rgba(128,128,128,0.25)',
                        borderTop: '1px solid rgba(128,128,128,0.25)',
                      }}
                    >
                      {v === CROSS ? '✕' : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-center mt-4 font-semibold h-6" aria-live="polite">
        {state === 'won' ? `Solved in ${fmtClock(time)}! 🎉` : ''}
      </p>
    </div>
  );
};

export default Nonogram;
