import { useEffect, useRef, useState } from 'react';
import { Lightbulb, Shuffle, SkipForward } from 'lucide-react';
import { StatBar } from './shared/ui';
import { useBest } from './shared/hooks';
import { shuffle } from './shared/utils';

const ROUND = 10;
const WORDS = [
  ['PROTOTYPE', 'An early, testable model of a product', 'Design'],
  ['WIREFRAME', 'A low-fidelity layout of a screen', 'Design'],
  ['TYPOGRAPHY', 'The art of arranging type', 'Design'],
  ['PALETTE', 'A chosen set of colours', 'Design'],
  ['PERSONA', 'A fictional, representative user', 'Design'],
  ['USABILITY', 'How easy something is to use', 'Design'],
  ['KERNING', 'Spacing between individual letters', 'Design'],
  ['CONTRAST', 'Difference that makes things stand out', 'Design'],
  ['JOURNEY', 'A user ___ map shows each step of an experience', 'Design'],
  ['FEEDBACK', 'Response that tells users what happened', 'Design'],
  ['GRADIENT', 'A smooth blend between colours', 'Design'],
  ['COMPONENT', 'A reusable building block of a UI', 'Design'],
  ['BROWSER', 'App used to visit websites', 'Tech'],
  ['PIXEL', 'The smallest dot on a screen', 'Tech'],
  ['VECTOR', 'Graphics made of paths, not pixels', 'Tech'],
  ['DATABASE', 'Organised store of information', 'Tech'],
  ['KEYBOARD', 'You are probably near one right now', 'Tech'],
  ['ALGORITHM', 'Step-by-step recipe for solving a problem', 'Tech'],
  ['NETWORK', 'Connected computers', 'Tech'],
  ['CURSOR', 'It follows your mouse', 'Tech'],
  ['WIDGET', 'A small interactive element', 'Tech'],
  ['SERVER', 'Computer that answers requests', 'Tech'],
  ['MOUNTAIN', 'Very tall natural landform', 'Nature'],
  ['VOLCANO', 'Mountain that can erupt', 'Nature'],
  ['GALAXY', 'A huge system of stars', 'Space'],
  ['PLANET', 'Earth is one', 'Space'],
  ['RAINBOW', 'Arc of colours after rain', 'Nature'],
  ['THUNDER', 'The sound after lightning', 'Nature'],
  ['GLACIER', 'A slow river of ice', 'Nature'],
  ['ISLAND', 'Land surrounded by water', 'Nature'],
  ['PYRAMID', 'Ancient structure with a square base', 'History'],
  ['COMPASS', 'It always points north', 'Adventure'],
  ['LANTERN', 'A portable light', 'Adventure'],
  ['TREASURE', 'X marks the spot', 'Adventure'],
  ['JUNGLE', 'Dense tropical forest', 'Nature'],
  ['HARBOUR', 'Where ships shelter', 'Places'],
  ['CASTLE', 'Fortified home of royalty', 'History'],
  ['ROCKET', 'It launches into space', 'Space'],
  ['PUZZLE', 'You are solving one now', 'Fun'],
  ['ORCHESTRA', 'A large group of musicians', 'Music'],
  ['CHOCOLATE', 'Sweet treat made from cocoa', 'Food'],
  ['BUTTERFLY', 'Insect that starts as a caterpillar', 'Nature'],
].map(([word, hint, cat]) => ({ word, hint, cat }));

function scrambleWord(word) {
  let letters;
  do {
    letters = shuffle(word.split(''));
  } while (letters.join('') === word);
  return letters.map((ch, id) => ({ ch, id }));
}

const newRound = () => shuffle(WORDS).slice(0, ROUND);

