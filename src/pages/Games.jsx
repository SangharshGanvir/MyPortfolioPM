import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Gamepad2, Keyboard, Search } from 'lucide-react';
import FadeInSection from '../components/FadeInSection';

const CATEGORIES = ['All', 'Design Challenges', 'Summer Games', 'Brain Tests', 'Sports', 'Battle & Adventure', 'Brain & Strategy'];

const summer = (file, name) => lazy(() => import(`../components/games/summer/${file}.jsx`).then((m) => ({ default: m[name] ?? m.default })));
const brain = (file) => lazy(() => import(`../components/games/brain/${file}.jsx`));
const design = (file) => lazy(() => import(`../components/games/design/${file}.jsx`));

const DESIGN_CHALLENGES = [
  {
    id: 'critic', emoji: '🧐', name: 'Design Critic', category: 'Design Challenges', isNew: true,
    description: 'Two versions of the same UI detail, one subtly flawed. Spot the better design and learn the principle behind it.',
    tags: ['UI', 'Principles', 'Touch'],
    controls: ['Click the better design, or press A / B', 'Each answer explains the principle', '12 rounds drawn from 18 principles'],
    component: design('DesignCritic'),
  },
  {
    id: 'kerning', emoji: '🔠', name: 'Letter Spacing', category: 'Design Challenges', isNew: true,
    description: 'Fix the spacing in knocked-about words by eye, then compare your result with the type designer’s own spacing.',
    tags: ['Typography', 'Mouse', 'Touch'],
    controls: ['Drag the inner letters sideways', 'Click a letter, then ← → to fine-tune (Shift for bigger steps)', 'Tab picks the next letter; Enter checks', 'First and last letters are fixed'],
    component: design('LetterSpacing'),
  },
  {
    id: 'mixer', emoji: '🎚️', name: 'Colour Mixer', category: 'Design Challenges', isNew: true,
    description: 'Match target colours with HSB or RGB sliders, side by side or from memory. Scored by perceptual difference (ΔE).',
    tags: ['Colour', 'Sliders', 'Touch'],
    controls: ['Drag the sliders to mix your colour', 'Compare to see your ΔE and what was off', 'From memory: the target hides after 3 seconds'],
    component: design('ColourMixer'),
  },
  {
    id: 'pixel', emoji: '📐', name: 'Pixel Precision', category: 'Design Challenges', isNew: true,
    description: 'Centre it, even the gaps, match the margin, hit 16:9. Layout tasks by eye, scored to the pixel.',
    tags: ['Layout', 'Mouse', 'Touch'],
    controls: ['Drag anywhere on the artboard', 'Arrow keys nudge 1 px (Shift = 10 px)', 'Enter checks; the green outline shows the exact answer'],
    component: design('PixelPrecision'),
  },
  {
    id: 'contrast', emoji: '🌓', name: 'Contrast Sense', category: 'Design Challenges', isNew: true,
    description: 'Judge WCAG contrast levels without a checker, or tune brand colours to pass AA with nothing to spare.',
    tags: ['Accessibility', 'Colour'],
    controls: ['Judge: pick the level, or press 1–4', 'Tune: slide the lightness until it just passes 4.5:1', 'Every answer shows the real ratio'],
    component: design('ContrastSense'),
  },
  {
    id: 'easing', emoji: '〰️', name: 'Easing Lab', category: 'Design Challenges', isNew: true,
    description: 'Watch an animation and rebuild its cubic-bezier curve by dragging the handles until the motion matches.',
    tags: ['Motion', 'Mouse', 'Touch'],
    controls: ['Drag the two white handles', 'Replay both to compare the motion', 'Handles can go above 1 or below 0 for overshoot'],
    component: design('EasingLab'),
  },
  {
    id: 'value', emoji: '🌗', name: 'Value Scale', category: 'Design Challenges', isNew: true,
    description: 'Order colours of different hues from lightest to darkest, then see them in greyscale. Harder every round.',
    tags: ['Colour', 'Perception', 'Touch'],
    controls: ['Click two swatches to swap them', 'After selecting one, ← → moves it', 'Check order to see the greyscale truth'],
    component: design('ValueScale'),
  },
];

