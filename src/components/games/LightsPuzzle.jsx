import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { StatBar } from './shared/ui';
import { useBest } from './shared/hooks';
import { shuffle } from './shared/utils';

const N = 5;

const toggle = (grid, i) => {
  const next = [...grid];
  const r = Math.floor(i / N);
  const c = i % N;
  [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
    const rr = r + dr;
    const cc = c + dc;
    if (rr >= 0 && rr < N && cc >= 0 && cc < N) next[rr * N + cc] = !next[rr * N + cc];
  });
  return next;
};

// Built backwards from a dark board, so every puzzle is solvable within `par` presses
function makePuzzle(level) {
  const par = Math.min(2 + level, 14);
  let grid = Array(N * N).fill(false);
  shuffle([...Array(N * N).keys()]).slice(0, par).forEach((i) => {
    grid = toggle(grid, i);
  });
  return grid.some(Boolean) ? { grid, par } : makePuzzle(level);
}

const LightsPuzzle = () => {
  const [level, setLevel] = useState(1);
  const [puzzle, setPuzzle] = useState(() => makePuzzle(1));
  const [grid, setGrid] = useState(puzzle.grid);
  const [moves, setMoves] = useState(0);
  const [best, submitBest] = useBest('minigames.lights.bestLevel');
  const solved = grid.every((v) => !v);

  const press = (i) => {
    if (solved) return;
    const next = toggle(grid, i);
    setGrid(next);
    setMoves(moves + 1);
    if (next.every((v) => !v)) submitBest(level);
  };

  const load = (lvl) => {
    const p = makePuzzle(lvl);
    setLevel(lvl);
    setPuzzle(p);
    setGrid(p.grid);
    setMoves(0);
  };

  return (
    <div>
      <StatBar stats={[['Level', level], ['Moves', moves], ['Par', puzzle.par], ['Best level', best ?? '–']]}>
        <button
          type="button"
          onClick={() => {
            setGrid(puzzle.grid);
            setMoves(0);
          }}
          className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm"
        >
          <RotateCcw size={16} /> Reset
        </button>
        <button type="button" onClick={() => load(1)} className="btn-secondary !py-1.5 !px-3 text-sm">
          Restart from level 1
        </button>
      </StatBar>
      <p className="text-center text-gray-400 mb-6">
        Switch every light off. Pressing a tile flips it and its four neighbours.
      </p>
      <div className="grid grid-cols-5 gap-2 md:gap-3 max-w-sm mx-auto mb-6">
        {grid.map((on, i) => (
          <button
            key={i}
            type="button"
            onClick={() => press(i)}
            aria-label={`Light ${i + 1} ${on ? 'on' : 'off'}`}
            aria-pressed={on}
            className={`aspect-square rounded-lg border transition-all duration-150 ${on ? '' : 'bg-dark-bg border-dark-border hover:border-primary/60'}`}
            style={on ? { background: '#facc15', borderColor: '#fde047', boxShadow: '0 0 18px rgba(250,204,21,0.55)' } : undefined}
          />
        ))}
      </div>
      {solved && (
        <div className="text-center">
          <p className="text-xl font-bold mb-4">
            Lights out in {moves} move{moves === 1 ? '' : 's'}! {moves <= puzzle.par ? '⭐ At or under par' : ''}
          </p>
          <button type="button" onClick={() => load(level + 1)} className="btn-primary">
            Next level
          </button>
        </div>
      )}
    </div>
  );
};

export default LightsPuzzle;
