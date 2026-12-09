import { Overlay, OverlayButton, Pill, StatBar } from '../shared/ui';
import { LEVELS, MEDAL_NAMES, MEDALS, NATIONS, levelLabel, nationOf, ordinal } from './common';

/** Level and team pickers plus event stats. Hidden pickers while competing or in a championship. */
export const SessionBar = ({ session, stats }) => {
  const showSetup = !session.championship && session.stage !== 'live';
  return (
    <StatBar stats={stats}>
      {showSetup && (
        <>
          {LEVELS.map((l) => (
            <Pill key={l.id} active={session.level === l.id} onClick={() => session.update({ level: l.id })}>
              {l.label}
            </Pill>
          ))}
          <label className="flex items-center gap-2 text-sm text-gray-400 ml-1">
            Team
            <select
              value={session.nation}
              onChange={(e) => session.update({ nation: e.target.value })}
              className="bg-dark-bg border border-dark-border rounded-lg px-2 py-1.5 text-sm text-gray-300"
            >
              {NATIONS.map((n) => (
                <option key={n.code} value={n.code}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </StatBar>
  );
};

const Lines = ({ lines }) => (
  <ul className="text-sm text-left space-y-1.5 mb-5 mx-auto max-w-sm" style={{ color: 'rgba(255,255,255,0.85)' }}>
    {lines.map((l) => (
      <li key={l} className="flex gap-2">
        <span aria-hidden="true">•</span>
        <span>{l}</span>
      </li>
    ))}
  </ul>
);

/** Intro and result overlays laid over the event canvas. */
export const StageOverlay = ({ session, info, onStart }) => {
  const { stage, rows, championship } = session;
  if (stage === 'intro') {
    return (
      <Overlay
        title={info.title}
        subtitle={`${levelLabel(session.level)} · Team ${nationOf(session.nation).name}${info.record ? ` · ${info.record}` : ''}`}
      >
        <Lines lines={info.howTo} />
        <OverlayButton onClick={onStart}>{info.startLabel ?? 'Start'}</OverlayButton>
      </Overlay>
    );
  }
  if (stage !== 'done' || !rows) return null;
  const me = rows.find((r) => r.isPlayer);
  const medal = me?.place && me.place <= 3;
  const title = !me?.place
    ? me?.display ?? 'No mark'
    : medal
      ? `${MEDALS[me.place - 1]} ${MEDAL_NAMES[me.place - 1]} medal`
      : `${ordinal(me.place)} place`;
  const subtitle = [me?.place ? me.display : null, me?.note].filter(Boolean).join(' · ');
  return (
    <Overlay title={title} subtitle={subtitle}>
      <div className="flex flex-wrap justify-center gap-3">
        {championship ? (
          <OverlayButton onClick={() => championship.onDone(rows)}>{championship.nextLabel}</OverlayButton>
        ) : (
          <OverlayButton onClick={onStart}>{info.againLabel ?? 'Compete again'}</OverlayButton>
        )}
      </div>
      <p className="text-xs mt-4" style={{ color: 'rgba(255,255,255,0.6)' }}>
        Full results are below the arena.
      </p>
    </Overlay>
  );
};

export const ResultsTable = ({ rows, title = 'Results' }) => (
  <div className="mt-6">
    <h3 className="font-semibold mb-2">{title}</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-400 border-b border-dark-border">
            <th className="py-2 pr-3 font-medium w-12">Pos</th>
            <th className="py-2 pr-3 font-medium">Athlete</th>
            <th className="py-2 pr-3 font-medium">Team</th>
            <th className="py-2 pr-3 font-medium text-right">Result</th>
            <th className="py-2 font-medium">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={`${r.nation.code}-${r.name}`}
              className={`border-b border-dark-border ${r.isPlayer ? 'bg-primary/10' : ''}`}
            >
              <td className="py-2 pr-3">{r.place ? (r.place <= 3 ? MEDALS[r.place - 1] : r.place) : '—'}</td>
              <td className={`py-2 pr-3 ${r.isPlayer ? 'font-bold text-primary' : 'font-medium'}`}>{r.name}</td>
              <td className="py-2 pr-3 whitespace-nowrap">
                <span
                  className="inline-block w-4 h-3 rounded-sm mr-2 align-middle"
                  style={{ background: `linear-gradient(${r.nation.kit} 60%, ${r.nation.trim} 60%)` }}
                  aria-hidden="true"
                />
                {r.nation.code}
              </td>
              <td className="py-2 pr-3 text-right tabular-nums font-semibold whitespace-nowrap">{r.display}</td>
              <td className="py-2 text-gray-400">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
