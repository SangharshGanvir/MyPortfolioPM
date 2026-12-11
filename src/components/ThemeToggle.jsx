import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

const LIGHT_QUERY = '(prefers-color-scheme: light)';

const savedTheme = () => {
  try {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
};

const systemTheme = () =>
  window.matchMedia?.(LIGHT_QUERY).matches ? 'light' : 'dark';

// First visit follows the operating system's light/dark setting. Once the
// visitor uses the toggle, their choice is saved and wins from then on.
// The inline script in index.html applies the same rule before React loads,
// so the page never flashes the wrong theme.
const ThemeToggle = () => {
  const [theme, setTheme] = useState(() => savedTheme() || systemTheme());

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', theme === 'light');
  }, [theme]);

  // Follow live system changes until the visitor picks a theme themselves.
  useEffect(() => {
    const query = window.matchMedia?.(LIGHT_QUERY);
    if (!query) return undefined;
    const onChange = (event) => {
      if (!savedTheme()) setTheme(event.matches ? 'light' : 'dark');
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be blocked (private mode); the toggle still works for this visit.
    }
    setTheme(next);
  };

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-dark-card border border-dark-border hover:border-primary transition-all duration-200"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <Sun size={20} className="text-yellow-400" />
      ) : (
        <Moon size={20} className="text-gray-700" />
      )}
    </button>
  );
};

export default ThemeToggle;
