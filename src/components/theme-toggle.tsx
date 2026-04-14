"use client";

import React from 'react';
import { getCurrentUiLanguage, getLocalizedHeaderCopy } from '../lib/i18n';

type ThemeMode = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'themeMode';
const THEME_CYCLE: ThemeMode[] = ['auto', 'light', 'dark'];

function getNextTheme(mode: ThemeMode): ThemeMode {
  const currentIndex = THEME_CYCLE.indexOf(mode);
  const nextIndex = (currentIndex + 1) % THEME_CYCLE.length;
  return THEME_CYCLE[nextIndex];
}

function applyTheme(mode: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', mode);
}

const ThemeToggle: React.FC = () => {
  const [mode, setMode] = React.useState<ThemeMode>('auto');
  const [language, setLanguage] = React.useState('en');

  React.useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    const initialMode: ThemeMode = stored === 'light' || stored === 'dark' || stored === 'auto' ? stored : 'auto';
    setMode(initialMode);
    applyTheme(initialMode);

    const syncLanguage = () => {
      setLanguage(getCurrentUiLanguage());
    };

    syncLanguage();
    window.addEventListener('languagePreferenceChanged', syncLanguage);

    return () => {
      window.removeEventListener('languagePreferenceChanged', syncLanguage);
    };
  }, []);

  const setTheme = (nextMode: ThemeMode) => {
    setMode(nextMode);
    localStorage.setItem(STORAGE_KEY, nextMode);
    applyTheme(nextMode);
  };

  const copy = getLocalizedHeaderCopy(language);
  const currentLabel = mode === 'auto' ? copy.autoLabel : mode === 'light' ? copy.lightLabel : copy.darkLabel;
  const currentIcon = mode === 'auto' ? '◌' : mode === 'light' ? '◐' : '◉';

  const handleToggle = () => {
    setTheme(getNextTheme(mode));
  };

  return (
    <button
      className="theme-toggle-compact"
      onClick={handleToggle}
      type="button"
      aria-label={`${copy.themeLabel}: ${currentLabel}`}
      title={`${copy.themeLabel}: ${currentLabel}`}
    >
      <span className="theme-toggle-icon" aria-hidden="true">{currentIcon}</span>
      <span className="control-copy">
        <span className="control-kicker">{copy.themeLabel}</span>
        <span className="theme-toggle-label">{currentLabel}</span>
      </span>
    </button>
  );
};

export default ThemeToggle;
