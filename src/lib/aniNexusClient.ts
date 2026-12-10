import type {
  FranchiseDetail,
  FranchiseSummary,
  GenreTag,
  MangaChaptersResponse,
  MangaEntry,
  ScheduleItem,
  TrailerHighlight,
} from '../types/aninexus';

export const ANINEXUS_BASE_URL = 'https://ani-nexus.onrender.com/api/v1';
export const ANINEXUS_GATEWAY_URL = 'https://ani-nexus.onrender.com';
export const ANINEXUS_DOCS_URL = 'https://aninexus-api-website.pages.dev/';
export const RATE_LIMIT_MAX_PER_MIN = 90;

const CACHE_PREFIX = 'oa_api_cache_v1_';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  cachedAt: number;
}

export interface ApiRuntimeStats {
  requestsLastMinute: number;
  maxPerMinute: number;
  headerRemaining: number | null;
  headerLimit: number | null;
  cacheHits: number;
  networkCalls: number;
  lastError: string | null;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const requestTimestamps: number[] = [];

let headerRemaining: number | null = null;
let headerLimit: number | null = null;
let cacheHits = 0;
let networkCalls = 0;
let lastError: string | null = null;

function pruneTimestamps() {
  const cutoff = Date.now() - 60_000;
  while (requestTimestamps.length > 0 && requestTimestamps[0] < cutoff) {
    requestTimestamps.shift();
  }
}

export function getApiStats(): ApiRuntimeStats {
  pruneTimestamps();
  return {
    requestsLastMinute: requestTimestamps.length,
    maxPerMinute: RATE_LIMIT_MAX_PER_MIN,
    headerRemaining,
    headerLimit,
    cacheHits,
    networkCalls,
    lastError,
  };
}

export function clearApiCache() {
  memoryCache.clear();
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

function readCache<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (mem && mem.expiresAt > now) {
    cacheHits++;
    return mem.data;
  }

  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (parsed && parsed.expiresAt > now) {
      memoryCache.set(key, parsed);
      cacheHits++;
      return parsed.data;
    }
    localStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // ignore malformed cache
  }
  return null;
}

function writeCache<T>(key: string, data: T, ttlMs: number) {
  const entry: CacheEntry<T> = {
    data,
    cachedAt: Date.now(),
    expiresAt: Date.now() + ttlMs,
  };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // localStorage quota exceeded — evict oldest oa_api_cache entries
    try {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
      }
      keys.slice(0, Math.ceil(keys.length / 2)).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
    } catch {
      // ignore if still full
    }
  }
}

async function waitForRateLimitSlot() {
  pruneTimestamps();
  // Keep a small safety buffer (85/90) so we never trip 429 during normal browsing
  if (requestTimestamps.length >= RATE_LIMIT_MAX_PER_MIN - 5) {
    const oldest = requestTimestamps[0];
    const waitMs = Math.max(300, oldest + 60_200 - Date.now());
    await new Promise((r) => setTimeout(r, Math.min(waitMs, 4000)));
    pruneTimestamps();
  }
}

export async function apiFetch<T>(
  path: string,
  options: { ttlMs?: number; retries?: number; timeoutMs?: number } = {}
): Promise<T> {
  const ttlMs = options.ttlMs ?? 10 * 60_000;
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 25_000;

  const cached = readCache<T>(path);
  if (cached !== null) return cached;

  const existing = inFlightRequests.get(path) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = (async (): Promise<T> => {
    let attempt = 0;
    while (true) {
      await waitForRateLimitSlot();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        requestTimestamps.push(Date.now());
        networkCalls++;
        const url = path.startsWith('http') ? path : `${ANINEXUS_BASE_URL}${path}`;
        const res = await fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });

        const rem = res.headers.get('x-ratelimit-remaining') ?? res.headers.get('ratelimit-remaining');
        const lim = res.headers.get('x-ratelimit-limit') ?? res.headers.get('ratelimit-limit');
        if (rem !== null && !Number.isNaN(Number(rem))) headerRemaining = Number(rem);
        if (lim !== null && !Number.isNaN(Number(lim))) headerLimit = Number(lim);

        if (res.status === 429 && attempt < retries) {
          attempt++;
          const retryAfter = Number(res.headers.get('retry-after') || '2');
          await new Promise((r) => setTimeout(r, Math.min(retryAfter * 1000, 5000)));
          continue;
        }

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`AniNexus API ${res.status}: ${errText || res.statusText}`);
        }

        const json = await res.json();
        const payload = (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
        lastError = null;
        writeCache(path, payload, ttlMs);
        return payload;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        lastError = msg;
        if (attempt < retries && !msg.includes('404') && !msg.includes('410')) {
          attempt++;
          await new Promise((r) => setTimeout(r, 900 * attempt));
          continue;
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  })();

  inFlightRequests.set(path, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(path);
  }
}

