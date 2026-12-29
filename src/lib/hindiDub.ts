import type { AniListMediaDetail } from '../types/anilist';
import { slugify } from './anilistClient';

export interface HindiDubEntry {
  id: string;
  label: string;
  source: 'Muse India' | 'Muse Asia' | 'Ani-One India' | 'Official Link';
  url: string;
  youtubePlaylistId?: string;
  youtubeVideoId?: string;
  verified: boolean;
}

export interface OfficialYtEpisode {
  videoId: string;
  channel: string;
  title: string;
  published: string;
}

export interface OfficialYtIndex {
  updatedAt?: string;
  items?: Record<string, Partial<Record<'hindi' | 'dub' | 'sub', Record<string, OfficialYtEpisode>>>>;
}

let officialYtCache: OfficialYtIndex | null = null;
let officialYtPromise: Promise<OfficialYtIndex> | null = null;

/**
 * Loads the GitHub Actions auto-synced official YouTube index (`public/data/official-youtube.json`).
 * Cached in memory so subsequent page switches are instant (0 extra network calls).
 */
export async function loadOfficialYtIndex(): Promise<OfficialYtIndex> {
  if (officialYtCache) return officialYtCache;
  if (officialYtPromise) return officialYtPromise;

  officialYtPromise = (async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}data/official-youtube.json`);
      if (!res.ok) return { items: {} };
      const data = (await res.json()) as OfficialYtIndex;
      officialYtCache = data;
      return data;
    } catch {
      return { items: {} };
    } finally {
      officialYtPromise = null;
    }
  })();

  return officialYtPromise;
}

/**
 * Verified official free YouTube Hindi dub playlists keyed by AniList media ID.
 * Auto-synced episodes from `public/data/official-youtube.json` merge seamlessly on top.
 */
const VERIFIED_HINDI_PLAYLISTS: Record<
  number,
  { label: string; source: 'Muse India' | 'Ani-One India'; playlistId: string }
> = {
  // Spy x Family (Season 1) — Muse India Official Hindi Dub
  140960: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PL58yVIn3OxOHznaGPnca9czV3cjAj-gWf',
  },
  // Tokyo Revengers — Muse India Official Hindi Dub
  120120: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PLpm1VVK4UL16O9kFPHnb5CLsN2YEpVfRE',
  },
  // DAN DA DAN — Muse India Official Hindi Dub
  171018: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PLpm1VVK4UL15vn9lYeQzIKfx08vAzF6KY',
  },
  // One-Punch Man — Muse India Official Hindi Dub
  21087: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PLpm1VVK4UL14XTDA9wPpCC6zKB2jUh9vY',
  },
  // Welcome to Demon School! Iruma-kun Season 3 — Muse India Official Hindi Dub
  139092: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PL58yVIn3OxOHxLxhHgpZYd7c7ookWwuFl',
  },
  // BOFURI: I Don't Want to Get Hurt, so I'll Max Out My Defense. — Muse India Official Hindi Dub
  106479: {
    label: 'Muse India • Hindi Dub',
    source: 'Muse India',
    playlistId: 'PLpm1VVK4UL15ShgULlNCYDVlDCthHcEj5',
  },
};

export function extractYouTubePlaylistId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!/(^|\.)youtube\.com$/i.test(parsed.hostname)) return null;
    const list = parsed.searchParams.get('list');
    if (list && /^[A-Za-z0-9_-]{10,}$/.test(list)) return list;
    return null;
  } catch {
    return null;
  }
}

export function buildYouTubePlaylistEmbedUrl(
  playlistId: string,
  episode = 1,
  options?: { autoplay?: boolean; startSeconds?: number }
): string {
  const index = Math.max(0, Math.floor(episode) - 1);
  const params = new URLSearchParams({
    list: playlistId,
    index: String(index),
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
    color: 'white',
    autoplay: options?.autoplay ? '1' : '0',
  });
  if (options?.startSeconds && options.startSeconds >= 5) {
    params.set('start', String(Math.floor(options.startSeconds)));
  }
  return `https://www.youtube.com/embed/videoseries?${params.toString()}`;
}

