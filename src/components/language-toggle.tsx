"use client";

import React from 'react';
import {
  LANGUAGE_STORAGE_KEY,
  getCurrentUiLanguage,
  getLocalizedHeaderCopy,
  getLocalizedLanguageOptions,
  getStoredLanguagePreference,
  type LanguagePreference,
} from '../lib/i18n';

const LanguageToggle: React.FC = () => {
  const [language, setLanguage] = React.useState<LanguagePreference>('auto');
  const [displayLanguage, setDisplayLanguage] = React.useState('en');
  const [isOpen, setIsOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const preferred = getStoredLanguagePreference();
    setLanguage(preferred);
    setDisplayLanguage(getCurrentUiLanguage());
  }, []);

  const applyLanguage = React.useCallback((nextLanguage: LanguagePreference) => {
    setLanguage(nextLanguage);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    setDisplayLanguage(nextLanguage === 'auto' ? getCurrentUiLanguage() : nextLanguage);
    window.dispatchEvent(new CustomEvent('languagePreferenceChanged', { detail: nextLanguage }));
  }, []);

  React.useEffect(() => {
    const syncLanguage = () => {
      setDisplayLanguage(getCurrentUiLanguage());
      setLanguage(getStoredLanguagePreference());
    };

    window.addEventListener('languagePreferenceChanged', syncLanguage);

    return () => {
      window.removeEventListener('languagePreferenceChanged', syncLanguage);
    };
  }, []);

  React.useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const copy = getLocalizedHeaderCopy(displayLanguage);
  const options = getLocalizedLanguageOptions(displayLanguage);
  const currentOptionLabel = options.find((option) => option.value === language)?.label ?? copy.autoLabel;

  return (
    <div className={`language-toggle${isOpen ? ' is-open' : ''}`} ref={rootRef}>
      <span className="language-icon" aria-hidden="true">A</span>
      <span className="language-label">{copy.languageLabel}</span>
      <div className="language-select-shell">
        <button
          type="button"
          className="language-trigger"
          aria-label={copy.languageAria}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((value) => !value)}
        >
          <span className="control-copy">
            <span className="control-kicker">{copy.languageLabel}</span>
            <span className="language-current-value">{currentOptionLabel}</span>
          </span>
          <span className="language-chevron" aria-hidden="true">▾</span>
        </button>
        {isOpen ? (
          <div className="language-menu" role="listbox" aria-label={copy.languageAria}>
            {options.map((option) => {
              const isSelected = option.value === language;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`language-option${isSelected ? ' is-selected' : ''}`}
                  onClick={() => {
                    applyLanguage(option.value);
                    setIsOpen(false);
                  }}
                >
                  <span className="language-option-label">{option.label}</span>
                  {isSelected ? <span className="language-option-check" aria-hidden="true">✓</span> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default LanguageToggle;
