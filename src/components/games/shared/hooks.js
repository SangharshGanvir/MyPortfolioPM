import { useCallback, useEffect, useState } from 'react';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

function createInput() {
  const down = new Set();
  const pressed = new Set();
  return {
    // Key currently held
    isDown: (...codes) => codes.some((c) => down.has(c)),
    // Key pressed since the last frame (each press is reported once)
    consume: (...codes) => codes.reduce((hit, c) => pressed.delete(c) || hit, false),
    press: (code) => {
      if (!down.has(code)) pressed.add(code);
      down.add(code);
    },
    release: (code) => {
      down.delete(code);
    },
    endFrame: () => pressed.clear(),
    clear: () => {
      down.clear();
      pressed.clear();
    },
  };
}

/** Keyboard (and on-screen touch button) state for real-time games. */
export function useGameInput() {
  const [input] = useState(createInput);

  useEffect(() => {
    const onDown = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (SCROLL_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) input.press(e.code);
    };
    const onUp = (e) => input.release(e.code);
    const onBlur = () => input.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      input.clear();
    };
  }, [input]);

  return input;
}

/** Best score persisted in localStorage. */
export function useBest(key, { lowerIsBetter = false } = {}) {
  const [best, setBest] = useState(() => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? null : Number(v);
    } catch {
      return null;
    }
  });

  const submit = useCallback(
    (score) => {
      setBest((prev) => {
        const better = prev === null || (lowerIsBetter ? score < prev : score > prev);
        if (!better) return prev;
        try {
          localStorage.setItem(key, String(score));
        } catch {
          /* storage unavailable */
        }
        return score;
      });
    },
    [key, lowerIsBetter],
  );

  return [best, submit];
}

/** True on touch-first devices (phones, tablets). */
export function useIsTouch() {
  const [touch] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
  );
  return touch;
}
