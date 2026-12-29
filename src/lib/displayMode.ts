import { useEffect, useState } from 'react';
import type { EmbedSource, EmbedTrack } from './embedAdapter';

const STORAGE_KEY = 'oa_display_cfg_v1';
const CHANGE_EVENT = 'oa:display-cfg-changed';

// SHA-256 hex digest of the access code
const KEY_HASH = '818b3099ee2077aabb5b22cca18b67949e5f70859616cc16df0ce8e64d69a2cc';

export interface DisplayModeState {
  unlocked: boolean;
  enabled: boolean;
  defaultTrack: EmbedTrack;
  defaultSource: EmbedSource;
  unlockedAt: number | null;
}

const DEFAULT_STATE: DisplayModeState = {
  unlocked: false,
  enabled: false,
  defaultTrack: 'sub',
  defaultSource: 'anilist',
  unlockedAt: null,
};

function readState(): DisplayModeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<DisplayModeState>;
    const track: EmbedTrack =
      parsed.defaultTrack === 'dub' || parsed.defaultTrack === 'hsub'
        ? parsed.defaultTrack
        : 'sub';
    const source: EmbedSource = parsed.defaultSource === 'mal' ? 'mal' : 'anilist';
    return {
      unlocked: Boolean(parsed.unlocked),
      enabled: Boolean(parsed.enabled),
      defaultTrack: track,
      defaultSource: source,
      unlockedAt: typeof parsed.unlockedAt === 'number' ? parsed.unlockedAt : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeState(next: DisplayModeState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getDisplayMode(): DisplayModeState {
  return readState();
}

export async function verifyDisplayKey(code: string): Promise<boolean> {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const hash = await sha256Hex(trimmed);
  return hash === KEY_HASH;
}

export function unlockDisplayMode(enablePlayer = true): DisplayModeState {
  const current = readState();
  const next: DisplayModeState = {
    ...current,
    unlocked: true,
    enabled: enablePlayer,
    unlockedAt: Date.now(),
  };
  writeState(next);
  return next;
}

export function updateDisplayMode(patch: Partial<Omit<DisplayModeState, 'unlocked'>>) {
  const current = readState();
  const next: DisplayModeState = { ...current, ...patch };
  writeState(next);
  return next;
}

export function lockDisplayMode(keepPlayerEnabled = false) {
  const current = readState();
  const next: DisplayModeState = {
    ...current,
    unlocked: false,
    enabled: keepPlayerEnabled ? current.enabled : false,
    unlockedAt: keepPlayerEnabled ? current.unlockedAt : null,
  };
  writeState(next);
  return next;
}

export function useDisplayMode(): DisplayModeState {
  const [state, setState] = useState<DisplayModeState>(() => readState());

  useEffect(() => {
    const sync = () => setState(readState());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return state;
}
