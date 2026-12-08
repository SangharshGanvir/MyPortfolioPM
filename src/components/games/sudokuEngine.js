// Sudoku generator: builds a full grid, then removes clues while the puzzle
// still has exactly one solution. Grids are 81-length arrays, 0 = empty.

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const peers = (i) => {
  const r = Math.floor(i / 9);
  const c = i % 9;
  const br = r - (r % 3);
  const bc = c - (c % 3);
  const out = new Set();
  for (let k = 0; k < 9; k++) {
    out.add(r * 9 + k);
    out.add(k * 9 + c);
    out.add((br + Math.floor(k / 3)) * 9 + bc + (k % 3));
  }
  out.delete(i);
  return [...out];
};

const PEERS = Array.from({ length: 81 }, (_, i) => peers(i));

function candidates(grid, i) {
  let mask = 0;
  for (const p of PEERS[i]) if (grid[p]) mask |= 1 << grid[p];
  const out = [];
  for (let d = 1; d <= 9; d++) if (!(mask & (1 << d))) out.push(d);
  return out;
}

// Count solutions up to `limit`, filling the most constrained cell first
function countSolutions(grid, limit = 2) {
  let best = -1;
  let bestCands = null;
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue;
    const c = candidates(grid, i);
    if (!c.length) return 0;
    if (!bestCands || c.length < bestCands.length) {
      best = i;
      bestCands = c;
      if (c.length === 1) break;
    }
  }
  if (best === -1) return 1;
  let total = 0;
  for (const d of bestCands) {
    grid[best] = d;
    total += countSolutions(grid, limit - total);
    grid[best] = 0;
    if (total >= limit) break;
  }
  return total;
}

function fill(grid) {
  const i = grid.indexOf(0);
  if (i === -1) return true;
  for (const d of shuffle(candidates(grid, i))) {
    grid[i] = d;
    if (fill(grid)) return true;
  }
  grid[i] = 0;
  return false;
}

export const DIFFICULTY = { easy: 38, medium: 46, hard: 53 };

export function generate(level = 'easy') {
  const solution = Array(81).fill(0);
  fill(solution);
  const puzzle = [...solution];
  let removed = 0;
  for (const i of shuffle([...Array(81).keys()])) {
    if (removed >= DIFFICULTY[level]) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions([...puzzle]) === 1) removed++;
    else puzzle[i] = keep;
  }
  return { puzzle, solution };
}

export { countSolutions };
