import { getPrefs } from './prefs';
import type {
  AiringScheduleEntry,
  AniListCharacterDetail,
  AniListMedia,
  AniListMediaDetail,
  AniListStaffDetail,
  AnimeHomeBundle,
  MangaHomeBundle,
  MediaDate,
  MediaFormat,
  MediaSeason,
  MediaStatus,
  MediaTitle,
  MediaTrailer,
  MediaType,
  PageInfo,
} from '../types/anilist';

export const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
export const ANILIST_SITE_URL = 'https://anilist.co';
export const ANILIST_DOCS_URL = 'https://docs.anilist.co';
export const ANILIST_RATE_LIMIT = 90;

const CACHE_PREFIX = 'oa_anilist_v2_';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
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
    maxPerMinute: ANILIST_RATE_LIMIT,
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
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

function makeCacheKey(query: string, variables: Record<string, unknown>): string {
  const raw = `${query.replace(/\s+/g, ' ').trim()}|${JSON.stringify(variables)}`;
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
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
  const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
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

export async function anilistQuery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: { ttlMs?: number; retries?: number; timeoutMs?: number; skipCache?: boolean } = {}
): Promise<T> {
  const ttlMs = options.ttlMs ?? 12 * 60_000;
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 20_000;
  const key = makeCacheKey(query, variables);

  if (!options.skipCache) {
    const cached = readCache<T>(key);
    if (cached !== null) return cached;
  }

  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = (async (): Promise<T> => {
    let attempt = 0;
    while (true) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        requestTimestamps.push(Date.now());
        networkCalls++;

        const res = await fetch(ANILIST_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ query, variables }),
          signal: controller.signal,
        });

        const rem = res.headers.get('x-ratelimit-remaining');
        const lim = res.headers.get('x-ratelimit-limit');
        if (rem !== null && !Number.isNaN(Number(rem))) headerRemaining = Number(rem);
        if (lim !== null && !Number.isNaN(Number(lim))) headerLimit = Number(lim);

        if (res.status === 429 && attempt < retries) {
          attempt++;
          const wait = Number(res.headers.get('retry-after') || '2');
          await new Promise((r) => setTimeout(r, Math.min(wait * 1000, 6000)));
          continue;
        }

        const json = await res.json();
        if (!res.ok || (Array.isArray(json?.errors) && json.errors.length > 0)) {
          const message =
            json?.errors?.[0]?.message || `AniList API HTTP ${res.status}: ${res.statusText}`;
          throw new Error(message);
        }

        const data = json.data as T;
        lastError = null;
        if (!options.skipCache) writeCache(key, data, ttlMs);
        return data;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        lastError = msg;
        if (attempt < retries && !msg.includes('Not Found')) {
          attempt++;
          await new Promise((r) => setTimeout(r, 700 * attempt));
          continue;
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  })();

  inFlightRequests.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(key);
  }
}

// ---------- GraphQL Fragments ----------

const MEDIA_CARD_FIELDS = `
  id
  idMal
  type
  format
  status
  title {
    romaji
    english
    native
    userPreferred
  }
  description(asHtml: false)
  season
  seasonYear
  startDate { year month day }
  episodes
  duration
  chapters
  volumes
  countryOfOrigin
  coverImage {
    extraLarge
    large
    medium
    color
  }
  bannerImage
  genres
  averageScore
  meanScore
  popularity
  favourites
  trending
  isAdult
  trailer {
    id
    site
    thumbnail
  }
  nextAiringEpisode {
    airingAt
    timeUntilAiring
    episode
  }
  studios(isMain: true) {
    nodes {
      id
      name
      isAnimationStudio
    }
  }
`;

