import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { MediaCard } from '../components/MediaCard';
import {
  ANILIST_GENRES,
  discoverMedia,
  getCurrentSeason,
  getNextSeason,
} from '../lib/anilistClient';
import type { AniListMedia, MediaFormat, MediaSeason, MediaStatus } from '../types/anilist';

const TITLES: Record<string, string> = {
  discover: 'Discover Catalog',
  popular: 'Popular Anime',
  trending: 'Trending Anime',
  rated: 'Top Rated Anime',
  seasonal: 'Seasonal Anime',
  upcoming: 'Upcoming Anime',
  movies: 'Top Anime Movies',
};

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR + 1 - i);

const ANIME_FORMATS: MediaFormat[] = ['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL', 'TV_SHORT'];
const MANGA_FORMATS: MediaFormat[] = ['MANGA', 'NOVEL', 'ONE_SHOT'];

export const CatalogPage: React.FC = () => {
  const { type = 'discover' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const mediaType = (searchParams.get('type') === 'manga' ? 'manga' : 'anime') as 'anime' | 'manga';
  const genre = searchParams.get('genre') || '';
  const format = (searchParams.get('format') || '') as MediaFormat | '';
  const status = (searchParams.get('status') || '') as MediaStatus | '';
  const year = searchParams.get('year') || '';
  const season = (searchParams.get('season') || '') as MediaSeason | '';
  const sort = searchParams.get('sort') || '';

  const [items, setItems] = useState<AniListMedia[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  const buildParams = (targetPage: number): Parameters<typeof discoverMedia>[0] => {
    const cur = getCurrentSeason();
    const next = getNextSeason(cur.season, cur.year);

    let effectiveSort: string[] = ['POPULARITY_DESC'];
    let effectiveFormat: MediaFormat | undefined = format || undefined;
    let effectiveSeason: MediaSeason | undefined = season || undefined;
    let effectiveYear: number | undefined = year ? Number(year) : undefined;

    if (sort) {
      effectiveSort = [sort];
    } else if (type === 'trending') {
      effectiveSort = ['TRENDING_DESC'];
    } else if (type === 'rated') {
      effectiveSort = ['SCORE_DESC'];
    } else if (type === 'seasonal') {
      effectiveSeason = effectiveSeason || cur.season;
      effectiveYear = effectiveYear || cur.year;
    } else if (type === 'upcoming') {
      effectiveSeason = effectiveSeason || next.season;
      effectiveYear = effectiveYear || next.year;
    } else if (type === 'movies') {
      effectiveFormat = effectiveFormat || 'MOVIE';
    }

    return {
      type: mediaType === 'manga' ? 'MANGA' : 'ANIME',
      genre: genre || undefined,
      format: effectiveFormat,
      status: status || undefined,
      season: mediaType === 'anime' ? effectiveSeason : undefined,
      seasonYear: effectiveYear,
      sort: effectiveSort,
      page: targetPage,
      perPage: 20,
    };
  };

  const fetchList = async (targetPage: number, append: boolean) => {
    try {
      const res = await discoverMedia(buildParams(targetPage));
      setItems((prev) => (append ? [...prev, ...res.media] : res.media));
      setHasNext(Boolean(res.pageInfo.hasNextPage));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setPage(1);
    fetchList(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, mediaType, genre, format, status, year, season, sort]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    setLoadingMore(true);
    fetchList(next, true);
  };

  const hasActiveFilters = Boolean(genre || format || status || year || season || sort);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-sky-300">AniList Catalog</p>
            <h1 className="font-heading text-3xl sm:text-5xl text-white mt-1">
              {genre ? `${genre} ${mediaType === 'manga' ? 'Manga' : 'Anime'}` : TITLES[type] || 'Discover'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="glass-btn px-3.5 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="glass-btn px-4 py-2 text-xs font-medium cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        {showFilters && (
          <div className="rounded-3xl glass-surface p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <select
              aria-label="Media Type"
              value={mediaType}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams);
                next.set('type', e.target.value);
                next.delete('format');
                next.delete('season');
                setSearchParams(next, { replace: true });
              }}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="anime">Anime</option>
              <option value="manga">Manga &amp; Novels</option>
            </select>

            <select
              aria-label="Genre"
              value={genre}
              onChange={(e) => updateParam('genre', e.target.value)}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">All Genres</option>
              {ANILIST_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Format"
              value={format}
              onChange={(e) => updateParam('format', e.target.value)}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">All Formats</option>
              {(mediaType === 'manga' ? MANGA_FORMATS : ANIME_FORMATS).map((f) => (
                <option key={f} value={f}>
                  {f.replace('_', ' ')}
                </option>
              ))}
            </select>

            <select
              aria-label="Status"
              value={status}
              onChange={(e) => updateParam('status', e.target.value)}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">Any Status</option>
              <option value="RELEASING">Airing / Releasing</option>
              <option value="FINISHED">Finished</option>
              <option value="NOT_YET_RELEASED">Upcoming</option>
              <option value="HIATUS">On Hiatus</option>
            </select>

            <select
              aria-label="Year"
              value={year}
              onChange={(e) => updateParam('year', e.target.value)}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">Any Year</option>
              {YEARS.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort by"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">Default Sort</option>
              <option value="TRENDING_DESC">Trending</option>
              <option value="POPULARITY_DESC">Most Popular</option>
              <option value="SCORE_DESC">Highest Rated</option>
              <option value="FAVOURITES_DESC">Most Favorited</option>
              <option value="START_DATE_DESC">Newest First</option>
            </select>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-[2/3] rounded-2xl liquid-skeleton" />
                <div className="h-3.5 w-4/5 rounded-full liquid-skeleton liquid-skeleton--pill" />
                <div className="h-2.5 w-1/2 rounded-full liquid-skeleton liquid-skeleton--pill" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl glass-surface p-12 text-center space-y-3">
            <p className="text-sm text-zinc-300">No titles matched your selected filters.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="glass-btn px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {items.map((item, idx) => (
                <MediaCard key={`${item.id}-${idx}`} item={item} mediaType={mediaType} />
              ))}
            </div>

            {hasNext && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="glass-btn px-6 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? 'Loading...' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
