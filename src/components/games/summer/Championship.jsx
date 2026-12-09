import { useState } from 'react';
import { Pill } from '../shared/ui';
import { LEVELS, MEDALS, NATIONS, levelLabel, nationOf, ordinal, useSummerSettings } from './common';
import { Hurdles110, Sprint100 } from './TrackRace';
import LongJump from './LongJump';
import Javelin from './Javelin';
import Archery from './Archery';
import Swimming from './Swimming';

const EVENTS = [
  { id: 'sprint', name: '100 metres', emoji: '🏃', Component: Sprint100 },
  { id: 'longjump', name: 'Long jump', emoji: '🦘', Component: LongJump },
  { id: 'hurdles', name: '110 m hurdles', emoji: '🚧', Component: Hurdles110 },
  { id: 'javelin', name: 'Javelin', emoji: '🎯', Component: Javelin },
  { id: 'archery', name: 'Archery', emoji: '🏹', Component: Archery },
  { id: 'swim', name: '100 m freestyle', emoji: '🏊', Component: Swimming },
];

function medalTable(results, playerCode) {
  const table = {};
  const add = (nation) => {
    table[nation.code] ??= { nation, medals: [0, 0, 0] };
    return table[nation.code];
  };
  add(nationOf(playerCode));
  for (const rows of results) {
    for (const r of rows) if (r.place && r.place <= 3) add(r.nation).medals[r.place - 1]++;
  }
  return Object.values(table).sort(
    (a, b) => b.medals[0] - a.medals[0] || b.medals[1] - a.medals[1] || b.medals[2] - a.medals[2] || a.nation.code.localeCompare(b.nation.code),
  );
}

const Championship = () => {
  const [settings, update] = useSummerSettings();
  const [config, setConfig] = useState(null); // { level, nation } once started
  const [results, setResults] = useState([]);

  const index = results.length;
  const finished = config && index >= EVENTS.length;

  const begin = () => {
    setConfig({ level: settings.level, nation: settings.nation });
    setResults([]);
  };

  if (!config) {
    return (
      <div className="max-w-2xl mx-auto text-center py-4">
        <p className="text-5xl mb-4" aria-hidden="true">
          🏅
        </p>
        <h2 className="text-2xl md:text-3xl font-bold mb-2">Summer Games Championship</h2>
        <p className="text-gray-400 mb-6">
          Represent your team in six events back to back: the 100 m, long jump, 110 m hurdles, javelin, archery and the 100 m
          freestyle. Every podium counts towards the medal table.
        </p>
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          {LEVELS.map((l) => (
            <Pill key={l.id} active={settings.level === l.id} onClick={() => update({ level: l.id })}>
              {l.label}
            </Pill>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-gray-400 mb-6">
          Team
          <select
            value={settings.nation}
            onChange={(e) => update({ nation: e.target.value })}
            className="bg-dark-bg border border-dark-border rounded-lg px-2 py-1.5 text-sm text-gray-300"
          >
            {NATIONS.map((n) => (
              <option key={n.code} value={n.code}>
                {n.name}
              </option>
            ))}
          </select>
        </label>
        <ol className="grid sm:grid-cols-2 gap-2 text-left mb-8">
          {EVENTS.map((e, i) => (
            <li key={e.id} className="flex items-center gap-3 bg-dark-bg border border-dark-border rounded-lg px-4 py-3">
              <span className="text-gray-400 text-sm w-4">{i + 1}</span>
              <span aria-hidden="true">{e.emoji}</span>
              <span className="font-medium">{e.name}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={begin} className="btn-primary">
          Start the championship
        </button>
      </div>
    );
  }

  const me = nationOf(config.nation);
  const placeIn = (rows) => rows.find((r) => r.isPlayer)?.place ?? null;

  const progress = (
    <ol className="flex flex-wrap gap-2 mb-6" aria-label="Championship progress">
      {EVENTS.map((e, i) => {
        const place = results[i] ? placeIn(results[i]) : null;
        const current = i === index;
        return (
          <li
            key={e.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border ${
              current ? 'border-primary bg-primary/10' : 'border-dark-border bg-dark-bg'
            }`}
          >
            <span aria-hidden="true">{e.emoji}</span>
            <span className={current ? 'font-semibold' : 'text-gray-400'}>{e.name}</span>
            {results[i] && (
              <span className="font-semibold">{place ? (place <= 3 ? MEDALS[place - 1] : ordinal(place)) : '—'}</span>
            )}
          </li>
        );
      })}
    </ol>
  );

  if (finished) {
    const table = medalTable(results, config.nation);
    const mine = table.find((t) => t.nation.code === me.code);
    const rank = table.indexOf(mine) + 1;
    const total = mine.medals.reduce((a, b) => a + b, 0);
    return (
      <div>
        {progress}
        <div className="text-center mb-8">
          <p className="text-5xl mb-3" aria-hidden="true">
            {total ? '🏆' : '🎽'}
          </p>
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            {total ? `${me.name} won ${total} medal${total === 1 ? '' : 's'}` : `No medals for ${me.name} this time`}
          </h2>
          <p className="text-gray-400">
            {levelLabel(config.level)} · {ordinal(rank)} on the medal table
          </p>
        </div>
        <div className="overflow-x-auto max-w-xl mx-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-dark-border">
                <th className="py-2 pr-3 font-medium w-12">Rank</th>
                <th className="py-2 pr-3 font-medium">Team</th>
                <th className="py-2 px-2 font-medium text-center">{MEDALS[0]}</th>
                <th className="py-2 px-2 font-medium text-center">{MEDALS[1]}</th>
                <th className="py-2 px-2 font-medium text-center">{MEDALS[2]}</th>
                <th className="py-2 pl-2 font-medium text-center">Total</th>
              </tr>
            </thead>
            <tbody>
              {table.map((t, i) => (
                <tr key={t.nation.code} className={`border-b border-dark-border ${t.nation.code === me.code ? 'bg-primary/10' : ''}`}>
                  <td className="py-2 pr-3">{i + 1}</td>
                  <td className={`py-2 pr-3 ${t.nation.code === me.code ? 'font-bold text-primary' : 'font-medium'}`}>
                    <span
                      className="inline-block w-4 h-3 rounded-sm mr-2 align-middle"
                      style={{ background: `linear-gradient(${t.nation.kit} 60%, ${t.nation.trim} 60%)` }}
                      aria-hidden="true"
                    />
                    {t.nation.name}
                  </td>
                  {t.medals.map((m, k) => (
                    <td key={k} className="py-2 px-2 text-center tabular-nums">
                      {m}
                    </td>
                  ))}
                  <td className="py-2 pl-2 text-center font-semibold tabular-nums">{t.medals.reduce((a, b) => a + b, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-center mt-8">
          <button type="button" onClick={() => setConfig(null)} className="btn-primary">
            New championship
          </button>
        </div>
      </div>
    );
  }

  const event = EVENTS[index];
  const Event = event.Component;
  const next = EVENTS[index + 1];
  return (
    <div>
      {progress}
      <p className="text-sm text-gray-400 mb-4">
        Event {index + 1} of {EVENTS.length} · {levelLabel(config.level)} · Team {me.name}
      </p>
      <Event
        key={event.id}
        championship={{
          level: config.level,
          nation: config.nation,
          nextLabel: next ? `Next: ${next.name}` : 'See the medal table',
          onDone: (rows) => setResults((prev) => [...prev, rows]),
        }}
      />
    </div>
  );
};

export default Championship;
