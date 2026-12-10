import { useEffect, useState } from 'react';

export interface WatchlistItem {
  slug: string;
  mediaType: 'anime' | 'manga';
  title: string;
  poster: string;
  format?: string | null;
  year?: number | null;
  score?: string | null;
  addedAt: number;
}

export interface HistoryItem {
  slug: string;
  mediaType: 'anime' | 'manga';
  title: string;
  poster: string;
  backdrop?: string;
  episode?: number;
  language?: 'sub' | 'dub';
  updatedAt: number;
}

const WATCHLIST_KEY = 'oa_watchlist_v1';
const HISTORY_KEY = 'oa_history_v1';
const STORAGE_EVENT = 'oa-storage-update';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getWatchlist(): WatchlistItem[] {
  return readJson<WatchlistItem[]>(WATCHLIST_KEY, []);
}

export function isInWatchlist(slug: string, mediaType: 'anime' | 'manga'): boolean {
  return getWatchlist().some((x) => x.slug === slug && x.mediaType === mediaType);
}

export function toggleWatchlistItem(item: Omit<WatchlistItem, 'addedAt'>): boolean {
  const list = getWatchlist();
  const idx = list.findIndex((x) => x.slug === item.slug && x.mediaType === item.mediaType);
  if (idx >= 0) {
    list.splice(idx, 1);
    writeJson(WATCHLIST_KEY, list);
    return false;
  }
  const next: WatchlistItem[] = [{ ...item, addedAt: Date.now() }, ...list].slice(0, 150);
  writeJson(WATCHLIST_KEY, next);
  return true;
}

export function removeWatchlistItem(slug: string, mediaType: 'anime' | 'manga') {
  const list = getWatchlist().filter((x) => !(x.slug === slug && x.mediaType === mediaType));
  writeJson(WATCHLIST_KEY, list);
}

export function clearWatchlist() {
  writeJson(WATCHLIST_KEY, []);
}

export function getHistory(): HistoryItem[] {
  return readJson<HistoryItem[]>(HISTORY_KEY, []);
}

export function recordHistory(item: Omit<HistoryItem, 'updatedAt'>) {
  const list = getHistory().filter(
    (x) => !(x.slug === item.slug && x.mediaType === item.mediaType)
  );
  const next: HistoryItem[] = [{ ...item, updatedAt: Date.now() }, ...list].slice(0, 30);
  writeJson(HISTORY_KEY, next);
}

export function removeHistoryItem(slug: string, mediaType: 'anime' | 'manga') {
  const list = getHistory().filter((x) => !(x.slug === slug && x.mediaType === mediaType));
  writeJson(HISTORY_KEY, list);
}

export function clearHistory() {
  writeJson(HISTORY_KEY, []);
}

export function useBrowserLibrary() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => getWatchlist());
  const [history, setHistory] = useState<HistoryItem[]>(() => getHistory());

  useEffect(() => {
    const sync = () => {
      setWatchlist(getWatchlist());
      setHistory(getHistory());
    };
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { watchlist, history };
}