// ---------- Normalization Helpers ----------

export function getDisplayTitle(titles?: {
  primary?: string;
  english?: string | null;
  romaji?: string | null;
  native?: string | null;
  userPreferred?: string;
}): string {
  if (!titles) return 'Untitled';
  return (
    titles.english ||
    titles.primary ||
    titles.romaji ||
    titles.userPreferred ||
    titles.native ||
    'Untitled'
  );
}

export function getBestScore(item: FranchiseSummary | MangaEntry): string | null {
  if ('scores' in item && item.scores) {
    const s = item.scores as NonNullable<FranchiseSummary['scores']> &
      NonNullable<MangaEntry['scores']>;
    const val =
      s.combinedAverage ??
      s.weightedAverage ??
      s.anilist?.score ??
      s.mal?.score ??
      s.dualCommunity?.primary;
    if (typeof val === 'number' && val > 0) {
      return val > 10 ? (val / 10).toFixed(1) : val.toFixed(1);
    }
  }
  if ('timeline' in item && Array.isArray(item.timeline) && item.timeline.length > 0) {
    const tScore = item.timeline[0]?.scores?.combinedAverage ?? item.timeline[0]?.scores?.anilist?.score;
    if (typeof tScore === 'number' && tScore > 0) {
      return tScore > 10 ? (tScore / 10).toFixed(1) : tScore.toFixed(1);
    }
  }
  return null;
}

export function getReleaseYear(item: FranchiseSummary): number | null {
  if (item.startDate) {
    const y = new Date(item.startDate).getFullYear();
    if (!Number.isNaN(y) && y > 1950) return y;
  }
  if (item.timeline && item.timeline.length > 0) {
    const y = item.timeline[0]?.year;
    if (typeof y === 'number') return y;
  }
  return null;
}

export function getPosterImage(images?: {
  poster?: string | null;
  cover?: string | null;
  backdrop?: string | null;
  banner?: string | null;
}): string {
  return (
    images?.poster ||
    images?.cover ||
    images?.backdrop ||
    images?.banner ||
    'https://placehold.co/400x600/0b0b11/7dd3fc?text=OverAnime'
  );
}

export function getBackdropImage(images?: {
  backdrop?: string | null;
  banner?: string | null;
  poster?: string | null;
  cover?: string | null;
}): string {
  return (
    images?.backdrop ||
    images?.banner ||
    images?.poster ||
    images?.cover ||
    'https://placehold.co/1280x720/050507/38bdf8?text=OverAnime'
  );
}

// ---------- High-Level API Methods ----------

export async function fetchTopAnime(
  type: 'trending' | 'popular' | 'rated' | 'airing' | 'upcoming' = 'trending',
  limit = 20,
  page = 1
) {
  return apiFetch<{
    collectionType: string;
    total: number;
    page: number;
    count: number;
    franchises: FranchiseSummary[];
  }>(`/top?type=${type}&isAdult=false&limit=${limit}&page=${page}`, { ttlMs: 10 * 60_000 });
}

export async function fetchSeasonalNow(limit = 20, page = 1) {
  return apiFetch<{
    season: string;
    year: number;
    total: number;
    page: number;
    franchises: FranchiseSummary[];
  }>(`/seasons/now?limit=${limit}&page=${page}`, { ttlMs: 15 * 60_000 });
}

export async function fetchSeriesDetail(slug: string) {
  return apiFetch<FranchiseDetail>(`/series/${encodeURIComponent(slug)}`, {
    ttlMs: 25 * 60_000,
  });
}

export async function fetchSeriesTimeline(slug: string) {
  return apiFetch<{
    franchise: string;
    slug: string;
    images: FranchiseDetail['images'];
    timeline: NonNullable<FranchiseDetail['timeline']>;
  }>(`/series/${encodeURIComponent(slug)}/timeline`, { ttlMs: 25 * 60_000 });
}

export async function fetchSeriesEpisodes(slug: string) {
  return apiFetch<{
    franchise: string;
    slug: string;
    totalEpisodes: number;
    episodes: NonNullable<NonNullable<FranchiseDetail['timeline']>[0]['episodes']>;
  }>(`/series/${encodeURIComponent(slug)}/episodes`, { ttlMs: 25 * 60_000 });
}

export async function fetchSeriesRecommendations(slug: string, limit = 16) {
  return apiFetch<{
    slug: string;
    recommendations: NonNullable<FranchiseDetail['recommendations']>;
  }>(`/series/${encodeURIComponent(slug)}/recommendations?limit=${limit}`, {
    ttlMs: 25 * 60_000,
  });
}

