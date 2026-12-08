import { useEffect, useRef } from 'react';
import { useIsTouch } from './hooks';

/**
 * Fixed-resolution canvas that scales to its container and runs a
 * requestAnimationFrame loop. onFrame(ctx, dt, seconds) draws in logical pixels.
 */
export const GameCanvas = ({ width, height, onFrame, onPointer, children, maxWidth }) => {
  const canvasRef = useRef(null);
  const handlers = useRef({ onFrame, onPointer });

  useEffect(() => {
    handlers.current = { onFrame, onPointer };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      handlers.current.onFrame?.(ctx, dt, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  const pointer = (type) => (e) => {
    const fn = handlers.current.onPointer;
    if (!fn) return;
    const r = canvasRef.current.getBoundingClientRect();
    fn(type, ((e.clientX - r.left) / r.width) * width, ((e.clientY - r.top) / r.height) * height, e);
  };

  return (
    <div className="relative w-full mx-auto" style={{ maxWidth: maxWidth ?? width }}>
      <canvas
        ref={canvasRef}
        className="block w-full h-auto rounded-lg touch-none select-none"
        style={{ aspectRatio: `${width} / ${height}` }}
        onPointerDown={pointer('down')}
        onPointerMove={pointer('move')}
        onPointerUp={pointer('up')}
      />
      {children}
    </div>
  );
};

/** Dark panel laid over a canvas for start / game-over screens. */
export const Overlay = ({ title, subtitle, children }) => (
  <div
    className="absolute inset-0 flex items-center justify-center rounded-lg p-4 overflow-y-auto"
    style={{ background: 'rgba(6, 10, 24, 0.82)', color: '#fff' }}
  >
    <div className="text-center max-w-md">
      {title && <p className="text-2xl md:text-3xl font-bold mb-2">{title}</p>}
      {subtitle && (
        <p className="mb-5 text-sm md:text-base" style={{ color: 'rgba(255,255,255,0.75)' }}>
          {subtitle}
        </p>
      )}
      {children}
    </div>
  </div>
);

export const OverlayButton = ({ onClick, children, secondary = false, active = false }) => (
  <button
    type="button"
    onClick={(e) => {
      e.currentTarget.blur();
      onClick();
    }}
    className={secondary ? 'px-4 py-2 rounded-lg font-medium border transition-colors' : 'btn-primary'}
    style={
      secondary
        ? {
            borderColor: active ? '#135bec' : 'rgba(255,255,255,0.3)',
            background: active ? 'rgba(19,91,236,0.35)' : 'transparent',
            color: '#fff',
          }
        : undefined
    }
  >
    {children}
  </button>
);

export const StatBar = ({ stats, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {stats.map(([label, value]) => (
        <span key={label} className="text-gray-400">
          {label}: <strong className="text-white">{value}</strong>
        </span>
      ))}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const Pill = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
      active ? 'bg-primary' : 'bg-dark-bg border border-dark-border text-gray-300 hover:border-primary'
    }`}
    style={active ? { color: '#fff' } : undefined}
  >
    {children}
  </button>
);

const TouchButton = ({ input, code, label }) => {
  const release = () => input.release(code);
  return (
    <button
      type="button"
      aria-label={typeof label === 'string' ? label : code}
      onPointerDown={(e) => {
        e.preventDefault();
        input.press(code);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      className="h-14 min-w-14 px-3 rounded-xl bg-dark-bg border border-dark-border font-semibold text-sm select-none touch-none active:border-primary"
    >
      {label}
    </button>
  );
};

/** On-screen buttons, shown only on touch devices. */
export const TouchControls = ({ input, dpad = false, left = [], right = [] }) => {
  const touch = useIsTouch();
  if (!touch) return null;
  return (
    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 select-none">
      {dpad ? (
        <div className="grid grid-cols-3 gap-1.5">
          <span />
          <TouchButton input={input} code="ArrowUp" label="▲" />
          <span />
          <TouchButton input={input} code="ArrowLeft" label="◀" />
          <TouchButton input={input} code="ArrowDown" label="▼" />
          <TouchButton input={input} code="ArrowRight" label="▶" />
        </div>
      ) : (
        <div className="flex gap-2">
          {left.map((b) => (
            <TouchButton key={b.code} input={input} {...b} />
          ))}
        </div>
      )}
      <div className="flex gap-2 ml-auto">
        {right.map((b) => (
          <TouchButton key={b.code} input={input} {...b} />
        ))}
      </div>
    </div>
  );
};