const BRAIN_TESTS = [
  {
    id: 'checkup', emoji: '🧠', name: 'Brain Check-up', category: 'Brain Tests', isNew: true,
    description: 'Five short tests in a row, about 5 minutes in all, that build a profile of your speed, memory, focus and scanning.',
    tags: ['5 tests', 'Profile', 'History'],
    controls: ['Each test explains itself before it starts', 'Press “Next test” after each result to continue', 'Every area is scored out of 100; 50 is a typical adult result', 'Results are saved in this browser so you can track progress'],
    component: brain('BrainCheckup'),
  },
  {
    id: 'reaction', emoji: '⚡', name: 'Reaction Time', category: 'Brain Tests', isNew: true,
    description: 'Wait for green, then click as fast as you can. Five trials, averaged. Most people land around 250 ms.',
    tags: ['Speed', 'Mouse', 'Touch'],
    controls: ['Click, tap, Space or Enter when the panel turns green', 'Clicking early restarts the trial', 'Your score is the average of five trials'],
    component: brain('ReactionTime'),
  },
  {
    id: 'digits', emoji: '🔢', name: 'Number Memory', category: 'Brain Tests', isNew: true,
    description: 'Memorise a number, then type it back. Each round adds a digit. The average span is about seven.',
    tags: ['Working memory', 'Keyboard'],
    controls: ['Read the number before the bar runs out', 'Type it and press Enter', 'One mistake ends the test'],
    component: brain('NumberMemory'),
  },
  {
    id: 'stroop', emoji: '🎨', name: 'Colour–Word Test', category: 'Brain Tests', isNew: true,
    description: 'Name the ink colour, not the word. A 30-second Stroop test that measures how well you filter out distraction.',
    tags: ['Focus', 'Keyboard', 'Touch'],
    controls: ['Pick the colour the word is printed in', 'Keys: R B G Y, or 1–4', 'Results show how much mismatched words slow you down'],
    component: brain('StroopTest'),
  },
  {
    id: 'visual', emoji: '🟦', name: 'Visual Memory', category: 'Brain Tests', isNew: true,
    description: 'Some tiles flash. Remember where they were. The grid grows as you level up.',
    tags: ['Visual memory', 'Touch'],
    controls: ['Watch which tiles light up', 'Click them all once they hide', 'Three wrong tiles in a level cost a life; you have three lives'],
    component: brain('VisualMemory'),
  },
  {
    id: 'schulte', emoji: '🔟', name: 'Number Grid', category: 'Brain Tests', isNew: true,
    description: 'A Schulte table: find the numbers in order as fast as you can, keeping your eyes near the centre.',
    tags: ['Attention', 'Speed', 'Touch'],
    controls: ['Click 1, 2, 3… in order', 'Try to use your peripheral vision rather than moving your eyes', 'Choose a 4×4, 5×5 or 6×6 grid'],
    component: brain('SchulteTable'),
  },
  {
    id: 'nback', emoji: '🔁', name: 'N-Back', category: 'Brain Tests', isNew: true,
    description: 'The working-memory training task used in research. Does this match what you saw N steps ago? Single or dual mode.',
    tags: ['Working memory', 'Keyboard', 'Touch'],
    controls: ['A: the position matches N steps back', 'L: the letter matches N steps back (dual mode)', 'Press only on matches; wrong presses count against you', 'Start at 1-back and level up'],
    component: brain('NBack'),
  },
];

const NEW_PUZZLES = [
  {
    id: 'codebreaker', emoji: '🔐', name: 'Code Breaker', category: 'Brain & Strategy', isNew: true,
    description: 'Crack a hidden four-colour code in ten guesses using exact and near-miss clues.',
    tags: ['Deduction', 'Keyboard'],
    controls: ['Click colours or press 1–6 to fill the row', 'Backspace removes, Enter submits', 'White peg: right colour, right place', 'Grey peg: right colour, wrong place'],
    component: brain('CodeBreaker'),
  },
  {
    id: 'minefield', emoji: '💣', name: 'Minefield', category: 'Brain & Strategy', isNew: true,
    description: 'Clear the field without hitting a mine. Numbers show how many mines touch each square.',
    tags: ['Logic', 'Mouse', 'Touch'],
    controls: ['Click to reveal; your first click is always safe', 'Right-click, or switch to flag mode, to mark a mine', 'Click a number whose flags are all placed to clear around it'],
    component: brain('Minefield'),
  },
  {
    id: 'nonogram', emoji: '🖼️', name: 'Picture Logic', category: 'Brain & Strategy', isNew: true,
    description: 'A nonogram: use the number clues on each row and column to reveal a hidden picture.',
    tags: ['Logic', 'Mouse', 'Touch'],
    controls: ['Clues list the runs of filled squares in that line, in order', 'Click or drag to fill; right-click or cross mode marks empty squares', 'Clues dim once their line is satisfied'],
    component: brain('Nonogram'),
  },
  {
    id: 'series', emoji: '🧮', name: 'Number Series', category: 'Brain & Strategy', isNew: true,
    description: 'What comes next? Ten aptitude-style number sequences, with the rule explained after each answer.',
    tags: ['Reasoning', 'Keyboard'],
    controls: ['Pick the next number, or press 1–4', 'Enter moves to the next question', 'Three levels: easy, medium and hard'],
    component: brain('NumberSeries'),
  },
];

