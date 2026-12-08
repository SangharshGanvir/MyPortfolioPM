import { useEffect, useRef, useState } from 'react';
import {
  PenTool, Layers, Palette, MousePointer2, Type, Frame, Crop, Component, RotateCcw, Trophy,
} from 'lucide-react';

const ICONS = [PenTool, Layers, Palette, MousePointer2, Type, Frame, Crop, Component];
const BEST_KEY = 'minigames.memory.bestMoves';

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const newDeck = () =>
  shuffle([...ICONS.keys(), ...ICONS.keys()]).map((iconIndex, id) => ({ id, iconIndex }));

const MemoryMatch = () => {
  const [deck, setDeck] = useState(newDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY)) || null);

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const won = matched.size === ICONS.length;

  const flip = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.has(deck[index].iconIndex)) return;
    if (flipped.length === 0) {
      setFlipped([index]);
      return;
    }

    const first = flipped[0];
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (deck[first].iconIndex === deck[index].iconIndex) {
      const nextMatched = new Set(matched).add(deck[index].iconIndex);
      setMatched(nextMatched);
      setFlipped([]);
      if (nextMatched.size === ICONS.length && (best === null || nextMoves < best)) {
        setBest(nextMoves);
        localStorage.setItem(BEST_KEY, String(nextMoves));
      }
    } else {
      setFlipped([first, index]);
      timer.current = setTimeout(() => setFlipped([]), 800);
    }
  };

  const reset = () => {
    clearTimeout(timer.current);
    setDeck(newDeck());
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-6 text-sm">
          <span className="text-gray-400">Moves: <strong className="text-white">{moves}</strong></span>
          <span className="text-gray-400">Pairs: <strong className="text-white">{matched.size}/{ICONS.length}</strong></span>
          <span className="text-gray-400">Best: <strong className="text-white">{best ?? '–'}</strong></span>
        </div>
        <button onClick={reset} className="btn-secondary inline-flex items-center gap-2 !py-2 !px-4 text-sm">
          <RotateCcw size={16} /> Restart
        </button>
      </div>

      {won && (
        <div className="mb-6 p-4 rounded-lg bg-primary/10 border border-primary/30 flex items-center gap-3">
          <Trophy size={20} className="text-primary" />
          <span>All pairs matched in <strong>{moves}</strong> moves!</span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 md:gap-4 max-w-md mx-auto">
        {deck.map((card, index) => {
          const Icon = ICONS[card.iconIndex];
          const isMatched = matched.has(card.iconIndex);
          const isUp = isMatched || flipped.includes(index);
          return (
            <button
              key={card.id}
              onClick={() => flip(index)}
              aria-label={isUp ? 'Revealed card' : 'Hidden card'}
              className={`aspect-square rounded-lg border flex items-center justify-center transition-all duration-200 ${
                isMatched
                  ? 'bg-primary/10 border-primary/30 text-primary'
                  : isUp
                    ? 'bg-dark-bg border-primary text-white'
                    : 'bg-dark-bg border-dark-border hover:border-primary/50'
              }`}
            >
              {isUp && <Icon size={28} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MemoryMatch;
