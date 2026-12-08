import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { Pill } from './shared/ui';
import {
  applyMove, chooseMove, colorOf, inCheck, initialState, insufficientMaterial, legalMoves, VALUE,
} from './chessEngine';

const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
const FILES = 'abcdefgh';
const START_COUNT = { P: 8, N: 2, B: 2, R: 2, Q: 1 };

const squareName = (i) => `${FILES[i & 7]}${8 - (i >> 3)}`;

function captured(board, color) {
  // Pieces of `color` that are no longer on the board
  const out = [];
  for (const t of ['Q', 'R', 'B', 'N', 'P']) {
    const p = color === 'w' ? t : t.toLowerCase();
    const missing = START_COUNT[t] - board.filter((x) => x === p).length;
    for (let i = 0; i < missing; i++) out.push(t);
  }
  return out;
}

const CapturedRow = ({ board, color }) => (
  <div className="flex items-center gap-0.5 min-h-[28px] text-xl" aria-label={`Captured ${color === 'w' ? 'white' : 'black'} pieces`}>
    {captured(board, color).map((t, i) => (
      <span
        key={i}
        style={{
          color: color === 'w' ? '#fff' : '#111',
          textShadow: color === 'w' ? '0 0 2px #000, 0 0 1px #000' : '0 0 2px rgba(255,255,255,0.6)',
        }}
      >
        {GLYPH[t]}&#xFE0E;
      </span>
    ))}
  </div>
);

