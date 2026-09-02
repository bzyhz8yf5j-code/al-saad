'use client';

import { useEffect, useState } from 'react';

type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'al-saad-theme';
const MODES: ThemeMode[] = ['system', 'light', 'dark'];

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode;
}

function applyTheme(mode: ThemeMode) {
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  root.dataset.saadTheme = resolved;
  root.dataset.theme = resolved;
  root.dataset.saadThemeMode = mode;
  root.style.colorScheme = resolved;
}

const MODE_COPY: Record<ThemeMode, { label: string; icon: string; next: string }> = {
  system: { label: 'تلقائي', icon: '◐', next: 'الوضع الفاتح' },
  light: { label: 'فاتح', icon: '☀', next: 'الوضع الداكن' },
  dark: { label: 'داكن', icon: '☾', next: 'الوضع التلقائي' },
};

export function SaadThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>('system');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const initialMode = isThemeMode(stored) ? stored : 'system';
    applyTheme(initialMode);

    if (initialMode !== 'system') {
      queueMicrotask(() => setMode(initialMode));
    }
  }, []);

  useEffect(() => {
    if (mode !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => applyTheme('system');
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [mode]);

  function cycleTheme() {
    const currentIndex = MODES.indexOf(mode);
    const nextMode = MODES[(currentIndex + 1) % MODES.length];
    window.localStorage.setItem(STORAGE_KEY, nextMode);
    setMode(nextMode);
    applyTheme(nextMode);
  }

  const copy = MODE_COPY[mode];

  return (
    <button
      type="button"
      className={`saad-theme-toggle${compact ? ' saad-theme-toggle--compact' : ''}`}
      onClick={cycleTheme}
      aria-label={`المظهر الحالي: ${copy.label}. اضغط للتبديل إلى ${copy.next}`}
      title={`المظهر: ${copy.label}`}
    >
      <span className="saad-theme-toggle__icon" aria-hidden="true">
        {copy.icon}
      </span>
      <span className="saad-theme-toggle__label">{copy.label}</span>
    </button>
  );
}
