import { useEffect, useRef, useState } from 'react';
import { Pill } from '../shared/ui';
import { randInt } from '../shared/utils';
import { useBestMap } from '../brain/common';
import { IntroPanel, ResultPanel } from '../brain/ui';
import { css, deltaE, hsvToRgb, rgbToHex, rgbToHsv } from './color';
import { RoundBar, RoundResult } from './ui';
import { avg } from './score';

const ROUNDS = 6;
const MEMORY_MS = 3000;

const CHANNELS = {
  hsb: [
    { label: 'Hue', max: 360, unit: '°' },
    { label: 'Saturation', max: 100, unit: '%' },
    { label: 'Brightness', max: 100, unit: '%' },
  ],
  rgb: [
    { label: 'Red', max: 255 },
    { label: 'Green', max: 255 },
    { label: 'Blue', max: 255 },
  ],
};
const START = { hsb: [0, 0, 50], rgb: [128, 128, 128] };

const toRgb = (mode, v) => (mode === 'hsb' ? hsvToRgb(...v) : v);

/** Slider track that previews what each channel does, like a design tool. */
function track(mode, i, v) {
  const stops = Array.from({ length: 7 }, (_, k) => {
    const t = k / 6;
    const vals = [...v];
    vals[i] = t * CHANNELS[mode][i].max;
    return css(toRgb(mode, vals));
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

const targetColour = () => hsvToRgb(randInt(0, 359), randInt(18, 92), randInt(28, 96));
const score = (de) => Math.max(0, Math.round(100 - de * 4));

function advice(target, mine) {
  const [th, ts, tv] = rgbToHsv(target);
  const [mh, ms, mv] = rgbToHsv(mine);
  const tips = [];
  const dh = ((mh - th + 540) % 360) - 180;
  if (ts > 12 && Math.abs(dh) > 6) tips.push(`hue ${Math.abs(dh)}° ${dh > 0 ? 'too high' : 'too low'} on the colour wheel`);
  if (Math.abs(ms - ts) > 6) tips.push(ms > ts ? 'too saturated' : 'not saturated enough');
  if (Math.abs(mv - tv) > 6) tips.push(mv > tv ? 'too bright' : 'too dark');
  return tips.length ? `Yours was ${tips.join(', ')}.` : 'Practically identical.';
}

const Swatch = ({ rgb, label, hidden }) => (
  <div className="flex-1 min-w-0">
    <div
      className="h-36 md:h-44 rounded-xl flex items-center justify-center text-4xl font-bold"
      style={{ background: hidden ? 'repeating-linear-gradient(45deg, rgba(128,128,128,0.15) 0 10px, rgba(128,128,128,0.25) 10px 20px)' : css(rgb), color: '#fff' }}
    >
      {hidden ? '?' : ''}
    </div>
    <p className="text-xs text-gray-400 mt-2 text-center">{label}</p>
  </div>
);

const ColourMixer = () => {
  const [mode, setMode] = useState('hsb');
  const [memory, setMemory] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | play | scored | done
  const [round, setRound] = useState(0);
  const [target, setTarget] = useState([0, 0, 0]);
  const [vals, setVals] = useState(START.hsb);
  const [hidden, setHidden] = useState(false);
  const [results, setResults] = useState([]);
  const [bests, submitBest] = useBestMap('minigames.mixer.best', { lowerIsBetter: false });
  const timer = useRef(null);
  const key = `${mode}-${memory ? 'memory' : 'side'}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  const load = (r) => {
    setTarget(targetColour());
    setVals(START[mode]);
    setRound(r);
    setPhase('play');
    setHidden(false);
    clearTimeout(timer.current);
    if (memory) timer.current = setTimeout(() => setHidden(true), MEMORY_MS);
  };

  const start = () => {
    setResults([]);
    load(0);
  };

  const mine = toRgb(mode, vals);

  const submit = () => {
    clearTimeout(timer.current);
    const de = deltaE(target, mine);
    setResults((r) => [...r, { de, score: score(de), target, mine }]);
    setHidden(false);
    setPhase('scored');
  };

  const next = () => {
    if (round + 1 >= ROUNDS) {
      submitBest(key, avg(results.map((r) => r.score)));
      setPhase('done');
    } else load(round + 1);
  };

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🎚️"
        title="Colour mixer"
        lines={[
          `${ROUNDS} target colours. Mix each one with three sliders, then compare.`,
          'Scored by perceptual difference (ΔE in OKLab). Under 2 is invisible to most people; over 10 is obvious.',
          'HSB thinks like a designer (hue, saturation, brightness). RGB thinks like a screen. Try both.',
          'From-memory mode shows the target for 3 seconds only.',
        ]}
        onStart={start}
      >
        <div className="flex flex-wrap justify-center gap-2 mb-3">
          <Pill active={mode === 'hsb'} onClick={() => setMode('hsb')}>
            HSB sliders
          </Pill>
          <Pill active={mode === 'rgb'} onClick={() => setMode('rgb')}>
            RGB sliders
          </Pill>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          <Pill active={!memory} onClick={() => setMemory(false)}>
            Side by side
          </Pill>
          <Pill active={memory} onClick={() => setMemory(true)}>
            From memory
          </Pill>
        </div>
        {bests[key] != null && <p className="text-sm text-gray-400 mb-5">Best in this mode: {bests[key]} / 100</p>}
      </IntroPanel>
    );
  }

  if (phase === 'done') {
    const s = avg(results.map((r) => r.score));
    return (
      <ResultPanel
        headline={`Colour mixer · ${mode.toUpperCase()} · ${memory ? 'from memory' : 'side by side'}`}
        value={`${s} / 100`}
        sub={`Average ΔE ${(results.reduce((a, r) => a + r.de, 0) / results.length).toFixed(1)}`}
        score={s}
        details={[...results.map((r, i) => [`${i + 1}. ${rgbToHex(r.target)}`, `ΔE ${r.de.toFixed(1)}`]), ['Best in this mode', bests[key] ?? s]]}
        onRetry={() => setPhase('idle')}
      />
    );
  }

  const scored = phase === 'scored';
  const last = results[results.length - 1];

  return (
    <div className="max-w-2xl mx-auto">
      <RoundBar round={round + 1} rounds={ROUNDS} total={avg(results.map((r) => r.score))} />
      <div className="flex gap-4 mb-6">
        <Swatch rgb={target} label={scored ? `Target ${rgbToHex(target)}` : 'Target'} hidden={hidden} />
        <Swatch rgb={mine} label={scored ? `Yours ${rgbToHex(mine)}` : 'Yours'} />
      </div>
      {!scored && (
        <div className="space-y-5">
          {CHANNELS[mode].map((c, i) => (
            <label key={c.label} className="block">
              <span className="flex justify-between text-sm mb-1.5">
                <span className="text-gray-400">{c.label}</span>
                <span className="font-semibold tabular-nums">
                  {Math.round(vals[i])}
                  {c.unit ?? ''}
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={c.max}
                value={vals[i]}
                onChange={(e) => setVals((v) => v.map((x, k) => (k === i ? Number(e.target.value) : x)))}
                className="mixer-range w-full"
                style={{ background: track(mode, i, vals) }}
              />
            </label>
          ))}
          <style>{`
            .mixer-range { -webkit-appearance: none; appearance: none; height: 14px; border-radius: 999px; outline: none; }
            .mixer-range:focus-visible { box-shadow: 0 0 0 3px rgba(19,91,236,0.6); }
            .mixer-range::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 2px solid #111827; box-shadow: 0 1px 3px rgba(0,0,0,0.4); cursor: pointer; }
            .mixer-range::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: #fff; border: 2px solid #111827; cursor: pointer; }
          `}</style>
          <div className="text-center">
            <button type="button" onClick={submit} className="btn-primary">
              Compare
            </button>
          </div>
        </div>
      )}
      {scored && (
        <RoundResult score={last.score} onNext={next} last={round + 1 >= ROUNDS}>
          ΔE {last.de.toFixed(1)}. {advice(last.target, last.mine)}
        </RoundResult>
      )}
    </div>
  );
};

export default ColourMixer;