export async function fetchSeriesAdaptations(slug: string) {
  return apiFetch<{
    slug: string;
    adaptations?: Array<{
      slug?: string;
      title?: string;
      type?: string;
      format?: string;
      coverImage?: string;
      relationType?: string;
    }>;
  }>(`/series/${encodeURIComponent(slug)}/adaptations`, { ttlMs: 30 * 60_000 });
}

export async function searchAnime(query: string, limit = 14) {
  return apiFetch<{
    query: string;
    count: number;
    results: FranchiseSummary[];
  }>(`/search?q=${encodeURIComponent(query)}&limit=${limit}`, { ttlMs: 5 * 60_000 });
}

export async function filterAnime(params: {
  genre?: string;
  year?: number;
  format?: string;
  sort?: 'score' | 'popularity' | 'newest';
  limit?: number;
  page?: number;
}) {
  const qs = new URLSearchParams();
  if (params.genre) qs.set('genre', params.genre);
  if (params.year) qs.set('year', String(params.year));
  if (params.format) qs.set('format', params.format);
  if (params.sort) qs.set('sort', params.sort);
  qs.set('isAdult', 'false');
  qs.set('limit', String(params.limit ?? 20));
  qs.set('page', String(params.page ?? 1));
  return apiFetch<{ page: number; total: number; results: FranchiseSummary[] }>(
    `/filter?${qs.toString()}`,
    { ttlMs: 10 * 60_000 }
  );
}

export async function fetchGenres() {
  return apiFetch<GenreTag[] | { genres: GenreTag[] }>('/genres', { ttlMs: 60 * 60_000 });
}

export async function fetchTrailers(limit = 16) {
  return apiFetch<{ total: number; trailers: TrailerHighlight[] }>(`/trailers?limit=${limit}`, {
    ttlMs: 15 * 60_000,
  });
}

export async function fetchSchedule() {
  return apiFetch<{
    totalAiringThisWeek: number;
    calendar: Record<string, ScheduleItem[]>;
  }>('/schedule', { ttlMs: 15 * 60_000 });
}

// ---------- Manga, Manhwa & Light Novels ----------

export async function fetchTopManga(
  type: 'popular' | 'rated' | 'manhwa' | 'novels' = 'popular',
  limit = 20
) {
  return apiFetch<MangaEntry[]>(`/manga/top?type=${type}&isAdult=false&limit=${limit}`, {
    ttlMs: 15 * 60_000,
  });
}

export async function fetchManhwaList(status: 'ALL' | 'RELEASING' | 'FINISHED' = 'ALL', limit = 20) {
  return apiFetch<MangaEntry[]>(
    `/manga/manhwa?status=${status}&isAdult=false&limit=${limit}`,
    { ttlMs: 15 * 60_000 }
  );
}

export async function fetchMangaCatalog(params: {
  q?: string;
  type?: string;
  limit?: number;
  page?: number;
}) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.type && params.type !== 'ALL') qs.set('type', params.type);
  qs.set('isAdult', 'false');
  qs.set('limit', String(params.limit ?? 20));
  qs.set('page', String(params.page ?? 1));
  return apiFetch<MangaEntry[]>(`/manga?${qs.toString()}`, { ttlMs: 10 * 60_000 });
}

export async function fetchMangaTypes() {
  return apiFetch<Array<{ type: string; count: number }>>('/manga/types?isAdult=false', {
    ttlMs: 60 * 60_000,
  });
}

export async function fetchMangaDetail(slug: string) {
  return apiFetch<MangaEntry>(`/manga/${encodeURIComponent(slug)}`, { ttlMs: 25 * 60_000 });
}

export async function fetchMangaChapters(slug: string, language = 'en', page = 1, limit = 50) {
  return apiFetch<MangaChaptersResponse>(
    `/manga/${encodeURIComponent(slug)}/chapters?language=${language}&page=${page}&limit=${limit}`,
    { ttlMs: 15 * 60_000 }
  );
}

export async function fetchMangaRecommendations(slug: string, limit = 16) {
  return apiFetch<
    | MangaEntry[]
    | { recommendations?: Array<{ targetSlug?: string; slug?: string; targetTitle?: string; title?: string; targetPoster?: string; coverImage?: string; targetScore?: number }> }
  >(`/manga/${encodeURIComponent(slug)}/recommendations?limit=${limit}`, { ttlMs: 25 * 60_000 });
}

export async function checkGatewayHealth() {
  const res = await fetch(`${ANINEXUS_GATEWAY_URL}/health`, { method: 'GET' });
  if (!res.ok) throw new Error(`Health check HTTP ${res.status}`);
  return res.json();
}
