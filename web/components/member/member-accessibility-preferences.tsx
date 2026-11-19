'use client';

import { useEffect } from 'react';

export type SaadFontSize = 'small' | 'standard' | 'large';

const FONT_KEY = 'alSaadFontSize';
const MOTION_KEY = 'alSaadReduceMotion';

export function applySaadAccessibilityPreferences(
  fontSize: SaadFontSize,
  reduceMotion: boolean,
) {
  document.documentElement.dataset.saadFontSize = fontSize;
  document.documentElement.classList.toggle('saad-reduce-motion', reduceMotion);
}

export function saveSaadAccessibilityPreferences(
  fontSize: SaadFontSize,
  reduceMotion: boolean,
) {
  try {
    window.localStorage.setItem(FONT_KEY, fontSize);
    window.localStorage.setItem(MOTION_KEY, reduceMotion ? '1' : '0');
  } catch {
    // Storage restrictions must not prevent immediate accessibility changes.
    applySaadAccessibilityPreferences(fontSize, reduceMotion);
    return;
  }
  applySaadAccessibilityPreferences(fontSize, reduceMotion);
  window.dispatchEvent(new Event('saad-accessibility-change'));
}

function storedPreferences(): { fontSize: SaadFontSize; reduceMotion: boolean } {
  try {
    const storedFont = window.localStorage.getItem(FONT_KEY);
    const fontSize: SaadFontSize =
      storedFont === 'small' || storedFont === 'large' ? storedFont : 'standard';
    return {
      fontSize,
      reduceMotion: window.localStorage.getItem(MOTION_KEY) === '1',
    };
  } catch {
    return { fontSize: 'standard', reduceMotion: false };
  }
}

export function MemberAccessibilityPreferences() {
  useEffect(() => {
    const apply = () => {
      const value = storedPreferences();
      applySaadAccessibilityPreferences(value.fontSize, value.reduceMotion);
    };

    apply();
    window.addEventListener('storage', apply);
    window.addEventListener('saad-accessibility-change', apply);
    return () => {
      window.removeEventListener('storage', apply);
      window.removeEventListener('saad-accessibility-change', apply);
    };
  }, []);

  return null;
}
