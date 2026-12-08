import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';

const ROUNDS = 10;
const BEST_KEY = 'minigames.color.bestScore';

const randomRgb = () => [0, 0, 0].map(() => Math.floor(Math.random() * 256));
const toHex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const newRound = () => {
  const answer = randomRgb();
  const options = [answer];
  while (options.length < 4) {
    const c = randomRgb();
    // Keep decoys visibly distinct from the answer and from each other
    if (options.every((o) => distance(o, c) > 90)) options.push(c);
  }
  const shuffled = options.sort(() => Math.random() - 0.5).map(toHex);
  return { answer: toHex(answer), options: shuffled };
};

const ColorGuess = () => {
  const [round, setRound] = useState(newRound);
  const [roundNo, setRoundNo] = useState(1);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const [best, setBest] = useState(() => {
    const v = localStorage.getItem(BEST_KEY);
    return v === null ? null : Number(v);
  });

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finished = roundNo > ROUNDS;

  const pick = (hex) => {
    if (picked) return;
    setPicked(hex);
    const correct = hex === round.answer;
    const newScore = score + (correct ? 1 : 0);
    if (correct) setScore(newScore);

    timer.current = setTimeout(() => {
      if (roundNo === ROUNDS && (best === null || newScore > best)) {
        setBest(newScore);
        localStorage.setItem(BEST_KEY, String(newScore));
      }
      setRoundNo((r) => r + 1);
      setRound(newRound());
      setPicked(null);
    }, 900);
  };

  const reset = () => {
    clearTimeout(timer.current);
    setRound(newRound());
    setRoundNo(1);
    setScore(0);
    setPicked(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-6 text-sm">
          <span className="text-gray-400">Round: <strong className="text-white">{Math.min(roundNo, ROUNDS)}/{ROUNDS}</strong></span>
          <span className="text-gray-400">Score: <strong className="text-white">{score}</strong></span>
          <span className="text-gray-400">Best: <strong className="text-white">{best ?? '–'}</strong></span>
        </div>
        <button onClick={reset} className="btn-secondary inline-flex items-center gap-2 !py-2 !px-4 text-sm">
          <RotateCcw size={16} /> Restart
        </button>
      </div>

      {finished ? (
        <div className="text-center py-10">
          <Trophy size={40} className="text-primary mx-auto mb-4" />
          <p className="text-2xl font-bold mb-2">You scored {score}/{ROUNDS}</p>
          <p className="text-gray-400 mb-6">
            {score >= 8 ? 'Color picker in human form.' : score >= 5 ? 'Solid eye for color!' : 'Hex codes are tricky. Try again?'}
          </p>
          <button onClick={reset} className="btn-primary">Play Again</button>
        </div>
      ) : (
        <div className="max-w-md mx-auto text-center">
          <p className="text-gray-400 mb-2">Which swatch is</p>
          <p className="text-3xl md:text-4xl font-bold font-mono mb-8 tracking-wider">{round.answer}</p>
          <div className="grid grid-cols-2 gap-4">
            {round.options.map((hex) => {
              const isAnswer = hex === round.answer;
              const ring = picked
                ? isAnswer
                  ? 'ring-4 ring-green-500'
                  : hex === picked
                    ? 'ring-4 ring-red-500'
                    : 'opacity-40'
                : 'hover:scale-[1.03]';
              return (
                <button
                  key={hex}
                  onClick={() => pick(hex)}
                  aria-label={picked ? hex : 'Color option'}
                  className={`aspect-[4/3] rounded-xl border border-dark-border transition-all duration-200 relative ${ring}`}
                  style={{ backgroundColor: hex }}
                >
                  {picked && (
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-mono bg-black/60 text-white px-2 py-0.5 rounded">
                      {hex}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ColorGuess;
