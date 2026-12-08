import { useEffect, useState } from 'react';
import { Eraser, Lightbulb, Pencil, RotateCcw } from 'lucide-react';
import { Pill, StatBar } from './shared/ui';
import { generate, peers } from './sudokuEngine';

const LEVELS = ['easy', 'medium', 'hard'];
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function newGame(level) {
  const { puzzle, solution } = generate(level);
  return {
    level, solution, given: puzzle.map((v) => v !== 0), cells: [...puzzle],
    notes: Array.from({ length: 81 }, () => []), mistakes: 0, hints: 0, start: Date.now(), done: false,
  };
}

const BEST_KEY = 'minigames.sudoku.bestTimes';

const loadBests = () => {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
};

const Sudoku = () => {
  const [level, setLevel] = useState('easy');
  const [game, setGame] = useState(() => newGame('easy'));
  const [sel, setSel] = useState(null);
  const [notesMode, setNotesMode] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [bests, setBests] = useState(loadBests);

  // Apply a new board; record a best time when solved without hints
  const commit = (g) => {
    setGame(g);
    if (!g.done || g.hints) return;
    const secs = Math.floor((g.end - g.start) / 1000);
    setBests((b) => {
      if (b[g.level] !== undefined && b[g.level] <= secs) return b;
      const next = { ...b, [g.level]: secs };
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  };

  useEffect(() => {
    if (game.done) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [game.done]);

  const elapsed = Math.max(0, Math.floor(((game.done ? game.end : now) - game.start) / 1000));

  const start = (lvl = level) => {
    setLevel(lvl);
    setGame(newGame(lvl));
    setSel(null);
  };

  const enter = (value) => {
    const g = game;
    if (sel === null || g.done || g.given[sel]) return;
    const cells = [...g.cells];
    const notes = g.notes.map((n) => [...n]);
    if (notesMode && value) {
      if (cells[sel]) return;
      notes[sel] = notes[sel].includes(value) ? notes[sel].filter((n) => n !== value) : [...notes[sel], value].sort();
      return commit({ ...g, notes });
    }
    if (cells[sel] === value) return;
    let mistakes = g.mistakes;
    cells[sel] = value;
    notes[sel] = [];
    if (value) {
      if (value !== g.solution[sel]) mistakes++;
      else peers(sel).forEach((p) => { notes[p] = notes[p].filter((n) => n !== value); });
    }
    const done = cells.every((v, i) => v === g.solution[i]);
    commit({ ...g, cells, notes, mistakes, done, end: done ? Date.now() : undefined });
  };

  const hint = () => {
    const g = game;
    if (g.done) return;
    const target = sel !== null && !g.given[sel] && g.cells[sel] !== g.solution[sel]
      ? sel
      : g.cells.findIndex((v, i) => v !== g.solution[i]);
    if (target < 0) return;
    setSel(target);
    const cells = [...g.cells];
    cells[target] = g.solution[target];
    const notes = g.notes.map((n, i) => (i === target ? [] : n));
    const done = cells.every((v, i) => v === g.solution[i]);
    commit({ ...g, cells, notes, hints: g.hints + 1, done, end: done ? Date.now() : undefined });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea')) return;
      if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
      else if (['Backspace', 'Delete', '0'].includes(e.key)) enter(0);
      else if (e.key === 'n' || e.key === 'N') setNotesMode((v) => !v);
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        setSel((cur) => {
          const i = cur ?? 40;
          const r = Math.floor(i / 9);
          const c = i % 9;
          if (e.key === 'ArrowUp') return ((r + 8) % 9) * 9 + c;
          if (e.key === 'ArrowDown') return ((r + 1) % 9) * 9 + c;
          if (e.key === 'ArrowLeft') return r * 9 + ((c + 8) % 9);
          return r * 9 + ((c + 1) % 9);
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const selVal = sel !== null ? game.cells[sel] : 0;
  const selPeers = sel !== null ? new Set(peers(sel)) : new Set();
  const conflict = (i) => game.cells[i] && peers(i).some((p) => game.cells[p] === game.cells[i]);
  const counts = Array(10).fill(0);
  game.cells.forEach((v, i) => { if (v && v === game.solution[i]) counts[v]++; });

  return (
    <div>
      <StatBar stats={[['Time', fmt(elapsed)], ['Mistakes', game.mistakes], ['Hints', game.hints]]}>
        {LEVELS.map((l) => (
          <Pill key={l} active={level === l} onClick={() => start(l)}>
            {l[0].toUpperCase() + l.slice(1)}
          </Pill>
        ))}
        <button type="button" onClick={() => start()} className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm">
          <RotateCcw size={16} /> New
        </button>
      </StatBar>

      {game.done && (
        <div className="mb-5 p-4 rounded-lg bg-primary/10 border border-primary/30 text-center">
          Solved in <strong>{fmt(elapsed)}</strong>{game.hints ? ` with ${game.hints} hint${game.hints > 1 ? 's' : ''}` : ' — no hints!'} 🎉
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-center lg:items-start justify-center">
        <div className="grid grid-cols-9 w-full select-none" style={{ maxWidth: 468, border: '2px solid rgba(128,128,128,0.9)' }}>
          {game.cells.map((v, i) => {
            const r = Math.floor(i / 9);
            const c = i % 9;
            let bg = 'transparent';
            if (selPeers.has(i)) bg = 'rgba(19,91,236,0.08)';
            if (selVal && v === selVal) bg = 'rgba(19,91,236,0.22)';
            if (sel === i) bg = 'rgba(19,91,236,0.4)';
            const bad = !game.given[i] && v && (v !== game.solution[i] || conflict(i));
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSel(i)}
                aria-label={`Row ${r + 1} column ${c + 1}: ${v || 'empty'}`}
                className="aspect-square flex items-center justify-center relative bg-dark-bg"
                style={{
                  backgroundImage: `linear-gradient(${bg}, ${bg})`,
                  borderRight: c === 8 ? 'none' : `${c % 3 === 2 ? 2 : 1}px solid rgba(128,128,128,${c % 3 === 2 ? 0.9 : 0.35})`,
                  borderBottom: r === 8 ? 'none' : `${r % 3 === 2 ? 2 : 1}px solid rgba(128,128,128,${r % 3 === 2 ? 0.9 : 0.35})`,
                }}
              >
                {v ? (
                  <span
                    className={`text-lg md:text-2xl ${game.given[i] ? 'font-bold text-white' : 'font-semibold'}`}
                    style={game.given[i] ? undefined : { color: bad ? '#ef4444' : '#4c8bf5' }}
                  >
                    {v}
                  </span>
                ) : (
                  <span className="grid grid-cols-3 w-full h-full p-0.5 text-[9px] md:text-[11px] leading-none text-gray-400">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n} className="flex items-center justify-center">
                        {game.notes[i].includes(n) ? n : ''}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="w-full max-w-[468px] lg:max-w-[220px]">
          <div className="grid grid-cols-9 lg:grid-cols-3 gap-2 mb-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => enter(n)}
                disabled={counts[n] >= 9}
                className="aspect-square rounded-lg bg-dark-bg border border-dark-border hover:border-primary text-xl font-semibold disabled:opacity-25 relative"
              >
                {n}
                <span className="absolute bottom-0.5 right-1 text-[9px] text-gray-500 hidden lg:block">{9 - counts[n]}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => enter(0)} className="btn-secondary !px-2 !py-2 text-xs inline-flex flex-col items-center gap-1">
              <Eraser size={16} /> Erase
            </button>
            <button
              type="button"
              onClick={() => setNotesMode((v) => !v)}
              aria-pressed={notesMode}
              className={`btn-secondary !px-2 !py-2 text-xs inline-flex flex-col items-center gap-1 ${notesMode ? '!border-primary' : ''}`}
              style={notesMode ? { background: 'rgba(19,91,236,0.15)' } : undefined}
            >
              <Pencil size={16} /> Notes {notesMode ? 'on' : 'off'}
            </button>
            <button type="button" onClick={hint} className="btn-secondary !px-2 !py-2 text-xs inline-flex flex-col items-center gap-1">
              <Lightbulb size={16} /> Hint
            </button>
          </div>
          <p className="mt-4 text-gray-400 text-sm">
            Best time ({level}): <strong className="text-white">{bests[level] === undefined ? '–' : fmt(bests[level])}</strong>
            <span className="block text-xs text-gray-500 mt-1">Counts only games solved without hints.</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Sudoku;