const Chess = () => {
  const [history, setHistory] = useState(() => [{ state: initialState(), move: null }]);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('cpu');
  const [level, setLevel] = useState('medium');

  const { state: s, move: lastMove } = history[history.length - 1];
  const moves = useMemo(() => legalMoves(s), [s]);
  const check = useMemo(() => inCheck(s), [s]);
  const drawn = useMemo(() => insufficientMaterial(s.board), [s]);
  const over = moves.length === 0 || drawn;
  const cpuTurn = mode === 'cpu' && s.turn === 'b' && !over;

  useEffect(() => {
    if (!cpuTurn) return;
    const t = setTimeout(() => {
      const m = chooseMove(s, level);
      if (m) setHistory((h) => [...h, { state: applyMove(s, m), move: m }]);
    }, 300);
    return () => clearTimeout(t);
  }, [cpuTurn, s, level]);

  const play = (m) => {
    setHistory((h) => [...h, { state: applyMove(s, m), move: m }]);
    setSelected(null);
  };

  const clickSquare = (i) => {
    if (over || cpuTurn) return;
    if (selected !== null) {
      const m = moves.find((mv) => mv.from === selected && mv.to === i);
      if (m) return play(m);
    }
    setSelected(s.board[i] && colorOf(s.board[i]) === s.turn && i !== selected ? i : null);
  };

  const reset = () => {
    setHistory([{ state: initialState(), move: null }]);
    setSelected(null);
  };

  const undo = () => {
    setSelected(null);
    setHistory((h) => {
      if (h.length <= 1) return h;
      let n = h.slice(0, -1);
      if (mode === 'cpu' && n.length > 1 && n[n.length - 1].state.turn === 'b') n = n.slice(0, -1);
      return n;
    });
  };

  const targets = new Set(selected !== null ? moves.filter((m) => m.from === selected).map((m) => m.to) : []);
  const kingSq = s.board.indexOf(s.turn === 'w' ? 'K' : 'k');
  const turnName = s.turn === 'w' ? 'White' : 'Black';

  let status;
  if (moves.length === 0 && check) status = `Checkmate — ${s.turn === 'w' ? 'Black' : 'White'} wins!`;
  else if (moves.length === 0) status = 'Stalemate — draw';
  else if (drawn) status = 'Draw — insufficient material';
  else if (cpuTurn) status = 'Computer is thinking…';
  else status = `${mode === 'cpu' ? 'Your move (White)' : `${turnName} to move`}${check ? ' — Check!' : ''}`;

  const material = (color) => captured(s.board, color).reduce((sum, t) => sum + VALUE[t], 0);
  const lead = (material('b') - material('w')) / 100;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Pill active={mode === 'cpu'} onClick={() => { setMode('cpu'); reset(); }}>vs Computer</Pill>
          <Pill active={mode === 'pvp'} onClick={() => { setMode('pvp'); reset(); }}>2 Players</Pill>
          {mode === 'cpu' && (
            <>
              <span className="mx-1 h-5 w-px bg-dark-border" aria-hidden="true" />
              {['easy', 'medium', 'hard'].map((l) => (
                <Pill key={l} active={level === l} onClick={() => setLevel(l)}>
                  {l[0].toUpperCase() + l.slice(1)}
                </Pill>
              ))}
            </>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={undo} disabled={history.length <= 1} className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm disabled:opacity-40">
            <Undo2 size={16} /> Undo
          </button>
          <button type="button" onClick={reset} className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm">
            <RotateCcw size={16} /> New game
          </button>
        </div>
      </div>

      <p className={`text-center text-lg font-semibold mb-3 ${over ? 'text-primary' : ''}`} aria-live="polite">
        {status}
      </p>

      <div className="mx-auto" style={{ maxWidth: 520 }}>
        <CapturedRow board={s.board} color="w" />
        <div className="grid grid-cols-8 rounded-lg overflow-hidden border border-dark-border select-none">
          {s.board.map((p, i) => {
            const r = i >> 3;
            const c = i & 7;
            const dark = (r + c) % 2 === 1;
            const isLast = lastMove && (lastMove.from === i || lastMove.to === i);
            let bg = dark ? '#7d93bd' : '#e6ebf4';
            if (isLast) bg = dark ? '#5d84d6' : '#c4d6fb';
            if (selected === i) bg = '#f2cf5b';
            const target = targets.has(i);
            const white = p && colorOf(p) === 'w';
            return (
              <button
                key={i}
                type="button"
                onClick={() => clickSquare(i)}
                aria-label={`${squareName(i)}${p ? ` ${white ? 'white' : 'black'} ${NAMES[p.toUpperCase()]}` : ''}`}
                className="relative flex items-center justify-center aspect-square"
                style={{
                  background: check && i === kingSq ? 'radial-gradient(circle, #ef4444 0%, #ef4444aa 45%, transparent 75%), ' + bg : bg,
                }}
              >
                {p && (
                  <span
                    className="leading-none"
                    style={{
                      fontSize: 'clamp(22px, 7vw, 50px)',
                      color: white ? '#ffffff' : '#141414',
                      textShadow: white ? '0 0 2px #000, 0 1px 2px #000' : '0 0 1px rgba(255,255,255,0.5)',
                    }}
                  >
                    {GLYPH[p.toUpperCase()]}&#xFE0E;
                  </span>
                )}
                {target && (
                  <span
                    className="absolute rounded-full pointer-events-none"
                    style={
                      p
                        ? { inset: '6%', border: '4px solid rgba(19,91,236,0.65)' }
                        : { width: '28%', height: '28%', background: 'rgba(19,91,236,0.55)' }
                    }
                  />
                )}
                {c === 0 && (
                  <span className="absolute left-1 top-0.5 text-[10px] font-semibold" style={{ color: dark ? '#e6ebf4' : '#7d93bd' }}>
                    {8 - r}
                  </span>
                )}
                {r === 7 && (
                  <span className="absolute right-1 bottom-0.5 text-[10px] font-semibold" style={{ color: dark ? '#e6ebf4' : '#7d93bd' }}>
                    {FILES[c]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <CapturedRow board={s.board} color="b" />
        <p className="text-center text-xs text-gray-500 mt-2">
          Material: {lead === 0 ? 'even' : `${lead > 0 ? 'White' : 'Black'} +${Math.abs(lead)}`} · Pawns promote to a queen
        </p>
      </div>
    </div>
  );
};

export default Chess;
