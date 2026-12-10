import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';
import { Top10Row } from '../components/Top10Row';
import { MediaRow } from '../components/MediaRow';
import { MediaCard } from '../components/MediaCard';
import {
  fetchMangaCatalog,
  fetchManhwaList,
  fetchTopManga,
} from '../lib/aniNexusClient';
import type { MangaEntry } from '../types/aninexus';

const MANGA_CATEGORIES = [
  { id: 'ALL', label: 'All Hubs' },
  { id: 'MANGA', label: 'Manga' },
  { id: 'MANHWA', label: 'Manhwa' },
  { id: 'MANHUA', label: 'Manhua' },
  { id: 'LIGHT_NOVEL', label: 'Light Novels' },
  { id: 'WEB_NOVEL', label: 'Web Novels' },
  { id: 'ONE_SHOT', label: 'One-Shots' },
] as const;

export const MangaHomePage: React.FC = () => {
  const [activeType, setActiveType] = useState<string>('ALL');
  const [popular, setPopular] = useState<MangaEntry[]>([]);
  const [rated, setRated] = useState<MangaEntry[]>([]);
  const [manhwa, setManhwa] = useState<MangaEntry[]>([]);
  const [novels, setNovels] = useState<MangaEntry[]>([]);
  const [filtered, setFiltered] = useState<MangaEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingFilter, setLoadingFilter] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filterReqId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [pop, rat, mh, nov] = await Promise.all([
          fetchTopManga('popular', 20),
          fetchTopManga('rated', 20),
          fetchManhwaList('ALL', 20),
          fetchTopManga('novels', 20),
        ]);
        if (cancelled) return;
        setPopular(Array.isArray(pop) ? pop : []);
        setRated(Array.isArray(rat) ? rat : []);
        setManhwa(Array.isArray(mh) ? mh : []);
        setNovels(Array.isArray(nov) ? nov : []);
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

  useEffect(() => {
    if (activeType === 'ALL') return;
    const reqId = ++filterReqId.current;
    setFiltered([]);
    setLoadingFilter(true);
    (async () => {
      try {
        const list = await fetchMangaCatalog({ type: activeType, limit: 20, page: 1 });
        if (filterReqId.current === reqId) {
          setFiltered(Array.isArray(list) ? list : []);
          setPage(1);
        }
      } catch {
        if (filterReqId.current === reqId) setFiltered([]);
      } finally {
        if (filterReqId.current === reqId) setLoadingFilter(false);
      }
    })();
  }, [activeType]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingFilter(true);
    try {
      const more = await fetchMangaCatalog({ type: activeType, limit: 20, page: nextPage });
      if (Array.isArray(more) && more.length > 0) {
        setFiltered((prev) => [...prev, ...more]);
        setPage(nextPage);
      }
    } finally {
      setLoadingFilter(false);
    }
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      <HeroCarousel items={popular} mediaType="manga" loading={loading} />

      {/* Category Switcher Bar */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl glass-surface p-3 sm:p-4">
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
            items={popular}
            mediaType="manga"
            loading={loading}
          />
          <MediaRow title="Popular Manga & Series" items={popular} mediaType="manga" loading={loading} />
          <MediaRow title="Trending Manhwa" items={manhwa} mediaType="manga" loading={loading} />
          <MediaRow title="Top Rated" items={rated} mediaType="manga" loading={loading} />
          <MediaRow
            title="Light Novels & Web Novels"
            items={novels}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] rounded-2xl bg-white/[0.05] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl glass-surface p-10 text-center text-sm text-zinc-400">
              No entries returned for this category right now.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                {filtered.map((item) => (
                  <MediaCard key={item.slug} item={item} mediaType="manga" />
                ))}
              </div>
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingFilter}
                  className="glass-btn px-6 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  {loadingFilter ? 'Loading...' : 'Load more'}
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};
