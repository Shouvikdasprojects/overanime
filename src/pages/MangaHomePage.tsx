import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';
import { Top10Row } from '../components/Top10Row';
import { MediaRow } from '../components/MediaRow';
import { MediaCard } from '../components/MediaCard';
import { discoverMedia, fetchMangaHomeBundle } from '../lib/anilistClient';
import type { AniListMedia, MangaHomeBundle } from '../types/anilist';

const MANGA_CATEGORIES = [
  { id: 'ALL', label: 'All Hubs' },
  { id: 'MANGA', label: 'Manga (JP)' },
  { id: 'MANHWA', label: 'Manhwa (KR)' },
  { id: 'MANHUA', label: 'Manhua (CN)' },
  { id: 'NOVEL', label: 'Light Novels' },
  { id: 'ONE_SHOT', label: 'One-Shots' },
] as const;

export const MangaHomePage: React.FC = () => {
  const [activeType, setActiveType] = useState<string>('ALL');
  const [bundle, setBundle] = useState<MangaHomeBundle | null>(null);
  const [filtered, setFiltered] = useState<AniListMedia[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingFilter, setLoadingFilter] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filterReqId = useRef(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchMangaHomeBundle();
        if (!cancelled) setBundle(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load Manga & Novels');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadCategory = async (catId: string, targetPage: number, append: boolean) => {
    const reqId = ++filterReqId.current;
    setLoadingFilter(true);
    try {
      const params: Parameters<typeof discoverMedia>[0] = {
        type: 'MANGA',
        sort: ['POPULARITY_DESC'],
        page: targetPage,
        perPage: 20,
      };
      if (catId === 'MANGA') {
        params.countryOfOrigin = 'JP';
        params.format = 'MANGA';
      } else if (catId === 'MANHWA') {
        params.countryOfOrigin = 'KR';
      } else if (catId === 'MANHUA') {
        params.countryOfOrigin = 'CN';
      } else if (catId === 'NOVEL') {
        params.format = 'NOVEL';
      } else if (catId === 'ONE_SHOT') {
        params.format = 'ONE_SHOT';
      }

      const res = await discoverMedia(params);
      if (filterReqId.current === reqId) {
        setFiltered((prev) => (append ? [...prev, ...res.media] : res.media));
        setHasNext(Boolean(res.pageInfo.hasNextPage));
        setPage(targetPage);
      }
    } catch {
      if (filterReqId.current === reqId && !append) setFiltered([]);
    } finally {
      if (filterReqId.current === reqId) setLoadingFilter(false);
    }
  };

  useEffect(() => {
    if (activeType === 'ALL') return;
    setFiltered([]);
    loadCategory(activeType, 1, false);
  }, [activeType]);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      <HeroCarousel items={bundle?.popular || []} mediaType="manga" loading={loading} />

      {/* Category Switcher Bar */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl glass-surface p-3 sm:p-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-sky-300" />
            <span className="text-xs sm:text-sm font-medium text-zinc-200">
              Manga, Manhwa &amp; Novel Explorer
            </span>
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {MANGA_CATEGORIES.map((cat) => {
              const active = activeType === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveType(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-4">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
            {error}
          </div>
        </div>
      )}

      {activeType === 'ALL' ? (
        <>
          <Top10Row
            title="TOP 10 MANGA & MANHWA"
            items={bundle?.popular || []}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow
            title="Popular Manga"
            items={bundle?.popular || []}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow
            title="Trending Manhwa (Korea)"
            items={bundle?.manhwa || []}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow
            title="Top Rated"
            items={bundle?.rated || []}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow
            title="Popular Manhua (China)"
            items={bundle?.manhua || []}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow
            title="Light Novels"
            items={bundle?.novels || []}
            mediaType="manga"
            loading={loading}
          />
        </>
      ) : (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8">
          <div className="mb-6 flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-sky-400" />
            <h2 className="font-heading text-3xl text-white">
              {MANGA_CATEGORIES.find((c) => c.id === activeType)?.label}
            </h2>
          </div>

          {loadingFilter && filtered.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="space-y-2.5">
                  <div className="aspect-[2/3] rounded-2xl liquid-skeleton" />
                  <div className="h-3.5 w-4/5 rounded-full liquid-skeleton liquid-skeleton--pill" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl glass-surface p-10 text-center text-sm text-zinc-400">
              No entries returned for this category right now.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
                {filtered.map((item) => (
                  <MediaCard key={item.id} item={item} mediaType="manga" />
                ))}
              </div>
              {hasNext && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => loadCategory(activeType, page + 1, true)}
                    disabled={loadingFilter}
                    className="glass-btn px-6 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-50"
                  >
                    {loadingFilter ? 'Loading...' : 'Load more'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
};
