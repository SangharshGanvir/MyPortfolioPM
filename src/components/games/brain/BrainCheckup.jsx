import { useState } from 'react';
import NumberMemory from './NumberMemory';
import ReactionTime from './ReactionTime';
import SchulteTable from './SchulteTable';
import StroopTest from './StroopTest';
import VisualMemory from './VisualMemory';
import { ratingFor } from './common';
import { IntroPanel } from './ui';

const HISTORY_KEY = 'minigames.checkup.history';

const STEPS = [
  { id: 'reaction', domain: 'Speed', test: 'Reaction time', Component: ReactionTime },
  { id: 'digits', domain: 'Working memory', test: 'Number memory', Component: NumberMemory },
  { id: 'stroop', domain: 'Focus', test: 'Colour–word test', Component: StroopTest },
  { id: 'visual', domain: 'Visual memory', test: 'Visual memory', Component: VisualMemory },
  { id: 'schulte', domain: 'Scanning', test: 'Number grid (5×5)', Component: SchulteTable },
];

const loadHistory = () => {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
};

const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** One horizontal bar per domain: a single series, so one colour and no legend. */
const ProfileChart = ({ results }) => (
  <figure className="max-w-lg mx-auto text-left mb-8">
    <figcaption className="text-sm text-gray-400 mb-3">Score by area, out of 100. The line marks 50, a typical adult result.</figcaption>
    <ul className="space-y-3">
      {STEPS.map((s) => {
        const r = results[s.id];
        return (
          <li key={s.id} title={`${s.test}: ${r.display}`} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3">
            <span className="text-sm">{s.domain}</span>
            <span className="relative h-2.5 rounded-r" style={{ background: 'rgba(128,128,128,0.18)' }}>
              <span className="absolute inset-y-0 left-0 bg-primary rounded-r transition-all duration-700" style={{ width: `${r.score}%` }} />
              <span className="absolute -inset-y-1 w-px" style={{ left: '50%', background: 'rgba(128,128,128,0.6)' }} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-right tabular-nums">{r.score}</span>
          </li>
        );
      })}
    </ul>
  </figure>
);

const BrainCheckup = () => {
  const [step, setStep] = useState(-1); // -1 intro, 0..4 tests, 5 profile
  const [results, setResults] = useState({});
  const [history, setHistory] = useState(loadHistory);

  const complete = (id, result) => {
    const next = { ...results, [id]: result };
    setResults(next);
    if (step + 1 < STEPS.length) {
      setStep(step + 1);
      return;
    }
    const overall = Math.round(STEPS.reduce((sum, s) => sum + next[s.id].score, 0) / STEPS.length);
    const entry = { at: Date.now(), overall, scores: Object.fromEntries(STEPS.map((s) => [s.id, next[s.id].score])) };
    const h = [entry, ...history].slice(0, 20);
    setHistory(h);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
    } catch {
      /* storage unavailable */
    }
    setStep(STEPS.length);
  };

  if (step === -1) {
    return (
      <IntroPanel
        icon="🧠"
        title="Brain Check-up"
        lines={[
          'Five short tests, about 5 minutes in total.',
          'Reaction time → Number memory → Colour–word test → Visual memory → Number grid.',
          'You get a profile of five areas: speed, working memory, focus, visual memory and scanning.',
          'For fun and practice, not a medical or IQ assessment. Results are saved only in this browser.',
        ]}
        onStart={() => {
          setResults({});
          setStep(0);
        }}
        startLabel="Begin check-up"
      >
        {history.length > 0 && (
          <p className="text-sm text-gray-400 mb-5">
            Last check-up: <span className="font-semibold">{history[0].overall} / 100</span> on {fmtDate(history[0].at)}
          </p>
        )}
      </IntroPanel>
    );
  }

  if (step < STEPS.length) {
    const s = STEPS[step];
    const { Component } = s;
    return (
      <div>
        <ol className="flex flex-wrap justify-center gap-2 mb-5 text-xs" aria-label="Check-up progress">
          {STEPS.map((t, i) => (
            <li
              key={t.id}
              aria-current={i === step ? 'step' : undefined}
              className={`px-3 py-1 rounded-full border ${i === step ? 'border-primary text-primary font-semibold' : 'border-dark-border text-gray-400'}`}
            >
              {i < step ? '✓ ' : `${i + 1}. `}
              {t.domain}
            </li>
          ))}
        </ol>
        <Component key={s.id} onComplete={(r) => complete(s.id, r)} />
      </div>
    );
  }

  const latest = history[0];
  const previous = history[1];
  const ranked = [...STEPS].sort((a, b) => results[b.id].score - results[a.id].score);
  const delta = previous ? latest.overall - previous.overall : null;

  return (
    <div className="py-4" aria-live="polite">
      <div className="text-center mb-8">
        <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-2">Your brain profile</p>
        <p className="text-6xl font-bold mb-1">{latest.overall}</p>
        <p className="text-gray-400">
          Overall, out of 100 · {ratingFor(latest.overall)}
          {delta != null && ` · ${delta >= 0 ? '+' : ''}${delta} vs last time`}
        </p>
      </div>

      <ProfileChart results={results} />

      <div className="grid sm:grid-cols-2 gap-3 max-w-lg mx-auto mb-8 text-sm">
        <div className="bg-dark-bg border border-dark-border rounded-lg p-3">
          <p className="text-gray-400 text-xs mb-1">Strongest</p>
          <p className="font-semibold">
            {ranked[0].domain} · {results[ranked[0].id].display}
          </p>
        </div>
        <div className="bg-dark-bg border border-dark-border rounded-lg p-3">
          <p className="text-gray-400 text-xs mb-1">Most room to grow</p>
          <p className="font-semibold">
            {ranked[ranked.length - 1].domain} · {results[ranked[ranked.length - 1].id].display}
          </p>
        </div>
      </div>

      {history.length > 1 && (
        <div className="max-w-lg mx-auto mb-8 overflow-x-auto">
          <p className="text-sm text-gray-400 mb-2">Past check-ups</p>
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-gray-400 text-xs text-right">
                <th className="text-left font-normal py-1">Date</th>
                {STEPS.map((s) => (
                  <th key={s.id} className="font-normal py-1 px-1">
                    {s.domain.split(' ')[0]}
                  </th>
                ))}
                <th className="font-normal py-1 pl-1">Overall</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 6).map((h) => (
                <tr key={h.at} className="border-t border-dark-border text-right">
                  <td className="text-left py-1.5">{fmtDate(h.at)}</td>
                  {STEPS.map((s) => (
                    <td key={s.id} className="px-1">
                      {h.scores[s.id]}
                    </td>
                  ))}
                  <td className="pl-1 font-semibold">{h.overall}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-center">
        <button type="button" onClick={() => setStep(-1)} className="btn-primary">
          Done
        </button>
      </div>
    </div>
  );
};

export default BrainCheckup;
