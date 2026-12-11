// True when the visitor has asked their OS/browser for less motion.
// CSS handles animations (see the reduced-motion block in index.css); this is
// for motion started from JavaScript, such as smooth scrolling.
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
