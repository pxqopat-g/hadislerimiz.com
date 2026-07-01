import React, { useState, useRef, useEffect } from 'react';
import { Accessibility, Type, Contrast, RotateCcw, X, Moon, Sun, Palette } from 'lucide-react';
import { useAccessibility, type FontScale, type SiteTheme } from './AccessibilityProvider';

const FONT_OPTIONS: { value: FontScale; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Büyük' },
  { value: 'xlarge', label: 'Çok Büyük' },
];

const THEME_OPTIONS: { value: SiteTheme; label: string }[] = [
  { value: 'classic', label: 'Klasik' },
  { value: 'islamic', label: 'İslami' },
];

export function AccessibilityToolbar() {
  const {
    settings,
    setFontScale,
    setSiteTheme,
    toggleHighContrast,
    toggleReduceMotion,
    toggleDarkMode,
    resetSettings,
  } = useAccessibility();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={panelRef} className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div
          role="dialog"
          aria-label="Erişilebilirlik ayarları"
          className="w-72 bg-white dark-panel rounded-xl shadow-xl border border-amber-100 p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">Erişilebilirlik</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
              aria-label="Paneli kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <fieldset>
            <legend className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Type className="w-4 h-4" aria-hidden="true" />
              Yazı Boyutu
            </legend>
            <div className="flex gap-1">
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFontScale(opt.value)}
                  aria-pressed={settings.fontScale === opt.value}
                  className={`flex-1 px-2 py-1.5 text-xs rounded-lg border transition-colors ${
                    settings.fontScale === opt.value
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-amber-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Palette className="w-4 h-4" aria-hidden="true" />
              Görünüm Teması
            </legend>
            <div className="flex gap-1">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSiteTheme(opt.value)}
                  aria-pressed={settings.siteTheme === opt.value}
                  className={`flex-1 px-2 py-1.5 text-xs rounded-lg border transition-colors ${
                    settings.siteTheme === opt.value
                      ? opt.value === 'islamic'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-amber-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="flex items-center gap-2 text-sm text-gray-700">
              {settings.darkMode ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
              Koyu Mod
            </span>
            <input
              type="checkbox"
              checked={settings.darkMode}
              onChange={toggleDarkMode}
              autoComplete="off"
              className="theme-checkbox h-4 w-4"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="flex items-center gap-2 text-sm text-gray-700">
              <Contrast className="w-4 h-4" aria-hidden="true" />
              Yüksek Kontrast
            </span>
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={toggleHighContrast}
              autoComplete="off"
              className="theme-checkbox h-4 w-4"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm text-gray-700">Hareketi Azalt</span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={toggleReduceMotion}
              autoComplete="off"
              className="theme-checkbox h-4 w-4"
            />
          </label>

          <button
            type="button"
            onClick={resetSettings}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Sıfırla
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Erişilebilirlik ayarları"
        className="w-12 h-12 rounded-full bg-amber-600 text-white shadow-lg hover:bg-amber-500 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2"
      >
        <Accessibility className="w-6 h-6" />
      </button>
    </div>
  );
}
