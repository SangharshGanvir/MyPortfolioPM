import { useEffect, useRef, useState } from 'react';
import { StatBar } from '../shared/ui';
import { useBest } from '../shared/hooks';
import { SCORE } from './common';
import { IntroPanel, ResultPanel } from './ui';

const START = 3;
const showTime = (n) => 1000 + n * 600;
const makeNumber = (n) => Array.from({ length: n }, (_, i) => Math.floor(Math.random() * (i === 0 ? 9 : 10)) + (i === 0 ? 1 : 0)).join('');

const NumberMemory = ({ onComplete }) => {
  const [phase, setPhase] = useState('idle');
  const [digits, setDigits] = useState(START);
  const [number, setNumber] = useState('');
  const [answer, setAnswer] = useState('');
  const [best, submitBest] = useBest('minigames.digits.best');
  const timer = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === 'input') inputRef.current?.focus();
  }, [phase]);

  const show = (n) => {
    const num = makeNumber(n);
    setDigits(n);
    setNumber(num);
    setAnswer('');
    setPhase('show');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase('input'), showTime(n));
  };

  const submit = (e) => {
    e.preventDefault();
    if (phase !== 'input' || !answer) return;
    if (answer === number) setPhase('right');
    else {
      submitBest(digits - 1);
      setPhase('wrong');
    }
  };

  if (phase === 'idle') {
    return (
      <IntroPanel
        icon="🔢"
        title="Number memory"
        lines={[
          'A number appears for a few seconds. Remember it, then type it back.',
          `It starts at ${START} digits and grows by one each round.`,
          'One mistake ends the test. The average adult holds about 7 digits.',
        ]}
        onStart={() => show(START)}
      />
    );
  }

  if (phase === 'wrong') {
    const span = digits - 1;
    const score = SCORE.digits(span);
    return (
      <div>
        <div className="text-center mb-2">
          <p className="text-sm text-gray-400">Number</p>
          <p className="text-2xl md:text-3xl font-mono tracking-widest break-all">{number}</p>
          <p className="text-sm text-gray-400 mt-3">You typed</p>
          <p className="text-2xl md:text-3xl font-mono tracking-widest break-all">
            {answer.split('').map((ch, i) => (
              <span key={i} style={{ color: ch === number[i] ? undefined : '#ef4444', textDecoration: ch === number[i] ? 'none' : 'line-through' }}>
                {ch}
              </span>
            ))}
          </p>
        </div>
        <ResultPanel
          headline="Digit span"
          value={`${span} digits`}
          score={score}
          details={[['Best', best != null ? `${best} digits` : '—']]}
          onRetry={() => show(START)}
          onNext={onComplete ? () => onComplete({ score, display: `${span} digits` }) : undefined}
        />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <StatBar stats={[['Digits', digits], ['Best', best != null ? best : '—']]} />
      <div className="min-h-64 flex flex-col items-center justify-center text-center">
        {phase === 'show' && (
          <>
            <p className="text-4xl md:text-6xl font-bold font-mono tracking-widest break-all mb-8 select-none">{number}</p>
            <style>{'@keyframes nm-shrink{from{width:100%}to{width:0%}}'}</style>
            <div className="w-64 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(128,128,128,0.25)' }}>
              <div key={number} className="h-full bg-primary" style={{ animation: `nm-shrink ${showTime(digits)}ms linear forwards` }} />
            </div>
          </>
        )}
        {phase === 'input' && (
          <form onSubmit={submit} className="w-full">
            <label htmlFor="nm-answer" className="block text-gray-400 mb-3">
              What was the number?
            </label>
            <input
              id="nm-answer"
              ref={inputRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              autoComplete="off"
              className="w-full max-w-md text-center text-3xl font-mono tracking-widest bg-dark-bg border border-dark-border rounded-xl px-4 py-3 mb-4 focus:border-primary outline-none"
            />
            <div>
              <button type="submit" className="btn-primary">
                Submit
              </button>
            </div>
          </form>
        )}
        {phase === 'right' && (
          <>
            <p className="text-2xl font-bold mb-2" style={{ color: '#22c55e' }}>
              Correct!
            </p>
            <p className="text-gray-400 font-mono tracking-widest mb-6">{number}</p>
            <button type="button" onClick={() => show(digits + 1)} className="btn-primary" autoFocus>
              Next: {digits + 1} digits
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default NumberMemory;
