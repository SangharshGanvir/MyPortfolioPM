// Compact chess rules engine + alpha-beta search.
// Board: 64-square array, index = row * 8 + col, row 0 = rank 8.
// White pieces uppercase (PNBRQK), black lowercase.

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

export const VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export const colorOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
const rc = (i) => [i >> 3, i & 7];
const idx = (r, c) => r * 8 + c;
const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const other = (c) => (c === 'w' ? 'b' : 'w');

export function initialState() {
  const board = [];
  for (const ch of START) {
    if (ch === '/') continue;
    if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) board.push(null);
    else board.push(ch);
  }
  return { board, turn: 'w', castle: { K: true, Q: true, k: true, q: true }, ep: null };
}

export function isAttacked(board, sq, by) {
  const [r, c] = rc(sq);
  const pr = r + (by === 'w' ? 1 : -1);
  const pawn = by === 'w' ? 'P' : 'p';
  for (const dc of [-1, 1]) if (onBoard(pr, c + dc) && board[idx(pr, c + dc)] === pawn) return true;
  const knight = by === 'w' ? 'N' : 'n';
  for (const [dr, dc] of KNIGHT) {
    if (onBoard(r + dr, c + dc) && board[idx(r + dr, c + dc)] === knight) return true;
  }
  const king = by === 'w' ? 'K' : 'k';
  for (const [dr, dc] of KING) {
    if (onBoard(r + dr, c + dc) && board[idx(r + dr, c + dc)] === king) return true;
  }
  const [rook, bishop, queen] = by === 'w' ? ['R', 'B', 'Q'] : ['r', 'b', 'q'];
  const slide = (dirs, piece) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (onBoard(rr, cc)) {
        const p = board[idx(rr, cc)];
        if (p) {
          if (p === piece || p === queen) return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
    return false;
  };
  return slide(ROOK_D, rook) || slide(BISHOP_D, bishop);
}

function pseudoMoves(s) {
  const { board, turn, castle, ep } = s;
  const enemy = other(turn);
  const moves = [];
  const add = (from, to, extra) => moves.push({ from, to, piece: board[from], captured: board[to], ...extra });

  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || colorOf(p) !== turn) continue;
    const [r, c] = rc(i);
    const t = p.toUpperCase();

    if (t === 'P') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const lastRow = turn === 'w' ? 0 : 7;
      const r1 = r + dir;
      if (onBoard(r1, c) && !board[idx(r1, c)]) {
        add(i, idx(r1, c), r1 === lastRow ? { promo: true } : {});
        if (r === startRow && !board[idx(r + 2 * dir, c)]) add(i, idx(r + 2 * dir, c), { double: true });
      }
      for (const dc of [-1, 1]) {
        if (!onBoard(r1, c + dc)) continue;
        const to = idx(r1, c + dc);
        if (board[to] && colorOf(board[to]) === enemy) add(i, to, r1 === lastRow ? { promo: true } : {});
        else if (to === ep) moves.push({ from: i, to, piece: p, captured: turn === 'w' ? 'p' : 'P', enPassant: true });
      }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, dc] of t === 'N' ? KNIGHT : KING) {
        if (!onBoard(r + dr, c + dc)) continue;
        const to = idx(r + dr, c + dc);
        if (!board[to] || colorOf(board[to]) === enemy) add(i, to);
      }
      if (t === 'K') {
        const row = turn === 'w' ? 7 : 0;
        if (i === idx(row, 4) && !isAttacked(board, i, enemy)) {
          const [ks, qs, rook] = turn === 'w' ? ['K', 'Q', 'R'] : ['k', 'q', 'r'];
          if (castle[ks] && board[idx(row, 7)] === rook && !board[idx(row, 5)] && !board[idx(row, 6)] &&
            !isAttacked(board, idx(row, 5), enemy)) {
            add(i, idx(row, 6), { castle: 'k' });
          }
          if (castle[qs] && board[idx(row, 0)] === rook && !board[idx(row, 1)] && !board[idx(row, 2)] &&
            !board[idx(row, 3)] && !isAttacked(board, idx(row, 3), enemy)) {
            add(i, idx(row, 2), { castle: 'q' });
          }
        }
      }
    } else {
      const dirs = t === 'R' ? ROOK_D : t === 'B' ? BISHOP_D : [...ROOK_D, ...BISHOP_D];
      for (const [dr, dc] of dirs) {
        let rr = r + dr;
        let cc = c + dc;
        while (onBoard(rr, cc)) {
          const to = idx(rr, cc);
          if (board[to]) {
            if (colorOf(board[to]) === enemy) add(i, to);
            break;
          }
          add(i, to);
          rr += dr;
          cc += dc;
        }
      }
    }
  }
  return moves;
}

