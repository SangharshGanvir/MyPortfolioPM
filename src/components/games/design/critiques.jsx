// Design Critic challenges: each renders a small UI in a good or flawed version.
// All styling is inline so the mock-ups look identical in light and dark themes.
import { Btn, Card, Field, Icon } from './critiqueParts';
import { BRAND, INK, LINE, MUTED } from './critiqueTokens';

const lorem = 'Good interfaces feel calm because every choice is deliberate: spacing, type and colour all follow a system.';

export const CRITIQUES = [
  {
    id: 'optical-play',
    principle: 'Optical centring',
    explain:
      'A triangle’s visual weight sits on its flat side, so a play icon centred by its bounding box looks pushed to the left. Designers nudge it right until it looks centred.',
    render: (good) => (
      <svg width="120" height="120" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill={BRAND} />
        <path d={good ? 'M41 32 L41 68 L72 50 Z' : 'M35 32 L35 68 L66 50 Z'} fill="#fff" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'nested-radius',
    principle: 'Concentric corner radii',
    explain: 'When a rounded shape sits inside another, the inner radius should be the outer radius minus the padding. Equal radii make the gap pinch at the corners.',
    render: (good) => (
      <div style={{ background: '#f3f4f6', borderRadius: 22, padding: 10, width: 200 }}>
        <div style={{ height: 110, borderRadius: good ? 12 : 22, background: 'linear-gradient(135deg,#818cf8,#c084fc)' }} />
        <div style={{ padding: '10px 6px 4px', fontSize: 13, fontWeight: 600, color: INK }}>Weekend in Lisbon</div>
      </div>
    ),
  },
  {
    id: 'proximity',
    principle: 'Proximity',
    explain: 'A label should sit closer to its own field than to the field above. With equal spacing, it is unclear which input each label belongs to.',
    render: (good) => (
      <Card>
        <div style={{ display: 'grid', gap: good ? 18 : 10 }}>
          <Field label="First name" value="Ada" gap={good ? 5 : 10} />
          <Field label="Last name" value="Lovelace" gap={good ? 5 : 10} />
        </div>
      </Card>
    ),
  },
  {
    id: 'contrast',
    principle: 'Text contrast',
    explain: 'Body text needs at least 4.5:1 contrast with its background (WCAG AA). Pale grey text looks refined in a mock-up but is hard to read for many people, and outdoors.',
    render: (good) => (
      <Card>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Release notes</div>
        <p style={{ fontSize: 12.5, lineHeight: 1.55, color: good ? '#4b5563' : '#b8bcc4', margin: 0 }}>{lorem}</p>
      </Card>
    ),
  },
  {
    id: 'hierarchy-buttons',
    principle: 'One primary action',
    explain: 'Give a view a single primary button. When Cancel and Delete look equally important, people have to read both, and the destructive choice should be clearly marked.',
    render: (good) => (
      <Card>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Delete project?</div>
        <p style={{ fontSize: 12, color: MUTED, margin: '0 0 14px' }}>This removes 24 files for everyone.</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn kind={good ? 'secondary' : 'primary'}>Cancel</Btn>
          <Btn kind={good ? 'danger' : 'primary'}>Delete</Btn>
        </div>
      </Card>
    ),
  },
  {
    id: 'alignment',
    principle: 'Shared edges',
    explain: 'Elements that belong together should share an alignment edge. A button a few pixels off the text edge looks like a mistake, not a choice.',
    render: (good) => (
      <Card>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: '#e0e7ff', marginBottom: 10 }} />
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Invite your team</div>
        <p style={{ fontSize: 12, color: MUTED, margin: '0 0 12px', paddingLeft: good ? 0 : 3 }}>Projects go faster together.</p>
        <Btn style={{ marginLeft: good ? 0 : 9 }}>Send invites</Btn>
      </Card>
    ),
  },
  {
    id: 'caps-tracking',
    principle: 'Tracking for capitals',
    explain: 'Small all-caps text needs extra letter spacing (around +5 to +10%). Capitals are designed to sit next to lowercase letters; on their own they crowd together.',
    render: (good) => (
      <Card>
        <div style={{ fontSize: 11, fontWeight: 700, color: BRAND, letterSpacing: good ? '0.1em' : '-0.01em', marginBottom: 6 }}>NEW THIS WEEK</div>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Autumn collection</div>
        <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Forty new pieces, made to last.</p>
      </Card>
    ),
  },
  {
    id: 'type-hierarchy',
    principle: 'Typographic hierarchy',
    explain: 'The reader should know what to read first. Size, weight and colour all separate a title from body text; using none of them flattens the card.',
    render: (good) => (
      <Card>
        <div style={{ fontSize: good ? 18 : 13, fontWeight: good ? 700 : 400, marginBottom: good ? 6 : 2, color: INK }}>Monthly report</div>
        <p style={{ fontSize: 13, color: good ? MUTED : INK, lineHeight: 1.5, margin: 0 }}>Revenue grew 12% while support tickets fell for the third month running.</p>
      </Card>
    ),
  },
  {
    id: 'line-height',
    principle: 'Line height',
    explain: 'Body text reads best with a line height of roughly 1.4–1.6× the font size. Tight leading makes lines blur together; the eye struggles to find the next line.',
    render: (good) => (
      <Card>
        <p style={{ fontSize: 12.5, lineHeight: good ? 1.55 : 1.05, color: '#374151', margin: 0 }}>
          {lorem} It also makes products easier to build and maintain.
        </p>
      </Card>
    ),
  },
  {
    id: 'spacing-scale',
    principle: 'Consistent spacing',
    explain: 'Repeated items should use the same spacing, taken from a scale (4, 8, 12, 16…). Random gaps make a list feel unstable even when nobody can say why.',
    render: (good) => {
      const gaps = good ? [12, 12, 12] : [7, 16, 10];
      const rows = ['Account', 'Notifications', 'Privacy', 'Billing'];
      return (
        <Card>
          {rows.map((r, i) => (
            <div key={r} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: i ? gaps[i - 1] : 0, paddingTop: i ? gaps[i - 1] : 0, borderTop: i ? `1px solid ${LINE}` : 'none' }}>
              <span>{r}</span>
              <span style={{ color: MUTED }}>›</span>
            </div>
          ))}
        </Card>
      );
    },
  },
  {
    id: 'icon-align',
    principle: 'Icon and text alignment',
    explain: 'Icons next to text should be centred on the text’s visual middle (between the baseline and cap height), not pinned to the top of the line box.',
    render: (good) => (
      <Card style={{ padding: 10 }}>
        {[
          ['home', 'Home'],
          ['search', 'Search'],
          ['bell', 'Alerts'],
          ['user', 'Profile'],
        ].map(([k, label]) => (
          <div key={k} style={{ display: 'flex', alignItems: good ? 'center' : 'flex-start', gap: 10, fontSize: 14, lineHeight: '24px', padding: '5px 6px' }}>
            <span style={{ display: 'flex', marginTop: good ? 0 : -1 }}>
              <Icon kind={k} />
            </span>
            {label}
          </div>
        ))}
      </Card>
    ),
  },
  {
    id: 'numbers',
    principle: 'Aligning numbers',
    explain: 'Right-align numbers in tables and use tabular (fixed-width) figures, so digits line up by place value and columns can be compared at a glance.',
    render: (good) => {
      const rows = [
        ['Design', '1,240.00'],
        ['Hosting', '89.50'],
        ['Licences', '312.75'],
        ['Total', '1,642.25'],
      ];
      return (
        <Card style={{ padding: 12 }}>
          {rows.map(([k, v], i) => (
            <div
              key={k}
              style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 4px', borderTop: i === 3 ? `1px solid ${INK}` : i ? `1px solid ${LINE}` : 'none', fontWeight: i === 3 ? 700 : 400 }}
            >
              <span>{k}</span>
              <span style={{ width: 80, textAlign: good ? 'right' : 'left', fontVariantNumeric: good ? 'tabular-nums' : 'proportional-nums' }}>${v}</span>
            </div>
          ))}
        </Card>
      );
    },
  },
  {
    id: 'error',
    principle: 'Helpful error states',
    explain: 'Never signal an error by colour alone (WCAG 1.4.1): add an icon and a message, and say how to fix it, right next to the field.',
    render: (good) => (
      <Card>
        <div style={{ display: 'grid', gap: 10 }}>
          <Field label="Email" value="ada@lovelace" gap={5} error good={good} />
          <Btn style={{ width: '100%' }}>Create account</Btn>
        </div>
      </Card>
    ),
  },
  {
    id: 'shadow',
    principle: 'Natural elevation',
    explain: 'Real light comes from above, so shadows fall downwards and soften with distance. Layer a small, tight shadow with a large, faint one instead of one dark blur.',
    render: (good) => (
      <div style={{ background: '#f3f4f6', padding: 22, borderRadius: 12 }}>
        <div
          style={{
            background: '#fff',
            borderRadius: 12,
            padding: 16,
            width: 170,
            boxShadow: good ? '0 1px 2px rgba(17,24,39,0.06), 0 8px 24px rgba(17,24,39,0.10)' : '0 0 14px rgba(0,0,0,0.55)',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>Storage</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: INK, margin: '4px 0' }}>68%</div>
          <div style={{ height: 6, borderRadius: 3, background: '#e5e7eb' }}>
            <div style={{ width: '68%', height: '100%', borderRadius: 3, background: BRAND }} />
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'touch',
    principle: 'Touch target size',
    explain: 'Fingers need targets of about 44×44 pt (Apple) or 48×48 dp (Android), with space between. Small, crowded icons cause mis-taps even when they look tidy.',
    render: (good) => (
      <Card style={{ width: 'auto', padding: good ? 6 : 8, display: 'flex', gap: good ? 4 : 2 }}>
        {['home', 'search', 'bell', 'user'].map((k) => (
          <span key={k} style={{ width: good ? 44 : 22, height: good ? 44 : 22, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, background: k === 'home' ? '#eef2ff' : 'transparent' }}>
            <Icon kind={k} size={good ? 20 : 16} color={k === 'home' ? BRAND : MUTED} />
          </span>
        ))}
      </Card>
    ),
  },
  {
    id: 'placeholder-label',
    principle: 'Labels, not placeholders',
    explain: 'Placeholder text disappears as soon as someone types, taking the instructions with it, and is usually too low-contrast. Keep a visible label above the field.',
    render: (good) => (
      <Card>
        <div style={{ display: 'grid', gap: 10 }}>
          {good ? (
            <>
              <Field label="Card number" value="1234 5678 9012 3456" gap={5} />
              <Field label="Expiry date" placeholder="MM/YY" gap={5} />
            </>
          ) : (
            <>
              <Field value="1234 5678 9012 3456" gap={0} />
              <Field placeholder="Expiry date (MM/YY)" gap={0} />
            </>
          )}
        </div>
      </Card>
    ),
  },
  {
    id: 'centred-text',
    principle: 'Alignment of long text',
    explain: 'Centring works for a short headline, but paragraphs need a straight left edge. With centred text every line starts somewhere new and reading slows down.',
    render: (good) => (
      <Card>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6, textAlign: good ? 'left' : 'center' }}>Our approach</div>
        <p style={{ fontSize: 12, lineHeight: 1.55, color: '#374151', margin: 0, textAlign: good ? 'left' : 'center' }}>
          We start with research, test early sketches with real people and only then polish the details that matter.
        </p>
      </Card>
    ),
  },
  {
    id: 'overshoot',
    principle: 'Overshoot',
    explain: 'A circle the same height as a square looks smaller, because it fills less of the box. Round shapes are drawn slightly larger (overshoot) so they look the same size.',
    render: (good) => (
      <svg width="200" height="100" viewBox="0 0 200 100" aria-hidden="true">
        <rect x="22" y="26" width="48" height="48" fill={INK} />
        <circle cx="100" cy="50" r={good ? 26.5 : 24} fill={INK} />
        <path d={good ? 'M156 22.5 L183 77.5 L129 77.5 Z' : 'M156 26 L180 74 L132 74 Z'} fill={INK} />
        <line x1="10" x2="190" y1="74" y2="74" stroke="#f87171" strokeWidth="0.75" />
        <line x1="10" x2="190" y1="26" y2="26" stroke="#f87171" strokeWidth="0.75" />
      </svg>
    ),
  },
];