const MEDIA_DETAIL_FIELDS = `
  ${MEDIA_CARD_FIELDS}
  endDate { year month day }
  source
  synonyms
  hashtag
  rankings {
    id
    rank
    type
    context
    allTime
    season
    year
  }
  tags {
    id
    name
    rank
    isMediaSpoiler
  }
  characters(sort: [ROLE, RELEVANCE, ID], perPage: 16) {
    edges {
      id
      role
      node {
        id
        name { full native }
        image { large medium }
      }
      voiceActors(language: JAPANESE, sort: [RELEVANCE, ID]) {
        id
        name { full }
        languageV2
        image { large medium }
      }
    }
  }
  staff(sort: [RELEVANCE, ID], perPage: 10) {
    edges {
      role
      node {
        id
        name { full }
        image { medium large }
      }
    }
  }
  relations {
    edges {
      id
      relationType(version: 2)
      node {
        id
        type
        format
        status
        countryOfOrigin
        title { romaji english native userPreferred }
        coverImage { large medium }
        seasonYear
        averageScore
      }
    }
  }
  streamingEpisodes {
    title
    thumbnail
    url
    site
  }
  recommendations(sort: RATING_DESC, perPage: 14) {
    nodes {
      id
      rating
      mediaRecommendation {
        ${MEDIA_CARD_FIELDS}
      }
    }
  }
  externalLinks {
    id
    url
    site
    type
    color
    icon
    language
    notes
  }
`;

// ---------- Seasons & Formatting Helpers ----------

export function getCurrentSeason(date = new Date()): { season: MediaSeason; year: number } {
  const m = date.getMonth(); // 0..11
  const year = date.getFullYear();
  if (m <= 2) return { season: 'WINTER', year };
  if (m <= 5) return { season: 'SPRING', year };
  if (m <= 8) return { season: 'SUMMER', year };
  return { season: 'FALL', year };
}

export function getNextSeason(season: MediaSeason, year: number): { season: MediaSeason; year: number } {
  switch (season) {
    case 'WINTER':
      return { season: 'SPRING', year };
    case 'SPRING':
      return { season: 'SUMMER', year };
    case 'SUMMER':
      return { season: 'FALL', year };
    case 'FALL':
      return { season: 'WINTER', year: year + 1 };
  }
}

export function getDisplayTitle(title?: MediaTitle | null): string {
  if (!title) return 'Untitled';
  const lang = getPrefs().titleLang;
  if (lang === 'romaji') {
    return title.romaji || title.userPreferred || title.english || title.native || 'Untitled';
  }
  return title.english || title.userPreferred || title.romaji || title.native || 'Untitled';
}

export function getScoreText(media?: Pick<AniListMedia, 'averageScore' | 'meanScore'> | null): string | null {
  const s = media?.averageScore ?? media?.meanScore;
  if (typeof s !== 'number' || s <= 0) return null;
  return (s / 10).toFixed(1);
}

export function getPosterImage(media?: Pick<AniListMedia, 'coverImage' | 'bannerImage'> | null): string {
  return (
    media?.coverImage?.extraLarge ||
    media?.coverImage?.large ||
    media?.coverImage?.medium ||
    media?.bannerImage ||
    'https://placehold.co/400x600/0b0b11/7dd3fc?text=OverAnime'
  );
}

export function getBackdropImage(media?: Pick<AniListMedia, 'bannerImage' | 'coverImage'> | null): string {
  return (
    media?.bannerImage ||
    media?.coverImage?.extraLarge ||
    media?.coverImage?.large ||
    'https://placehold.co/1280x720/050507/38bdf8?text=OverAnime'
  );
}

export function getMediaYear(media?: Pick<AniListMedia, 'seasonYear' | 'startDate'> | null): number | null {
  return media?.seasonYear || media?.startDate?.year || null;
}

export function getFormatLabel(media?: Pick<AniListMedia, 'format' | 'countryOfOrigin' | 'type'> | null): string {
  if (!media) return 'SERIES';
  if (media.type === 'MANGA') {
    if (media.format === 'NOVEL') return 'NOVEL';
    if (media.format === 'ONE_SHOT') return 'ONE-SHOT';
    if (media.countryOfOrigin === 'KR') return 'MANHWA';
    if (media.countryOfOrigin === 'CN') return 'MANHUA';
    if (media.countryOfOrigin === 'TW') return 'MANHUA';
    return 'MANGA';
  }
  return (media.format || 'TV').replace('_', ' ');
}

