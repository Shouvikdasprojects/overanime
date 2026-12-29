const RESUME_KEY = 'oa_resume_v1';
const MAX_ENTRIES = 200;

interface ResumeEntry {
  seconds: number;
  duration?: number;
  updatedAt: number;
}

type ResumeMap = Record<string, ResumeEntry>;

function makeKey(mediaId: number, episode: number): string {
  return `${mediaId}:${Math.max(1, Math.floor(episode))}`;
}

function readMap(): ResumeMap {
  try {
    const raw = localStorage.getItem(RESUME_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ResumeMap) : {};
  } catch {
    return {};
  }
}

function writeMap(map: ResumeMap) {
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_ENTRIES) {
      keys
        .sort((a, b) => (map[a]?.updatedAt ?? 0) - (map[b]?.updatedAt ?? 0))
        .slice(0, keys.length - MAX_ENTRIES)
        .forEach((k) => delete map[k]);
    }
    localStorage.setItem(RESUME_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getResumeSeconds(mediaId: number, episode: number): number {
  const entry = readMap()[makeKey(mediaId, episode)];
  if (!entry || typeof entry.seconds !== 'number' || entry.seconds < 5) return 0;
  if (entry.duration && entry.duration > 0 && entry.seconds / entry.duration >= 0.95) {
    return 0;
  }
  return Math.floor(entry.seconds);
}

export function saveResumeSeconds(
  mediaId: number,
  episode: number,
  seconds: number,
  duration?: number
) {
  if (!Number.isFinite(seconds) || seconds < 3) return;
  const key = makeKey(mediaId, episode);
  const map = readMap();
  if (duration && Number.isFinite(duration) && duration > 0 && seconds / duration >= 0.95) {
    delete map[key];
    writeMap(map);
    return;
  }
  map[key] = {
    seconds: Math.floor(seconds),
    duration: duration && Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : undefined,
    updatedAt: Date.now(),
  };
  writeMap(map);
}

export function clearResumeSeconds(mediaId: number, episode: number) {
  const key = makeKey(mediaId, episode);
  const map = readMap();
  if (key in map) {
    delete map[key];
    writeMap(map);
  }
}

export function formatResumeTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}