const WordScramble = () => {
  const [words, setWords] = useState(newRound);
  const [idx, setIdx] = useState(0);
  const [tiles, setTiles] = useState(() => scrambleWord(words[0].word));
  const [answer, setAnswer] = useState([]);
  const [hints, setHints] = useState(0);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState('playing');
  const [best, submitBest] = useBest('minigames.words.best');
  const timers = useRef([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const current = words[idx];
  const done = idx >= ROUND;
  const letterOf = (id) => tiles.find((t) => t.id === id).ch;

  const goTo = (n, total = score) => {
    setIdx(n);
    setHints(0);
    setAnswer([]);
    setStatus('playing');
    if (n < ROUND) setTiles(scrambleWord(words[n].word));
    else submitBest(total);
  };

  const check = (next) => {
    if (next.length !== current.word.length) return;
    const guess = next.map(letterOf).join('');
    if (guess === current.word) {
      const total = score + Math.max(2, 10 - hints * 3);
      setScore(total);
      setStatus('correct');
      later(() => goTo(idx + 1, total), 800);
    } else {
      setStatus('wrong');
      later(() => {
        setAnswer((a) => a.slice(0, hints));
        setStatus('playing');
      }, 600);
    }
  };

  const add = (id) => {
    if (status !== 'playing' || answer.includes(id)) return;
    const next = [...answer, id];
    setAnswer(next);
    check(next);
  };

  const removeAt = (pos) => {
    if (status !== 'playing' || pos < hints) return;
    setAnswer(answer.filter((_, i) => i !== pos));
  };

  const hint = () => {
    if (status !== 'playing' || hints >= current.word.length - 1) return;
    const n = hints + 1;
    const used = new Set();
    const next = [];
    for (let k = 0; k < n; k++) {
      const t = tiles.find((tile) => tile.ch === current.word[k] && !used.has(tile.id));
      used.add(t.id);
      next.push(t.id);
    }
    setHints(n);
    setAnswer(next);
  };

  const restart = () => {
    const w = newRound();
    setWords(w);
    setIdx(0);
    setScore(0);
    setHints(0);
    setAnswer([]);
    setStatus('playing');
    setTiles(scrambleWord(w[0].word));
  };

  useEffect(() => {
    const onKey = (e) => {
      if (done || status !== 'playing') return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (answer.length > hints) setAnswer(answer.slice(0, -1));
        return;
      }
      const ch = e.key.toUpperCase();
      if (!/^[A-Z]$/.test(ch)) return;
      const t = tiles.find((tile) => tile.ch === ch && !answer.includes(tile.id));
      if (t) add(t.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (done) {
    return (
      <div className="text-center py-8">
        <p className="text-3xl font-bold mb-2">Round complete! {best !== null && score >= best ? '🏆' : ''}</p>
        <p className="text-gray-400 mb-6">You scored {score} out of {ROUND * 10}. Best: {best ?? score}</p>
        <button type="button" onClick={restart} className="btn-primary">Play another round</button>
      </div>
    );
  }

  const ringColor = status === 'correct' ? '#22c55e' : status === 'wrong' ? '#ef4444' : undefined;
  return (
    <div className="max-w-xl mx-auto">
      <StatBar stats={[['Word', `${idx + 1}/${ROUND}`], ['Score', score], ['Best', best ?? '–']]} />
      <p className="text-center text-xs uppercase tracking-wide text-primary font-semibold mb-1">{current.cat}</p>
      <p className="text-center text-gray-400 mb-6">{current.hint}</p>

      <div className={`flex flex-wrap justify-center gap-1.5 md:gap-2 mb-8 ${status === 'wrong' ? 'animate-pulse' : ''}`}>
        {current.word.split('').map((_, i) => {
          const id = answer[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => id !== undefined && removeAt(i)}
              className="w-9 h-11 md:w-11 md:h-12 rounded-lg border-2 flex items-center justify-center text-xl font-bold bg-dark-bg"
              style={{
                borderColor: ringColor ?? (id !== undefined ? '#135bec' : 'rgba(128,128,128,0.4)'),
                color: i < hints ? '#f59e0b' : undefined,
              }}
              aria-label={id !== undefined ? `Remove ${letterOf(id)}` : 'Empty slot'}
            >
              {id !== undefined ? letterOf(id) : ''}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 md:gap-2 mb-8">
        {tiles.map((t) => {
          const used = answer.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => add(t.id)}
              disabled={used}
              className="w-10 h-12 md:w-12 md:h-14 rounded-lg bg-dark-card border border-dark-border hover:border-primary text-xl font-bold transition-opacity disabled:opacity-20"
            >
              {t.ch}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={hint} className="btn-secondary inline-flex items-center gap-2 !py-2 !px-4 text-sm">
          <Lightbulb size={16} /> Hint (−3)
        </button>
        <button
          type="button"
          onClick={() => {
            setTiles(shuffle(tiles));
          }}
          className="btn-secondary inline-flex items-center gap-2 !py-2 !px-4 text-sm"
        >
          <Shuffle size={16} /> Shuffle
        </button>
        <button type="button" onClick={() => goTo(idx + 1)} className="btn-secondary inline-flex items-center gap-2 !py-2 !px-4 text-sm">
          <SkipForward size={16} /> Skip
        </button>
      </div>
      <p className="text-center text-xs text-gray-500 mt-4">Type letters or click tiles. Backspace or click a slot to remove.</p>
    </div>
  );
};

export default WordScramble;