export function formatStatus(status?: MediaStatus | string | null): string {
  switch (status) {
    case 'RELEASING':
      return 'Airing / Releasing';
    case 'FINISHED':
      return 'Completed';
    case 'NOT_YET_RELEASED':
      return 'Upcoming';
    case 'CANCELLED':
      return 'Cancelled';
    case 'HIATUS':
      return 'On Hiatus';
    default:
      return status || 'Unknown';
  }
}

export function stripHtml(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function formatCountdown(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return 'Airing soon';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function getTrailerEmbedUrl(trailer?: MediaTrailer | null, autoplay = false, mute = false): string | null {
  if (!trailer?.id || !trailer?.site) return null;
  const site = trailer.site.toLowerCase();
  const id = trailer.id.trim();
  if (site === 'youtube') {
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      enablejsapi: '1',
    });
    if (autoplay) params.set('autoplay', '1');
    if (mute) params.set('mute', '1');
    return `https://www.youtube.com/embed/${encodeURIComponent(id)}?${params.toString()}`;
  }
  if (site === 'dailymotion') {
    return `https://www.dailymotion.com/embed/video/${encodeURIComponent(id)}?autoplay=${autoplay ? 1 : 0}`;
  }
  return null;
}

export const ANILIST_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
] as const;

// ---------- Batched Home Page Queries ----------

export async function fetchAnimeHomeBundle(): Promise<AnimeHomeBundle> {
  const { season, year } = getCurrentSeason();
  const next = getNextSeason(season, year);

  const query = `
    query AnimeHome($season: MediaSeason, $year: Int, $nextSeason: MediaSeason, $nextYear: Int) {
      trending: Page(page: 1, perPage: 20) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      popular: Page(page: 1, perPage: 20) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      rated: Page(page: 1, perPage: 20) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      seasonal: Page(page: 1, perPage: 20) {
        media(type: ANIME, season: $season, seasonYear: $year, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      upcoming: Page(page: 1, perPage: 20) {
        media(type: ANIME, season: $nextSeason, seasonYear: $nextYear, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      movies: Page(page: 1, perPage: 20) {
        media(type: ANIME, format: MOVIE, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
    }
  `;

  const data = await anilistQuery<{
    trending: { media: AniListMedia[] };
    popular: { media: AniListMedia[] };
    rated: { media: AniListMedia[] };
    seasonal: { media: AniListMedia[] };
    upcoming: { media: AniListMedia[] };
    movies: { media: AniListMedia[] };
  }>(
    query,
    { season, year, nextSeason: next.season, nextYear: next.year },
    { ttlMs: 10 * 60_000 }
  );

  return {
    trending: data.trending.media || [],
    popular: data.popular.media || [],
    rated: data.rated.media || [],
    seasonal: data.seasonal.media || [],
    upcoming: data.upcoming.media || [],
    movies: data.movies.media || [],
    season,
    year,
    nextSeason: next.season,
    nextYear: next.year,
  };
}

export async function fetchMangaHomeBundle(): Promise<MangaHomeBundle> {
  const query = `
    query MangaHome {
      popular: Page(page: 1, perPage: 20) {
        media(type: MANGA, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      rated: Page(page: 1, perPage: 20) {
        media(type: MANGA, sort: SCORE_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      manhwa: Page(page: 1, perPage: 20) {
        media(type: MANGA, countryOfOrigin: KR, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      manhua: Page(page: 1, perPage: 20) {
        media(type: MANGA, countryOfOrigin: CN, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
      novels: Page(page: 1, perPage: 20) {
        media(type: MANGA, format: NOVEL, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
    }
  `;

  const data = await anilistQuery<{
    popular: { media: AniListMedia[] };
    rated: { media: AniListMedia[] };
    manhwa: { media: AniListMedia[] };
    manhua: { media: AniListMedia[] };
    novels: { media: AniListMedia[] };
  }>(query, {}, { ttlMs: 15 * 60_000 });

  return {
    popular: data.popular.media || [],
    rated: data.rated.media || [],
    manhwa: data.manhwa.media || [],
    manhua: data.manhua.media || [],
    novels: data.novels.media || [],
  };
}

// ---------- Detail, Search, Catalog & Schedule Queries ----------

// ---------- Slug & Route Helpers (Name-only URLs, no IDs) ----------

