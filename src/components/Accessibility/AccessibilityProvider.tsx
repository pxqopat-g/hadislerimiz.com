import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type FontScale = 'normal' | 'large' | 'xlarge';

export interface AccessibilitySettings {
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  darkMode: boolean;
}

const STORAGE_KEY = 'hadislerimiz-a11y';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontScale: 'normal',
  highContrast: false,
  reduceMotion: false,
  darkMode: false,
};

function prefersDarkScheme(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS, darkMode: prefersDarkScheme() };
    }
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    return {
      fontScale: parsed.fontScale ?? DEFAULT_SETTINGS.fontScale,
      highContrast: parsed.highContrast ?? DEFAULT_SETTINGS.highContrast,
      reduceMotion: parsed.reduceMotion ?? DEFAULT_SETTINGS.reduceMotion,
      darkMode: parsed.darkMode ?? DEFAULT_SETTINGS.darkMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function applyToDocument(settings: AccessibilitySettings) {
  const html = document.documentElement;
  html.dataset.fontScale = settings.fontScale;
  html.dataset.highContrast = settings.highContrast ? 'true' : 'false';
  html.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  html.dataset.theme = settings.darkMode ? 'dark' : 'light';
}

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  setFontScale: (scale: FontScale) => void;
  toggleHighContrast: () => void;
  toggleReduceMotion: () => void;
  toggleDarkMode: () => void;
  resetSettings: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => loadSettings());

  useEffect(() => {
    applyToDocument(settings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches && !localStorage.getItem(STORAGE_KEY)) {
      setSettings((s) => ({ ...s, reduceMotion: true }));
    }
  }, []);

  const update = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo(
    () => ({
      settings,
      setFontScale: (fontScale: FontScale) => update({ fontScale }),
      toggleHighContrast: () => update({ highContrast: !settings.highContrast }),
      toggleReduceMotion: () => update({ reduceMotion: !settings.reduceMotion }),
      toggleDarkMode: () => update({ darkMode: !settings.darkMode }),
      resetSettings: () => setSettings({ ...DEFAULT_SETTINGS, darkMode: prefersDarkScheme() }),
    }),
    [settings, update]
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
