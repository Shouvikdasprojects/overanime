import { useEffect, useState } from 'react';

export type TitleLang = 'english' | 'romaji';

const PREFS_KEY = 'oa_prefs_v1';
const PREFS_EVENT = 'oa-prefs-update';

interface Prefs {
  titleLang: TitleLang;
}

const DEFAULT_PREFS: Prefs = {
  titleLang: 'english',
};

export function getPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      titleLang: parsed.titleLang === 'romaji' ? 'romaji' : 'english',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function setTitleLang(lang: TitleLang) {
  try {
    const next: Prefs = { ...getPrefs(), titleLang: lang };
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PREFS_EVENT));
  } catch {
    // ignore
  }
}

export function toggleTitleLang(): TitleLang {
  const next: TitleLang = getPrefs().titleLang === 'english' ? 'romaji' : 'english';
  setTitleLang(next);
  return next;
}

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(() => getPrefs());

  useEffect(() => {
    const sync = () => setPrefs(getPrefs());
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { ...prefs, setTitleLang, toggleTitleLang };
}