export function applyMove(s, m) {
  const board = s.board.slice();
  const castle = { ...s.castle };
  const fr = m.from >> 3;
  board[m.to] = m.promo ? (s.turn === 'w' ? 'Q' : 'q') : m.piece;
  board[m.from] = null;
  if (m.enPassant) board[idx(fr, m.to & 7)] = null;
  if (m.castle === 'k') {
    board[idx(fr, 5)] = board[idx(fr, 7)];
    board[idx(fr, 7)] = null;
  } else if (m.castle === 'q') {
    board[idx(fr, 3)] = board[idx(fr, 0)];
    board[idx(fr, 0)] = null;
  }
  if (m.piece === 'K') castle.K = castle.Q = false;
  if (m.piece === 'k') castle.k = castle.q = false;
  for (const sq of [m.from, m.to]) {
    if (sq === 63) castle.K = false;
    if (sq === 56) castle.Q = false;
    if (sq === 7) castle.k = false;
    if (sq === 0) castle.q = false;
  }
  return { board, castle, ep: m.double ? (m.from + m.to) / 2 : null, turn: other(s.turn) };
}

const kingSquare = (board, color) => board.indexOf(color === 'w' ? 'K' : 'k');

export function inCheck(s) {
  return isAttacked(s.board, kingSquare(s.board, s.turn), other(s.turn));
}

export function legalMoves(s) {
  return pseudoMoves(s).filter((m) => {
    const n = applyMove(s, m);
    return !isAttacked(n.board, kingSquare(n.board, s.turn), n.turn);
  });
}

export function insufficientMaterial(board) {
  const rest = board.filter((p) => p && p.toUpperCase() !== 'K');
  return rest.length === 0 || (rest.length === 1 && 'NB'.includes(rest[0].toUpperCase()));
}

function evaluate(board) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const t = p.toUpperCase();
    const white = p === t;
    const [r, c] = rc(i);
    const center = 7 - (Math.abs(r - 3.5) + Math.abs(c - 3.5));
    let v = VALUE[t];
    if (t === 'P') v += (white ? 6 - r : r - 1) * 10 + (c >= 2 && c <= 5 ? 6 : 0);
    else if (t === 'N') v += center * 6;
    else if (t === 'B') v += center * 3;
    else if (t === 'Q') v += center;
    else if (t === 'K') v -= center * 4;
    score += white ? v : -v;
  }
  return score;
}

const orderScore = (m) =>
  (m.captured ? VALUE[m.captured.toUpperCase()] * 10 - VALUE[m.piece.toUpperCase()] : 0) + (m.promo ? 8000 : 0);

function negamax(s, depth, alpha, beta, ply) {
  if (depth === 0) return (s.turn === 'w' ? 1 : -1) * evaluate(s.board);
  const moves = legalMoves(s);
  if (!moves.length) return inCheck(s) ? -100000 + ply : 0;
  moves.sort((a, b) => orderScore(b) - orderScore(a));
  let best = -Infinity;
  for (const m of moves) {
    const score = -negamax(applyMove(s, m), depth - 1, -beta, -alpha, ply + 1);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

const LEVELS = { easy: { depth: 1, noise: 90 }, medium: { depth: 2, noise: 15 }, hard: { depth: 4, noise: 0 } };

export function chooseMove(s, level = 'medium') {
  const { depth, noise } = LEVELS[level];
  const moves = legalMoves(s).sort(() => Math.random() - 0.5);
  moves.sort((a, b) => orderScore(b) - orderScore(a));
  let best = null;
  let bestScore = -Infinity;
  for (const m of moves) {
    const cap = noise ? Infinity : -bestScore;
    const score = -negamax(applyMove(s, m), depth - 1, -Infinity, cap, 1) + Math.random() * noise;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

// Move-path counter used to verify the move generator
export function perft(s, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(s)) n += perft(applyMove(s, m), depth - 1);
  return n;
}