const SLUG_MAP_KEY = 'oa_slug_map_v1';
type SlugKind = 'anime' | 'manga' | 'character' | 'staff';

const slugMemory = new Map<string, number>();

function loadSlugMap() {
  if (slugMemory.size > 0) return;
  try {
    const raw = localStorage.getItem(SLUG_MAP_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, number>;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'number') slugMemory.set(k, v);
    }
  } catch {
    // ignore
  }
}

let slugFlushTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSlugFlush() {
  if (slugFlushTimer) return;
  slugFlushTimer = setTimeout(() => {
    slugFlushTimer = null;
    try {
      const entries = Array.from(slugMemory.entries()).slice(-1200);
      localStorage.setItem(SLUG_MAP_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // ignore quota errors
    }
  }, 500);
}

export function slugify(input?: string | null): string {
  if (!input) return 'untitled';
  const s = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'untitled';
}

export function registerSlug(kind: SlugKind, slug: string, id: number) {
  if (!slug || !id) return;
  loadSlugMap();
  slugMemory.set(`${kind}:${slug}`, id);
  scheduleSlugFlush();
}

export function getMappedId(kind: SlugKind, slug: string): number | null {
  loadSlugMap();
  return slugMemory.get(`${kind}:${slug}`) ?? null;
}

export function getMediaSlug(media?: Pick<AniListMedia, 'id' | 'type' | 'title'> | null): string {
  if (!media) return 'untitled';
  const title = getDisplayTitle(media.title);
  const slug = slugify(title);
  const kind: SlugKind = media.type === 'MANGA' ? 'manga' : 'anime';
  registerSlug(kind, slug, media.id);
  return slug;
}

export function getMediaHref(media: Pick<AniListMedia, 'id' | 'type' | 'title'>): string {
  const kind = media.type === 'MANGA' ? 'manga' : 'anime';
  return `/${kind}/${getMediaSlug(media)}`;
}

export function getWatchHref(media: Pick<AniListMedia, 'id' | 'type' | 'title'>, ep = 1, lang: 'sub' | 'dub' = 'sub'): string {
  return `/watch/${getMediaSlug(media)}?ep=${ep}&language=${lang}`;
}

export function getCharacterHref(char: { id: number; name?: { full?: string | null } }): string {
  const slug = slugify(char.name?.full);
  registerSlug('character', slug, char.id);
  return `/character/${slug}`;
}

export function getStaffHref(staff: { id: number; name?: { full?: string | null } }): string {
  const slug = slugify(staff.name?.full);
  registerSlug('staff', slug, staff.id);
  return `/staff/${slug}`;
}

export function formatBirthDate(d?: MediaDate | null): string | null {
  if (!d || (!d.year && !d.month && !d.day)) return null;
  const parts: string[] = [];
  if (d.month) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    parts.push(months[d.month - 1] || String(d.month));
  }
  if (d.day) parts.push(String(d.day));
  if (d.year) parts.push(String(d.year));
  return parts.join(' ');
}

