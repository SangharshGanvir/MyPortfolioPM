import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Pill, StatBar } from './shared/ui';

const BEST_KEY = 'minigames.slide.bestMoves';
const isSolved = (t) => t.every((v, i) => v === (i === t.length - 1 ? 0 : i + 1));

function scramble(n) {
  const tiles = [...Array(n * n - 1).keys()].map((i) => i + 1).concat(0);
  let blank = n * n - 1;
  let prev = -1;
  for (let k = 0; k < n * n * 40; k++) {
    const r = Math.floor(blank / n);
    const c = blank % n;
    const opts = [];
    if (r > 0) opts.push(blank - n);
    if (r < n - 1) opts.push(blank + n);
    if (c > 0) opts.push(blank - 1);
    if (c < n - 1) opts.push(blank + 1);
    const choices = opts.filter((o) => o !== prev);
    const next = choices[Math.floor(Math.random() * choices.length)];
    tiles[blank] = tiles[next];
    tiles[next] = 0;
    prev = blank;
    blank = next;
  }
  return isSolved(tiles) ? scramble(n) : tiles;
}

const loadBests = () => {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
};

const SlidePuzzle = () => {
  const [size, setSize] = useState(3);
  const [tiles, setTiles] = useState(() => scramble(3));
  const [moves, setMoves] = useState(0);
  const [bests, setBests] = useState(loadBests);
  const won = isSolved(tiles);

  const restart = (n = size) => {
    setSize(n);
    setTiles(scramble(n));
    setMoves(0);
  };

  const move = (i) => {
    if (won) return;
    const n = size;
    const b = tiles.indexOf(0);
    const br = Math.floor(b / n);
    const bc = b % n;
    const r = Math.floor(i / n);
    const c = i % n;
    if ((br !== r && bc !== c) || i === b) return;
    const step = br === r ? (c > bc ? 1 : -1) : r > br ? n : -n;
    const t = [...tiles];
    let cur = b;
    let count = 0;
    while (cur !== i) {
      t[cur] = t[cur + step];
      cur += step;
      count++;
    }
    t[i] = 0;
    const total = moves + count;
    setTiles(t);
    setMoves(total);
    if (isSolved(t) && (bests[n] === undefined || total < bests[n])) {
      const next = { ...bests, [n]: total };
      setBests(next);
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      const map = { ArrowLeft: [0, 1], ArrowRight: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] };
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      const b = tiles.indexOf(0);
      const r = Math.floor(b / size) + d[0];
      const c = (b % size) + d[1];
      if (r >= 0 && r < size && c >= 0 && c < size) move(r * size + c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div>
      <StatBar stats={[['Moves', moves], [`Best (${size}×${size})`, bests[size] ?? '–']]}>
        <Pill active={size === 3} onClick={() => restart(3)}>3 × 3</Pill>
        <Pill active={size === 4} onClick={() => restart(4)}>4 × 4</Pill>
        <button type="button" onClick={() => restart()} className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm">
          <RotateCcw size={16} /> Shuffle
        </button>
      </StatBar>

      {won && (
        <div className="mb-5 p-4 rounded-lg bg-primary/10 border border-primary/30 text-center">
          Solved in <strong>{moves}</strong> moves! 🎉
        </div>
      )}

      <div className="relative mx-auto w-full select-none" style={{ maxWidth: 420, aspectRatio: '1' }}>
        {tiles.map((v, i) =>
          v === 0 ? null : (
            <button
              key={v}
              type="button"
              onClick={() => move(i)}
              aria-label={`Tile ${v}`}
              className="absolute p-1 transition-all duration-150 ease-out"
              style={{
                width: `${100 / size}%`,
                height: `${100 / size}%`,
                left: `${((i % size) * 100) / size}%`,
                top: `${(Math.floor(i / size) * 100) / size}%`,
              }}
            >
              <span
                className={`w-full h-full rounded-lg flex items-center justify-center font-bold text-2xl md:text-3xl border ${
                  v === i + 1 ? 'bg-primary/10 border-primary/40' : 'bg-dark-bg border-dark-border hover:border-primary/60'
                }`}
              >
                {v}
              </span>
            </button>
          ),
        )}
      </div>
      <p className="text-center text-xs text-gray-500 mt-4">Click a tile in the same row or column as the gap, or use the arrow keys.</p>
    </div>
  );
};

export default SlidePuzzle;
