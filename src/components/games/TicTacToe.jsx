import { useEffect, useState } from 'react';
import { RotateCcw, X, Circle } from 'lucide-react';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const winnerOf = (b) => {
  for (const [a, c, d] of LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line: [a, c, d] };
  }
  return null;
};

const minimax = (b, isO) => {
  const w = winnerOf(b);
  if (w) return { score: w.player === 'O' ? 1 : -1 };
  const empty = b.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  if (!empty.length) return { score: 0 };

  let best = { score: isO ? -Infinity : Infinity, index: empty[0] };
  for (const i of empty) {
    b[i] = isO ? 'O' : 'X';
    const { score } = minimax(b, !isO);
    b[i] = null;
    if (isO ? score > best.score : score < best.score) best = { score, index: i };
  }
  return best;
};

const computerMove = (board, difficulty) => {
  const empty = board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  if (difficulty === 'easy' && Math.random() < 0.5) {
    return empty[Math.floor(Math.random() * empty.length)];
  }
  return minimax([...board], true).index;
};

const TicTacToe = () => {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [difficulty, setDifficulty] = useState('easy');
  const [tally, setTally] = useState({ you: 0, cpu: 0, draw: 0 });

  const win = winnerOf(board);
  const full = board.every(Boolean);
  const over = Boolean(win) || full;
  const xCount = board.filter((v) => v === 'X').length;
  const oCount = board.filter((v) => v === 'O').length;
  const cpuTurn = !over && xCount > oCount;

  // Apply a move and, if it ends the game, add it to the running tally
  const commit = (next) => {
    setBoard(next);
    const w = winnerOf(next);
    if (w || next.every(Boolean)) {
      const key = w ? (w.player === 'X' ? 'you' : 'cpu') : 'draw';
      setTally((t) => ({ ...t, [key]: t[key] + 1 }));
    }
  };

  useEffect(() => {
    if (!cpuTurn) return;
    const t = setTimeout(() => {
      const next = [...board];
      next[computerMove(board, difficulty)] = 'O';
      commit(next);
    }, 400);
    return () => clearTimeout(t);
  }, [cpuTurn, difficulty, board]);

  const play = (i) => {
    if (board[i] || over || cpuTurn) return;
    const next = [...board];
    next[i] = 'X';
    commit(next);
  };

  const reset = () => setBoard(Array(9).fill(null));

  const status = win
    ? win.player === 'X' ? 'You win! 🎉' : 'Computer wins.'
    : full ? "It's a draw." : cpuTurn ? 'Computer is thinking…' : 'Your turn (X)';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-6 text-sm">
          <span className="text-gray-400">You: <strong className="text-white">{tally.you}</strong></span>
          <span className="text-gray-400">Computer: <strong className="text-white">{tally.cpu}</strong></span>
          <span className="text-gray-400">Draws: <strong className="text-white">{tally.draw}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          {['easy', 'hard'].map((d) => (
            <button
              key={d}
              onClick={() => { setDifficulty(d); reset(); }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                difficulty === d ? 'bg-primary text-white' : 'bg-dark-bg border border-dark-border text-gray-300 hover:border-primary'
              }`}
            >
              {d}
            </button>
          ))}
          <button onClick={reset} className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm">
            <RotateCcw size={16} /> New
          </button>
        </div>
      </div>

      <p className="text-center text-lg font-medium mb-4" aria-live="polite">{status}</p>

      <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
        {board.map((cell, i) => {
          const inLine = win?.line.includes(i);
          return (
            <button
              key={i}
              onClick={() => play(i)}
              aria-label={cell ? `Cell ${i + 1}: ${cell}` : `Cell ${i + 1}: empty`}
              className={`aspect-square rounded-lg border flex items-center justify-center transition-all ${
                inLine ? 'bg-primary/10 border-primary' : 'bg-dark-bg border-dark-border hover:border-primary/50'
              }`}
            >
              {cell === 'X' && <X size={40} className="text-primary" strokeWidth={2.5} />}
              {cell === 'O' && <Circle size={34} className="text-gray-400" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TicTacToe;
