import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Gamepad2, Keyboard } from 'lucide-react';
import FadeInSection from '../components/FadeInSection';

const CATEGORIES = ['All', 'Sports', 'Battle & Adventure', 'Brain & Strategy'];

const GAMES = [
  {
    id: 'basketball', emoji: '🏀', name: 'Court Clash', category: 'Sports',
    description: 'Draft your squad and play 1v1, 2v2 or 3v3 half-court streetball against the CPU.',
    tags: ['Team draft', 'Keyboard', 'Touch'],
    controls: ['Move: arrow keys / WASD', 'Shoot: Space', 'Pass: E', 'On defense, Space tries a steal or block', 'You control the yellow-ringed player'],
    component: lazy(() => import('../components/games/Basketball')),
  },
  {
    id: 'cricket', emoji: '🏏', name: 'Run Chase', category: 'Sports',
    description: 'Chase down the target in two overs. Time your swing and find the gaps in the field.',
    tags: ['Timing', 'Keyboard', 'Touch'],
    controls: ['Swing left: ← / A', 'Swing straight: Space / ↑', 'Swing right: → / D', 'Touch: tap the left, middle or right of the pitch', 'White dots on the field map are deep fielders'],
    component: lazy(() => import('../components/games/Cricket')),
  },
  {
    id: 'baseball', emoji: '⚾', name: 'Diamond Slugger', category: 'Sports',
    description: 'Read fastballs, curves and changeups. Aim, swing and drive in runs over three innings.',
    tags: ['Aim + timing', 'Mouse', 'Touch'],
    controls: ['Aim: move the mouse (or arrow keys)', 'Swing: click / Space', 'Touch: tap where the ball will cross', 'Lay off pitches outside the dashed zone'],
    component: lazy(() => import('../components/games/Baseball')),
  },
  {
    id: 'sword', emoji: '⚔️', name: 'Blade Duel', category: 'Battle & Adventure',
    description: 'One-on-one sword fight with blocks, parries and heavy strikes. Face the CPU or a friend.',
    tags: ['1–2 players', 'Keyboard', 'Touch'],
    controls: ['Move: A / D (or ← →)', 'Jump: W (or ↑)', 'Light attack: F (or J)', 'Heavy attack: G (or K)', 'Block: hold H (or L) — block right before a hit to parry'],
    component: lazy(() => import('../components/games/SwordDuel')),
  },
  {
    id: 'dungeon', emoji: '🗝️', name: 'Dungeon Delve', category: 'Battle & Adventure',
    description: 'Explore procedurally built dungeons, battle monsters, loot chests and dive deeper.',
    tags: ['Turn-based', 'Keyboard', 'Touch'],
    controls: ['Move / attack: arrow keys or WASD', 'Wait a turn: Space', 'Walk into monsters to fight', '! potion · $ gold · ] chest · > stairs'],
    component: lazy(() => import('../components/games/Dungeon')),
  },
  {
    id: 'maze', emoji: '🔦', name: 'Labyrinth Escape', category: 'Battle & Adventure',
    description: 'Find the key and escape a dark maze before your torch burns out.',
    tags: ['Exploration', 'Keyboard', 'Touch'],
    controls: ['Move: arrow keys or WASD (hold to keep walking)', 'Grab the key, then reach the green door', 'Orange flasks add torch time'],
    component: lazy(() => import('../components/games/Labyrinth')),
  },
  {
    id: 'runner', emoji: '🏃', name: 'Canyon Dash', category: 'Battle & Adventure',
    description: 'Endless canyon run. Jump boulders, slide under bats and collect coins.',
    tags: ['Endless', 'Keyboard', 'Touch'],
    controls: ['Jump / double jump: Space, ↑ or W', 'Slide: hold ↓ or S', 'Touch: tap to jump'],
    component: lazy(() => import('../components/games/Runner')),
  },
  {
    id: 'chess', emoji: '♟️', name: 'Chess', category: 'Brain & Strategy',
    description: 'Full chess rules against a three-level computer opponent, or pass-and-play with a friend.',
    tags: ['1–2 players', 'Strategy'],
    controls: ['Click a piece, then a highlighted square', 'Undo takes back your last move', 'Castling and en passant supported', 'Pawns promote to a queen'],
    component: lazy(() => import('../components/games/Chess')),
  },
  {
    id: 'sudoku', emoji: '🔢', name: 'Sudoku', category: 'Brain & Strategy',
    description: 'Fresh puzzles with a single solution, pencil notes and three difficulty levels.',
    tags: ['Logic', 'Keyboard'],
    controls: ['Select a cell, type 1–9', 'Backspace / 0 to erase', 'N toggles notes mode', 'Arrow keys move the selection'],
    component: lazy(() => import('../components/games/Sudoku')),
  },
  {
    id: 'slide', emoji: '🧩', name: 'Slide Puzzle', category: 'Brain & Strategy',
    description: 'Slide the tiles back into order on a 3×3 or 4×4 board in as few moves as possible.',
    tags: ['Logic'],
    controls: ['Click a tile in line with the gap', 'Arrow keys slide tiles into the gap'],
    component: lazy(() => import('../components/games/SlidePuzzle')),
  },
  {
    id: 'sequence', emoji: '💡', name: 'Sequence Recall', category: 'Brain & Strategy',
    description: 'Watch the pattern, then repeat it. Each round adds one more step.',
    tags: ['Memory', 'Sound'],
    controls: ['Watch the tiles light up', 'Click them back in the same order'],
    component: lazy(() => import('../components/games/SequenceRecall')),
  },
  {
    id: 'math', emoji: '➗', name: 'Quick Math', category: 'Brain & Strategy',
    description: 'Sixty seconds of mental arithmetic that gets harder as you go.',
    tags: ['Speed'],
    controls: ['Click an answer or press 1–4', 'Wrong answers cost 3 seconds', 'Five in a row earns a bonus point'],
    component: lazy(() => import('../components/games/QuickMath')),
  },
  {
    id: 'words', emoji: '🔤', name: 'Word Scramble', category: 'Brain & Strategy',
    description: 'Unscramble design, tech and adventure words using the clue.',
    tags: ['Vocabulary', 'Keyboard'],
    controls: ['Type letters or click tiles', 'Backspace removes the last letter', 'Hints reveal a letter (−3 points)'],
    component: lazy(() => import('../components/games/WordScramble')),
  },
  {
    id: 'lights', emoji: '🔆', name: 'Switchboard', category: 'Brain & Strategy',
    description: 'Turn every light off. Each press flips a tile and its neighbours.',
    tags: ['Logic'],
    controls: ['Click a tile to flip it and its four neighbours', 'Solve within par for a star'],
    component: lazy(() => import('../components/games/LightsPuzzle')),
  },
  {
    id: 'memory', emoji: '🃏', name: 'Memory Match', category: 'Brain & Strategy',
    description: 'Flip cards and pair up the design tools in as few moves as you can.',
    tags: ['Memory'],
    controls: ['Click two cards to flip them', 'Matching pairs stay face up'],
    component: lazy(() => import('../components/games/MemoryMatch')),
  },
  {
    id: 'color', emoji: '🎨', name: 'Hex Challenge', category: 'Brain & Strategy',
    description: 'A designer’s test: can you spot the colour from its hex code?',
    tags: ['Design'],
    controls: ['Read the hex code', 'Pick the matching swatch — 10 rounds'],
    component: lazy(() => import('../components/games/ColorGuess')),
  },
  {
    id: 'tictactoe', emoji: '⭕', name: 'Tic-Tac-Toe', category: 'Brain & Strategy',
    description: 'The classic, against a computer that never loses on hard.',
    tags: ['Quick'],
    controls: ['Click a square to place your X', 'Switch between Easy and Hard'],
    component: lazy(() => import('../components/games/TicTacToe')),
  },
];

