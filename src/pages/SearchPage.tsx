import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { fetchMangaCatalog, searchAnime } from '../lib/aniNexusClient';
import type { FranchiseSummary, MangaEntry } from '../types/aninexus';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const type = (searchParams.get('type') === 'manga' ? 'manga' : 'anime') as 'anime' | 'manga';

  const [items, setItems] = useState<Array<FranchiseSummary | MangaEntry>>([]);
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
        if (type === 'anime') {
          const res = await searchAnime(query, 24);
          if (!cancelled) setItems(res.results || []);
        } else {
          const res = await fetchMangaCatalog({ q: query, limit: 24 });
          if (!cancelled) setItems(Array.isArray(res) ? res : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, type]);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-sky-300">Search Results</p>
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
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-2xl bg-white/[0.05] animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl glass-surface p-10 text-center text-sm text-zinc-400">
            No {type} results found for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {items.map((item) => (
              <MediaCard key={item.slug} item={item} mediaType={type} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
