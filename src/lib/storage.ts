import { useEffect, useState } from 'react';
import { getCurrentUser } from './auth';

export type WatchStatus = 'watching' | 'plan' | 'completed' | 'on_hold' | 'dropped';

export interface WatchlistItem {
  id: number;
  mediaType: 'anime' | 'manga';
  title: string;
  poster: string;
  format?: string | null;
  year?: number | null;
  score?: string | null;
  status: WatchStatus;
  progress: number;
  totalUnits?: number | null;
  favorite?: boolean;
  addedAt: number;
  updatedAt: number;
}

export interface HistoryItem {
  id: number;
  mediaType: 'anime' | 'manga';
  title: string;
  poster: string;
  backdrop?: string;
  episode?: number;
  language?: 'sub' | 'dub';
  updatedAt: number;
}

const WATCHLIST_BASE_KEY = 'oa_watchlist_v2';
const HISTORY_BASE_KEY = 'oa_history_v2';
const STORAGE_EVENT = 'oa-storage-update';

function scopedKey(base: string): string {
  const user = getCurrentUser();
  return user ? `${base}_${user.id}` : `${base}_guest`;
}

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
  return readJson<WatchlistItem[]>(scopedKey(WATCHLIST_BASE_KEY), []);
}

export function getWatchlistEntry(id: number, mediaType: 'anime' | 'manga'): WatchlistItem | undefined {
  return getWatchlist().find((x) => x.id === id && x.mediaType === mediaType);
}

export function isInWatchlist(id: number, mediaType: 'anime' | 'manga'): boolean {
  return Boolean(getWatchlistEntry(id, mediaType));
}

export function toggleWatchlistItem(
  item: Omit<WatchlistItem, 'addedAt' | 'updatedAt' | 'status' | 'progress'> & {
    status?: WatchStatus;
    progress?: number;
  }
): boolean {
  const list = getWatchlist();
  const idx = list.findIndex((x) => x.id === item.id && x.mediaType === item.mediaType);
  if (idx >= 0) {
    list.splice(idx, 1);
    writeJson(scopedKey(WATCHLIST_BASE_KEY), list);
    return false;
  }
  const now = Date.now();
  const next: WatchlistItem[] = [
    {
      ...item,
      status: item.status ?? 'plan',
      progress: item.progress ?? 0,
      favorite: false,
      addedAt: now,
      updatedAt: now,
    },
    ...list,
  ].slice(0, 250);
  writeJson(scopedKey(WATCHLIST_BASE_KEY), next);
  return true;
}

export function upsertWatchlistItem(
  item: Omit<WatchlistItem, 'addedAt' | 'updatedAt'> & { addedAt?: number }
) {
  const list = getWatchlist();
  const idx = list.findIndex((x) => x.id === item.id && x.mediaType === item.mediaType);
  const now = Date.now();
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...item, updatedAt: now };
    writeJson(scopedKey(WATCHLIST_BASE_KEY), [...list]);
  } else {
    const next: WatchlistItem[] = [
      { ...item, addedAt: item.addedAt ?? now, updatedAt: now },
      ...list,
    ].slice(0, 250);
    writeJson(scopedKey(WATCHLIST_BASE_KEY), next);
  }
}

export function toggleFavoriteItem(
  item: Omit<WatchlistItem, 'addedAt' | 'updatedAt' | 'status' | 'progress'>
): boolean {
  const existing = getWatchlistEntry(item.id, item.mediaType);
  if (existing) {
    const nextFav = !existing.favorite;
    upsertWatchlistItem({ ...existing, favorite: nextFav });
    return nextFav;
  }
  upsertWatchlistItem({
    ...item,
    status: 'plan',
    progress: 0,
    favorite: true,
  });
  return true;
}

export function removeWatchlistItem(id: number, mediaType: 'anime' | 'manga') {
  const list = getWatchlist().filter((x) => !(x.id === id && x.mediaType === mediaType));
  writeJson(scopedKey(WATCHLIST_BASE_KEY), list);
}

export function clearWatchlist() {
  writeJson(scopedKey(WATCHLIST_BASE_KEY), []);
}

export function getHistory(): HistoryItem[] {
  return readJson<HistoryItem[]>(scopedKey(HISTORY_BASE_KEY), []);
}

export function recordHistory(item: Omit<HistoryItem, 'updatedAt'>) {
  const list = getHistory().filter((x) => !(x.id === item.id && x.mediaType === item.mediaType));
  const next: HistoryItem[] = [{ ...item, updatedAt: Date.now() }, ...list].slice(0, 40);
  writeJson(scopedKey(HISTORY_BASE_KEY), next);
}

export function removeHistoryItem(id: number, mediaType: 'anime' | 'manga') {
  const list = getHistory().filter((x) => !(x.id === id && x.mediaType === mediaType));
  writeJson(scopedKey(HISTORY_BASE_KEY), list);
}

export function clearHistory() {
  writeJson(scopedKey(HISTORY_BASE_KEY), []);
}

export function exportLibraryBackup(): string {
  const user = getCurrentUser();
  return JSON.stringify(
    {
      app: 'OverAnime',
      version: 2,
      exportedAt: new Date().toISOString(),
      profileName: user?.name ?? 'Guest',
      watchlist: getWatchlist(),
      history: getHistory(),
    },
    null,
    2
  );
}

export function importLibraryBackup(rawJson: string): { ok: true; count: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON backup file.' };
    }
    const wl = Array.isArray(parsed.watchlist) ? (parsed.watchlist as WatchlistItem[]) : [];
    const hi = Array.isArray(parsed.history) ? (parsed.history as HistoryItem[]) : [];
    writeJson(scopedKey(WATCHLIST_BASE_KEY), wl);
    writeJson(scopedKey(HISTORY_BASE_KEY), hi);
    return { ok: true, count: wl.length };
  } catch {
    return { ok: false, error: 'Could not parse backup JSON.' };
  }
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
    window.addEventListener('oa-auth-update', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener('oa-auth-update', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { watchlist, history };
}
