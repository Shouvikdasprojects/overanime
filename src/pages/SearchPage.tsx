import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { discoverMedia } from '../lib/anilistClient';
import type { AniListMedia } from '../types/anilist';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const type = (searchParams.get('type') === 'manga' ? 'manga' : 'anime') as 'anime' | 'manga';

  const [items, setItems] = useState<AniListMedia[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!query.trim()) {
      setItems([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await discoverMedia({
          type: type === 'anime' ? 'ANIME' : 'MANGA',
          search: query.trim(),
          sort: ['SEARCH_MATCH', 'POPULARITY_DESC'],
          perPage: 25,
        });
        if (!cancelled) setItems(res.media || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, type]);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-sky-300">AniList Search Results</p>
            <h1 className="font-heading text-3xl sm:text-5xl text-white mt-1">
              {query ? `“${query}”` : 'Search Catalog'}
            </h1>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-white/[0.05] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setSearchParams({ q: query, type: 'anime' })}
              className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer ${
                type === 'anime' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
              }`}
            >
              Anime
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ q: query, type: 'manga' })}
              className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer ${
                type === 'manga' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
              }`}
            >
              Manga &amp; Novels
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-[2/3] rounded-2xl liquid-skeleton" />
                <div className="h-3.5 w-4/5 rounded-full liquid-skeleton liquid-skeleton--pill" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl glass-surface p-10 text-center text-sm text-zinc-400">
            No {type} results found for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {items.map((item) => (
              <MediaCard key={item.id} item={item} mediaType={type} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
