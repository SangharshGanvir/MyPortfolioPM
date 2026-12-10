/** Plain-language verdict for a 0–100 round score. */
export const verdict = (s) => (s >= 95 ? 'Pixel perfect' : s >= 85 ? 'Excellent eye' : s >= 70 ? 'Good' : s >= 50 ? 'Close' : 'Way off');

/** Rounded mean, 0 for an empty list. */
export const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
