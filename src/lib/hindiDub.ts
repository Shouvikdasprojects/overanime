import type { AniListMediaDetail } from '../types/anilist';

export interface HindiDubEntry {
  id: string;
  label: string;
  source: 'Muse India' | 'Ani-One India' | 'Official Link';
  url: string;
  youtubePlaylistId?: string;
  verified: boolean;
}

/**
 * Verified official free YouTube Hindi dub playlists keyed by AniList media ID.
 * Add more verified AniList ID -> YouTube playlist ID mappings here anytime.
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
    autoplay: options?.autoplay ? '1' : '0',
  });
  if (options?.startSeconds && options.startSeconds >= 5) {
    params.set('start', String(Math.floor(options.startSeconds)));
  }
  return `https://www.youtube.com/embed/videoseries?${params.toString()}`;
}

/**
 * Detects official Hindi dub availability for the given anime/season.
 * Returns an empty array when no verified Hindi dub source is available,
 * so the UI can hide the Hindi Dub button automatically.
 */
export function getAvailableHindiDubs(detail: AniListMediaDetail | null): HindiDubEntry[] {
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

  // 2. Dynamic detection from AniList externalLinks (language / notes / site / url)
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
