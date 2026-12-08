import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { StatBar } from './shared/ui';
import { useBest } from './shared/hooks';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];
const FREQS = [262, 294, 330, 349, 392, 440, 494, 523, 587];
const randTile = () => Math.floor(Math.random() * 9);

const SequenceRecall = () => {
  const [phase, setPhase] = useState('idle');
  const [seq, setSeq] = useState([]);
  const [pos, setPos] = useState(0);
  const [lit, setLit] = useState(null);
  const [sound, setSound] = useState(true);
  const [best, submitBest] = useBest('minigames.sequence.best');
  const timers = useRef([]);
  const audio = useRef(null);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const beep = (i) => {
    if (!sound) return;
    try {
      if (!audio.current) audio.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audio.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = FREQS[i];
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      /* audio unavailable */
    }
  };

  const flash = (i, ms) => {
    setLit(i);
    beep(i);
    later(() => setLit(null), ms);
  };

  const playSequence = (s) => {
    setPhase('show');
    const gap = Math.max(260, 650 - s.length * 25);
    s.forEach((tile, k) => later(() => flash(tile, gap * 0.7), 500 + k * gap));
    later(() => {
      setPhase('input');
      setPos(0);
    }, 500 + s.length * gap);
  };

  const start = () => {
    const s = [randTile()];
    setSeq(s);
    playSequence(s);
  };

  const press = (i) => {
    if (phase !== 'input') return;
    flash(i, 180);
    if (seq[pos] !== i) {
      setPhase('fail');
      submitBest(seq.length - 1);
      return;
    }
    if (pos + 1 === seq.length) {
      const s = [...seq, randTile()];
      setSeq(s);
      setPhase('show');
      later(() => playSequence(s), 450);
    } else {
      setPos(pos + 1);
    }
  };

  const level = Math.max(0, seq.length - (phase === 'fail' ? 1 : 0));
  const message = {
    idle: 'Watch the tiles light up, then repeat the pattern.',
    show: 'Watch closely…',
    input: `Your turn — ${seq.length - pos} to go`,
    fail: `Wrong tile! You remembered ${seq.length - 1} step${seq.length - 1 === 1 ? '' : 's'}.`,
  }[phase];

  return (
    <div>
      <StatBar stats={[['Sequence', phase === 'idle' ? 0 : level], ['Best', best ?? '–']]}>
        <button
          type="button"
          onClick={() => setSound((v) => !v)}
          className="btn-secondary inline-flex items-center gap-2 !py-1.5 !px-3 text-sm"
          aria-pressed={sound}
        >
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound
        </button>
      </StatBar>
      <p className="text-center text-lg font-medium mb-6" aria-live="polite">{message}</p>
      <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto mb-6">
        {COLORS.map((color, i) => (
          <button
            key={color}
            type="button"
            onClick={() => press(i)}
            disabled={phase !== 'input'}
            aria-label={`Tile ${i + 1}`}
            className="aspect-square rounded-xl transition-all duration-100"
            style={{
              background: color,
              opacity: lit === i ? 1 : 0.35,
              transform: lit === i ? 'scale(1.05)' : 'scale(1)',
              boxShadow: lit === i ? `0 0 28px ${color}` : 'none',
              cursor: phase === 'input' ? 'pointer' : 'default',
            }}
          />
        ))}
      </div>
      {(phase === 'idle' || phase === 'fail') && (
        <div className="text-center">
          <button type="button" onClick={start} className="btn-primary">
            {phase === 'idle' ? 'Start' : 'Try again'}
          </button>
        </div>
      )}
    </div>
  );
};

export default SequenceRecall;