const GAMES = [
  ...DESIGN_CHALLENGES,
  {
    id: 'championship', emoji: '🏅', name: 'Summer Games Championship', category: 'Summer Games', isNew: true,
    description: 'Represent your team in six events back to back and fight your way up the medal table.',
    tags: ['6 events', 'Medal table', 'Touch'],
    controls: ['Pick your team and a level: club meet, national final or world final', 'Each event explains its controls before it starts', 'Every podium finish counts towards the medal table'],
    component: summer('Championship'),
  },
  {
    id: '100m', emoji: '🏃', name: '100 metres', category: 'Summer Games', isNew: true,
    description: 'Starting blocks, false-start rules, reaction times, wind readings and a dip at the line. Can you go under 9.58?',
    tags: ['Track', 'Keyboard', 'Touch'],
    controls: ['Wait for the gun: moving after “Set” or reacting under 0.100 s is a false start', 'Sprint: alternate ← → (or A D) in a fast, steady rhythm', 'Dip: ↓ / S in the last two metres', 'Tailwind over +2.0 m/s = wind-assisted, no PB'],
    component: summer('TrackRace', 'Sprint100'),
  },
  {
    id: '110mh', emoji: '🚧', name: '110 m hurdles', category: 'Summer Games', isNew: true,
    description: 'Ten hurdles at their real spacing. Find your take-off spot, keep your rhythm, don’t clatter the barriers.',
    tags: ['Track', 'Timing', 'Touch'],
    controls: ['Run: alternate ← → (or A D)', 'Jump: Space / ↑ about two metres before each hurdle', 'Clipping a hurdle costs speed, hitting one costs a lot', 'Dip: ↓ / S at the finish'],
    component: summer('TrackRace', 'Hurdles110'),
  },
  {
    id: 'longjump', emoji: '🦘', name: 'Long jump', category: 'Summer Games', isNew: true,
    description: 'Hit the board without fouling, set your take-off angle and fly. Three attempts against the field.',
    tags: ['Field', 'Precision', 'Touch'],
    controls: ['Run-up: alternate ← → (or A D)', 'Take off: Space / ↑ before the front edge of the board', 'Keep holding to raise the angle, then release (18–24° is ideal)', 'Best of three attempts counts'],
    component: summer('LongJump'),
  },
  {
    id: 'javelin', emoji: '🎯', name: 'Javelin throw', category: 'Summer Games', isNew: true,
    description: 'Run up, draw back and release at the right angle, without stepping over the foul line.',
    tags: ['Field', 'Power', 'Touch'],
    controls: ['Run-up: alternate ← → (or A D)', 'Hold Space / ↑ to draw back and raise the angle', 'Release around 33–36° for the longest throws', 'Leave room for your follow-through behind the line'],
    component: summer('Javelin'),
  },
  {
    id: 'archery', emoji: '🏹', name: 'Archery 70 m', category: 'Summer Games', isNew: true,
    description: 'Ten arrows at 70 metres. Fight the sway and your heartbeat, and read the wind.',
    tags: ['Precision', 'Mouse', 'Touch'],
    controls: ['Draw: hold Space, or press and hold on the target', 'Aim: arrow keys, or move the pointer', 'Release to shoot; holding too long makes you shake', 'Aim into the wind: about 4 cm per m/s'],
    component: summer('Archery'),
  },
  {
    id: 'swim', emoji: '🏊', name: '100 m freestyle', category: 'Summer Games', isNew: true,
    description: 'Dive start, stroke tempo, breathing and a flip turn, racing a live world-record line.',
    tags: ['Rhythm', 'Keyboard', 'Touch'],
    controls: ['Dive: Space on the beep', 'Strokes: alternate ← → (or A D) in the green tempo zone', 'Breathe: ↑ / W before your air runs out', 'Flip turn: ↓ / S about 1.5–2 m from the wall'],
    component: summer('Swimming'),
  },
  ...BRAIN_TESTS,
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
  ...NEW_PUZZLES,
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
    id: 'color', emoji: '🎨', name: 'Hex Challenge', category: 'Design Challenges',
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
  const [query, setQuery] = useState('');
  const active = GAMES.find((g) => g.id === params.get('game'));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [active?.id]);

  if (active) return <GameView key={active.id} game={active} onBack={() => setParams({})} />;

  const q = query.trim().toLowerCase();
  const list = GAMES.filter(
    (g) =>
      (category === 'All' || g.category === category) &&
      (!q || [g.name, g.description, g.category, ...g.tags].some((s) => s.toLowerCase().includes(q))),
  );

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
            Take a break, or test your eye. Design challenges, Summer Games events, brain tests, sports, battles, adventures and logic puzzles, all
            designed and built for the browser.
          </p>
        </div>
      </FadeInSection>

      <FadeInSection delay={100}>
        <label className="relative block max-w-md mb-5">
          <span className="sr-only">Search games</span>
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games, e.g. memory, track, logic"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-dark-card border border-dark-border focus:border-primary focus:outline-none"
          />
        </label>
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
            <button key={g.id} type="button" onClick={() => setParams({ game: g.id })} className="card text-left flex flex-col relative">
              {g.isNew && (
                <span className="absolute top-4 right-4 text-xs font-semibold px-2 py-0.5 rounded-full bg-primary" style={{ color: '#fff' }}>
                  New
                </span>
              )}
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
        {list.length === 0 && (
          <p className="text-gray-400 py-12 text-center">
            No games match “{query}”{category !== 'All' && ` in ${category}`}.{' '}
            <button type="button" className="text-primary underline" onClick={() => { setQuery(''); setCategory('All'); }}>
              Show all games
            </button>
          </p>
        )}
      </FadeInSection>
    </div>
  );
};

export default Games;
