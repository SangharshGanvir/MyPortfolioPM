import { ratingFor } from './common';

/** 0–100 bar with a rating label. */
export const ScoreMeter = ({ score, label = 'Score' }) => (
  <div className="max-w-sm mx-auto mb-5 text-left">
    <div className="flex justify-between text-sm mb-1.5">
      <span className="text-gray-400">{label}</span>
      <span className="font-semibold">
        {score} / 100 · {ratingFor(score)}
      </span>
    </div>
    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(128,128,128,0.25)' }}>
      <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${score}%` }} />
    </div>
  </div>
);

/**
 * End-of-test summary. In the Brain Check-up `onNext` continues the battery
 * instead of offering a retry.
 */
export const ResultPanel = ({ headline, value, sub, score, details = [], onRetry, onNext, nextLabel = 'Next test' }) => (
  <div className="text-center py-6" aria-live="polite">
    <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-2">{headline}</p>
    <p className="text-5xl md:text-6xl font-bold mb-2 tabular-nums">{value}</p>
    {sub && <p className="text-gray-400 mb-5">{sub}</p>}
    {score != null && <ScoreMeter score={score} />}
    {details.length > 0 && (
      <dl
        className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg mx-auto mb-6 text-left"
        style={details.length < 3 ? { gridTemplateColumns: `repeat(${details.length}, minmax(0, 1fr))`, maxWidth: `${details.length * 11}rem` } : undefined}
      >
        {details.map(([k, v]) => (
          <div key={k} className="bg-dark-bg border border-dark-border rounded-lg px-3 py-2">
            <dt className="text-xs text-gray-400">{k}</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    )}
    {onNext ? (
      <button type="button" onClick={onNext} className="btn-primary">
        {nextLabel}
      </button>
    ) : (
      onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary">
          Try again
        </button>
      )
    )}
  </div>
);

/** Start screen: what the test measures and how to take it. */
export const IntroPanel = ({ icon, title, lines, onStart, startLabel = 'Start', children }) => (
  <div className="text-center py-6 max-w-xl mx-auto">
    {icon && (
      <p className="text-5xl mb-3" aria-hidden="true">
        {icon}
      </p>
    )}
    {title && <h2 className="text-2xl font-bold mb-3">{title}</h2>}
    <ul className="text-gray-400 text-left space-y-1.5 mb-6 list-disc pl-5">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
    {children}
    <button type="button" onClick={onStart} className="btn-primary">
      {startLabel}
    </button>
  </div>
);
