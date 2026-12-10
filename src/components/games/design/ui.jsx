// Shared pieces for the design challenges.
import { verdict } from './score';

/** 0–100 colour for a round score: green, amber, red (each with a text label). */
const tone = (s) => (s >= 85 ? '#16a34a' : s >= 60 ? '#d97706' : '#dc2626');

/**
 * Neutral working surface. Styled inline so mock-ups look the same in the
 * site's light and dark themes, as a design tool canvas would.
 */
export const Artboard = ({ children, className = '', style, dark = false, ...rest }) => (
  <div
    className={`rounded-xl overflow-hidden ${className}`}
    style={{ background: dark ? '#111827' : '#ffffff', color: dark ? '#f9fafb' : '#111827', boxShadow: '0 0 0 1px rgba(128,128,128,0.25)', ...style }}
    {...rest}
  >
    {children}
  </div>
);

/** Round score shown after submitting, with a Next button. */
export const RoundResult = ({ score, label, children, onNext, last }) => (
  <div className="text-center mt-5" aria-live="polite">
    {score != null && (
      <p className="text-2xl font-bold mb-1">
        <span style={{ color: tone(score) }}>{score}</span>
        <span className="text-gray-400 text-base font-medium"> / 100 · {label ?? verdict(score)}</span>
      </p>
    )}
    {children && <div className="text-gray-400 mb-4 max-w-xl mx-auto">{children}</div>}
    <button type="button" onClick={onNext} className="btn-primary" autoFocus>
      {last ? 'See results' : 'Next'}
    </button>
  </div>
);

/** Small "Round 3 / 8 · Total 240" header. */
export const RoundBar = ({ round, rounds, total, totalLabel = 'Average', children }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-sm">
    <div className="flex gap-6">
      <span className="text-gray-400">
        Round: <strong className="text-white">{round} / {rounds}</strong>
      </span>
      <span className="text-gray-400">
        {totalLabel}: <strong className="text-white">{total}</strong>
      </span>
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);
