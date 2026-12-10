// Building blocks for the Design Critic mock-ups. Inline styles keep them identical in light and dark themes.

import { BRAND, INK, LINE, MUTED } from './critiqueTokens';

export const Card = ({ children, style }) => (
  <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: 16, width: 230, color: INK, ...style }}>{children}</div>
);

export const Btn = ({ children, kind = 'primary', style }) => {
  const kinds = {
    primary: { background: BRAND, color: '#fff', border: `1px solid ${BRAND}` },
    danger: { background: '#dc2626', color: '#fff', border: '1px solid #dc2626' },
    secondary: { background: '#fff', color: INK, border: `1px solid #d1d5db` },
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 34, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, ...kinds[kind], ...style }}>
      {children}
    </span>
  );
};

export const Field = ({ label, value, placeholder, gap, error, good }) => (
  <div>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: INK, marginBottom: gap }}>{label}</div>}
    <div
      style={{
        height: 32,
        border: `1px solid ${error ? '#dc2626' : '#d1d5db'}`,
        borderRadius: 6,
        fontSize: 12,
        color: value ? INK : '#9ca3af',
        display: 'flex',
        alignItems: 'center',
        padding: '0 10px',
      }}
    >
      {value || placeholder}
    </div>
    {error && good && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#b91c1c', fontSize: 11, marginTop: 5 }}>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="6" cy="6" r="6" fill="#dc2626" />
          <rect x="5.25" y="2.5" width="1.5" height="4.5" rx="0.75" fill="#fff" />
          <circle cx="6" cy="9" r="0.9" fill="#fff" />
        </svg>
        Enter an email like name@example.com
      </div>
    )}
  </div>
);

export const Icon = ({ kind, size = 16, color = MUTED }) => {
  const p = { fill: 'none', stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const shapes = {
    home: <path d="M3 8.5 10 3l7 5.5V17H3z M8 17v-5h4v5" {...p} />,
    search: (
      <>
        <circle cx="9" cy="9" r="5.5" {...p} />
        <path d="m13 13 4 4" {...p} />
      </>
    ),
    bell: <path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13zM8.5 18h3" {...p} />,
    user: (
      <>
        <circle cx="10" cy="7" r="3.5" {...p} />
        <path d="M3.5 18a6.5 6.5 0 0 1 13 0" {...p} />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      {shapes[kind]}
    </svg>
  );
};