function unslugify(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function fetchMediaDetail(id: number, type?: MediaType): Promise<AniListMediaDetail> {
  const query = `
    query MediaDetail($id: Int, $type: MediaType) {
      Media(id: $id, type: $type, isAdult: false) {
        ${MEDIA_DETAIL_FIELDS}
      }
    }
  `;
  const variables: Record<string, unknown> = { id };
  if (type) variables.type = type;
  const data = await anilistQuery<{ Media: AniListMediaDetail }>(query, variables, {
    ttlMs: 20 * 60_000,
  });
  if (data.Media) {
    registerSlug(data.Media.type === 'MANGA' ? 'manga' : 'anime', slugify(getDisplayTitle(data.Media.title)), data.Media.id);
  }
  return data.Media;
}

export async function fetchMediaBySlugOrId(
  slugOrId: string,
  type?: MediaType
): Promise<AniListMediaDetail> {
  const raw = decodeURIComponent(slugOrId).trim();
  if (/^\d+$/.test(raw)) {
    return fetchMediaDetail(Number(raw), type);
  }
  const kind: SlugKind = type === 'MANGA' ? 'manga' : 'anime';
  const mappedId = getMappedId(kind, raw);
  if (mappedId) {
    return fetchMediaDetail(mappedId, type);
  }
  // Fallback: query AniList directly by name search
  const search = unslugify(raw);
  const query = `
    query MediaBySearch($search: String, $type: MediaType) {
      Media(search: $search, type: $type, isAdult: false) {
        ${MEDIA_DETAIL_FIELDS}
      }
    }
  `;
  const vars: Record<string, unknown> = { search };
  if (type) vars.type = type;
  const data = await anilistQuery<{ Media: AniListMediaDetail }>(query, vars, {
    ttlMs: 20 * 60_000,
  });
  if (data.Media) {
    registerSlug(kind, raw, data.Media.id);
    registerSlug(kind, slugify(getDisplayTitle(data.Media.title)), data.Media.id);
  }
  return data.Media;
}

const CHARACTER_DETAIL_FIELDS = `
  id
  name { full native userPreferred alternative alternativeSpoiler }
  image { large medium }
  description(asHtml: false)
  gender
  dateOfBirth { year month day }
  age
  bloodType
  favourites
  siteUrl
  media(sort: [POPULARITY_DESC], perPage: 36) {
    edges {
      id
      characterRole
      node {
        ${MEDIA_CARD_FIELDS}
      }
      voiceActors(sort: [LANGUAGE, RELEVANCE, ID]) {
        id
        name { full native }
        languageV2
        image { large medium }
      }
    }
  }
`;

export async function fetchCharacterBySlugOrId(slugOrId: string): Promise<AniListCharacterDetail> {
  const raw = decodeURIComponent(slugOrId).trim();
  const isNumeric = /^\d+$/.test(raw);
  const mappedId = isNumeric ? Number(raw) : getMappedId('character', raw);

  if (mappedId) {
    const q = `query CharById($id: Int) { Character(id: $id) { ${CHARACTER_DETAIL_FIELDS} } }`;
    const data = await anilistQuery<{ Character: AniListCharacterDetail }>(q, { id: mappedId }, {
      ttlMs: 25 * 60_000,
    });
    if (data.Character) {
      registerSlug('character', slugify(data.Character.name.full), data.Character.id);
    }
    return data.Character;
  }

  const search = unslugify(raw);
  const q = `query CharBySearch($search: String) { Character(search: $search) { ${CHARACTER_DETAIL_FIELDS} } }`;
  const data = await anilistQuery<{ Character: AniListCharacterDetail }>(q, { search }, {
    ttlMs: 25 * 60_000,
  });
  if (data.Character) {
    registerSlug('character', raw, data.Character.id);
    registerSlug('character', slugify(data.Character.name.full), data.Character.id);
  }
  return data.Character;
}

const STAFF_DETAIL_FIELDS = `
  id
  name { full native userPreferred alternative }
  languageV2
  image { large medium }
  description(asHtml: false)
  primaryOccupations
  gender
  dateOfBirth { year month day }
  dateOfDeath { year month day }
  age
  yearsActive
  homeTown
  bloodType
  favourites
  siteUrl
  characterMedia(sort: [POPULARITY_DESC], perPage: 36) {
    edges {
      id
      characterRole
      characters {
        id
        name { full }
        image { large medium }
      }
      node {
        ${MEDIA_CARD_FIELDS}
      }
    }
  }
  staffMedia(sort: [POPULARITY_DESC], perPage: 30) {
    edges {
      id
      staffRole
      node {
        ${MEDIA_CARD_FIELDS}
      }
    }
  }
`;

export async function fetchStaffBySlugOrId(slugOrId: string): Promise<AniListStaffDetail> {
  const raw = decodeURIComponent(slugOrId).trim();
  const isNumeric = /^\d+$/.test(raw);
  const mappedId = isNumeric ? Number(raw) : getMappedId('staff', raw);

  if (mappedId) {
    const q = `query StaffById($id: Int) { Staff(id: $id) { ${STAFF_DETAIL_FIELDS} } }`;
    const data = await anilistQuery<{ Staff: AniListStaffDetail }>(q, { id: mappedId }, {
      ttlMs: 25 * 60_000,
    });
    if (data.Staff) {
      registerSlug('staff', slugify(data.Staff.name.full), data.Staff.id);
    }
    return data.Staff;
  }

  const search = unslugify(raw);
  const q = `query StaffBySearch($search: String) { Staff(search: $search) { ${STAFF_DETAIL_FIELDS} } }`;
  const data = await anilistQuery<{ Staff: AniListStaffDetail }>(q, { search }, {
    ttlMs: 25 * 60_000,
  });
  if (data.Staff) {
    registerSlug('staff', raw, data.Staff.id);
    registerSlug('staff', slugify(data.Staff.name.full), data.Staff.id);
  }
  return data.Staff;
}

export interface DiscoverParams {
  type?: MediaType;
  search?: string;
  genre?: string;
  format?: MediaFormat;
  status?: MediaStatus;
  season?: MediaSeason;
  seasonYear?: number;
  countryOfOrigin?: 'JP' | 'KR' | 'CN' | 'TW';
  sort?: string[];
  page?: number;
  perPage?: number;
}

export async function discoverMedia(
  params: DiscoverParams
): Promise<{ pageInfo: PageInfo; media: AniListMedia[] }> {
  const query = `
    query Discover(
      $page: Int,
      $perPage: Int,
      $type: MediaType,
      $search: String,
      $genre: String,
      $format: MediaFormat,
      $status: MediaStatus,
      $season: MediaSeason,
      $seasonYear: Int,
      $countryOfOrigin: CountryCode,
      $sort: [MediaSort]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
          perPage
        }
        media(
          type: $type,
          search: $search,
          genre: $genre,
          format: $format,
          status: $status,
          season: $season,
          seasonYear: $seasonYear,
          countryOfOrigin: $countryOfOrigin,
          sort: $sort,
          isAdult: false
        ) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  const vars: Record<string, unknown> = {
    page: params.page ?? 1,
    perPage: params.perPage ?? 20,
    type: params.type ?? 'ANIME',
    sort: params.sort ?? ['POPULARITY_DESC'],
  };
  if (params.search?.trim()) vars.search = params.search.trim();
  if (params.genre) vars.genre = params.genre;
  if (params.format) vars.format = params.format;
  if (params.status) vars.status = params.status;
  if (params.season) vars.season = params.season;
  if (params.seasonYear) vars.seasonYear = params.seasonYear;
  if (params.countryOfOrigin) vars.countryOfOrigin = params.countryOfOrigin;

  const data = await anilistQuery<{
    Page: { pageInfo: PageInfo; media: AniListMedia[] };
  }>(query, vars, { ttlMs: params.search ? 4 * 60_000 : 10 * 60_000 });

  return data.Page;
}

export async function fetchAiringSchedule(daysAhead = 7, perPage = 50): Promise<AiringScheduleEntry[]> {
  const nowSec = Math.floor(Date.now() / 1000);
  const start = nowSec - 3600 * 2; // include recently aired
  const end = nowSec + daysAhead * 86400;

  const query = `
    query AiringSchedule($start: Int, $end: Int, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          id
          airingAt
          timeUntilAiring
          episode
          media {
            id
            type
            format
            status
            title { romaji english native userPreferred }
            coverImage { large medium }
            bannerImage
            genres
            averageScore
            popularity
            episodes
            isAdult
            studios(isMain: true) {
              nodes { id name }
            }
          }
        }
      }
    }
  `;

  const data = await anilistQuery<{
    Page: { airingSchedules: AiringScheduleEntry[] };
  }>(query, { start, end, perPage }, { ttlMs: 8 * 60_000 });

  return (data.Page.airingSchedules || []).filter(
    (entry) => entry.media && !entry.media.isAdult && entry.media.type === 'ANIME'
  );
}

export async function fetchRandomAnime(): Promise<AniListMedia | null> {
  const randomPage = Math.floor(Math.random() * 12) + 1;
  const res = await discoverMedia({
    type: 'ANIME',
    sort: ['POPULARITY_DESC'],
    page: randomPage,
    perPage: 20,
  });
  if (!res.media.length) return null;
  return res.media[Math.floor(Math.random() * res.media.length)];
}