const GameView = ({ game, onBack }) => {
  const ActiveGame = game.component;
  return (
    <div className="container-custom section-padding">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-gray-400 hover:text-primary transition-colors mb-6"
      >
        <ArrowLeft size={18} /> All games
      </button>
      <div className="mb-8">
        <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-2">{game.category}</p>
        <h1 className="text-3xl md:text-5xl font-bold mb-3">
          <span className="mr-3" aria-hidden="true">{game.emoji}</span>
          {game.name}
        </h1>
        <p className="text-gray-400 text-lg max-w-3xl">{game.description}</p>
      </div>
      <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-6">
        <div className="bg-dark-card border border-dark-border rounded-xl p-4 md:p-8 min-w-0">
          <Suspense fallback={<p className="text-gray-400 py-20 text-center">Loading game…</p>}>
            <ActiveGame />
          </Suspense>
        </div>
        <aside className="bg-dark-card border border-dark-border rounded-xl p-6 h-fit">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Keyboard size={18} /> How to play
          </h2>
          <ul className="space-y-2.5 text-sm text-gray-400 list-disc pl-4">
            {game.controls.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};

const Games = () => {
  const [params, setParams] = useSearchParams();
  const [category, setCategory] = useState('All');
  const active = GAMES.find((g) => g.id === params.get('game'));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [active?.id]);

  if (active) return <GameView key={active.id} game={active} onBack={() => setParams({})} />;

  const list = category === 'All' ? GAMES : GAMES.filter((g) => g.category === category);

  return (
    <div className="container-custom section-padding">
      <FadeInSection>
        <div className="mb-10 md:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/30 rounded-full mb-6">
            <Gamepad2 size={16} className="text-primary" />
            <span className="text-xs md:text-sm text-primary font-medium uppercase tracking-wide">{GAMES.length} games</span>
          </div>
          <h1 className="section-title">Mini Games</h1>
          <p className="section-subtitle text-lg md:text-xl lg:text-2xl max-w-4xl">
            Take a break. Sports, battles, adventures and brain teasers, all designed and built for the browser.
          </p>
        </div>
      </FadeInSection>

      <FadeInSection delay={100}>
        <div className="flex flex-wrap gap-3 mb-8 md:mb-10">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`px-5 py-2 rounded-lg font-medium transition-all ${
                category === c ? 'bg-primary' : 'bg-dark-card border border-dark-border text-gray-300 hover:border-primary'
              }`}
              style={category === c ? { color: '#fff' } : undefined}
            >
              {c}
            </button>
          ))}
        </div>
      </FadeInSection>

      <FadeInSection delay={200}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {list.map((g) => (
            <button key={g.id} type="button" onClick={() => setParams({ game: g.id })} className="card text-left flex flex-col">
              <span className="text-4xl mb-4" aria-hidden="true">{g.emoji}</span>
              <span className="text-xs uppercase tracking-wide text-primary font-semibold mb-1">{g.category}</span>
              <span className="card-title mb-2">{g.name}</span>
              <span className="text-sm text-gray-400 mb-4 flex-grow">{g.description}</span>
              <span className="flex flex-wrap gap-2">
                {g.tags.map((t) => (
                  <span key={t} className="text-xs px-2 py-1 rounded-full border border-dark-border text-gray-400">
                    {t}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
      </FadeInSection>
    </div>
  );
};

export default Games;
