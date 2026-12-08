'use client';

import { useSyncExternalStore } from 'react';

const themes = ['system', 'light', 'dark'] as const;
type Theme = (typeof themes)[number];

function isTheme(value: string | null | undefined): value is Theme {
  return value !== null && themes.some((theme) => theme === value);
}

function getThemeSnapshot(): Theme {
  const theme = document.documentElement.dataset.theme;
  return isTheme(theme) ? theme : 'system';
}

function subscribeToTheme(onChange: () => void) {
  window.addEventListener('jat-theme-change', onChange);
  return () => window.removeEventListener('jat-theme-change', onChange);
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, () => 'system');

  function cycleTheme() {
    const current = document.documentElement.dataset.theme;
    const currentTheme = isTheme(current) ? current : 'system';
    const nextTheme = themes[(themes.indexOf(currentTheme) + 1) % themes.length];

    document.documentElement.dataset.theme = nextTheme;
    window.dispatchEvent(new Event('jat-theme-change'));
    try {
      localStorage.setItem('jat-theme', nextTheme);
    } catch {
      // Keep the in-page selection if browser storage is unavailable.
    }
  }

  return (
    <button
      aria-label={`Theme preference: ${theme}. Activate to change theme.`}
      className="theme-button"
      onClick={cycleTheme}
      type="button"
    >
      Theme: {theme[0].toUpperCase() + theme.slice(1)}
    </button>
  );
}