export function buildYouTubeVideoEmbedUrl(
  videoId: string,
  options?: { autoplay?: boolean; startSeconds?: number }
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
    color: 'white',
    autoplay: options?.autoplay ? '1' : '0',
  });
  if (options?.startSeconds && options.startSeconds >= 5) {
    params.set('start', String(Math.floor(options.startSeconds)));
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

/**
 * Detects official Hindi dub availability for the given anime/season/episode.
 * Merges:
 *  1. Verified Hindi dub playlists
 *  2. Auto-synced Muse India / Muse Asia / Ani-One Asia episodes (`official-youtube.json`)
 *  3. Dynamic AniList `externalLinks`
 */
export function getAvailableHindiDubs(
  detail: AniListMediaDetail | null,
  officialYt?: OfficialYtIndex | null,
  episode = 1
): HindiDubEntry[] {
  if (!detail) return [];

  const results: HindiDubEntry[] = [];
  const seenUrls = new Set<string>();

  // 1. Verified official YouTube Hindi Dub playlist catalog
  const catalogMatch = VERIFIED_HINDI_PLAYLISTS[detail.id];
  if (catalogMatch) {
    const url = `https://www.youtube.com/playlist?list=${catalogMatch.playlistId}`;
    seenUrls.add(url);
    results.push({
      id: `verified-${detail.id}`,
      label: catalogMatch.label,
      source: catalogMatch.source,
      url,
      youtubePlaylistId: catalogMatch.playlistId,
      verified: true,
    });
  }

  // 2. Auto-synced official YouTube episodes from GitHub Actions (`public/data/official-youtube.json`)
  if (officialYt?.items) {
    const candidates = [
      slugify(detail.title.english),
      slugify(detail.title.romaji),
      slugify(detail.title.userPreferred),
    ].filter((s) => s && s !== 'untitled');

    for (const key of candidates) {
      const epMap = officialYt.items[key]?.hindi;
      if (!epMap) continue;
      const matched = epMap[String(episode)] || Object.values(epMap)[0];
      if (!matched?.videoId) continue;
      const url = `https://www.youtube.com/watch?v=${matched.videoId}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);

      const src: HindiDubEntry['source'] =
        matched.channel === 'Muse Asia'
          ? 'Muse Asia'
          : matched.channel === 'Ani-One Asia'
            ? 'Ani-One India'
            : 'Muse India';

      results.push({
        id: `yt-sync-${matched.videoId}`,
        label: `${matched.channel} • Hindi Dub`,
        source: src,
        url,
        youtubeVideoId: matched.videoId,
        verified: true,
      });
      break;
    }
  }

  // 3. Dynamic detection from AniList externalLinks (language / notes / site / url)
  for (const link of detail.externalLinks || []) {
    if (!link?.url || seenUrls.has(link.url)) continue;

    const lang = (link.language || '').trim().toLowerCase();
    const notes = (link.notes || '').toLowerCase();
    const site = (link.site || '').toLowerCase();
    const urlLower = link.url.toLowerCase();

    const isHindi =
      lang === 'hindi' ||
      /\bhindi\b/.test(notes) ||
      /\bhindi\b/.test(site) ||
      /muse\s*india|muse_hindidub|museindia/.test(site + ' ' + urlLower);

    if (!isHindi) continue;

    seenUrls.add(link.url);
    const playlistId = extractYouTubePlaylistId(link.url);
    const isMuse = /muse/.test(site + ' ' + urlLower);
    const isAniOne = /ani-?one/.test(site + ' ' + urlLower);

    results.push({
      id: `anilist-${link.id}`,
      label: isMuse
        ? 'Muse India • Hindi'
        : isAniOne
          ? 'Ani-One • Hindi'
          : `${link.site} • Hindi`,
      source: isMuse ? 'Muse India' : isAniOne ? 'Ani-One India' : 'Official Link',
      url: link.url,
      youtubePlaylistId: playlistId || undefined,
      verified: true,
    });
  }

  return results;
}
