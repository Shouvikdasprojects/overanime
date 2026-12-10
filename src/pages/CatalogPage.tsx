import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { fetchSeasonalNow, fetchTopAnime } from '../lib/aniNexusClient';
import type { FranchiseSummary } from '../types/aninexus';

const TITLES: Record<string, string> = {
  popular: 'Popular Anime',
  trending: 'Trending Anime',
  rated: 'Top Rated Anime',
  seasonal: 'Seasonal Anime',
};

export const CatalogPage: React.FC = () => {
  const { type = 'popular' } = useParams();
  const [items, setItems] = useState<FranchiseSummary[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadPage = async (targetPage: number, append: boolean) => {
    try {
      let list: FranchiseSummary[] = [];
      if (type === 'seasonal') {
        const res = await fetchSeasonalNow(20, targetPage);
        list = res.franchises || [];
      } else {
        const safeType =
          type === 'trending' || type === 'rated' || type === 'popular' ? type : 'popular';
        const res = await fetchTopAnime(safeType, 20, targetPage);
        list = res.franchises || [];
      }
      setItems((prev) => (append ? [...prev, ...list] : list));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setPage(1);
    loadPage(1, false);
  }, [type]);

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    setLoadingMore(true);
    loadPage(next, true);
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px]">
        <h1 className="font-heading text-4xl sm:text-5xl text-white mb-8">
          {TITLES[type] || 'Anime Catalog'}
        </h1>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-2xl bg-white/[0.05] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {items.map((item, idx) => (
                <MediaCard key={`${item.slug}-${idx}`} item={item} mediaType="anime" />
              ))}
            </div>

            {items.length >= 20 && (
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
