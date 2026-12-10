import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Trash2 } from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';
import { Top10Row } from '../components/Top10Row';
import { MediaRow } from '../components/MediaRow';
import { fetchSeasonalNow, fetchTopAnime } from '../lib/aniNexusClient';
import { removeHistoryItem, useBrowserLibrary } from '../lib/storage';
import type { FranchiseSummary } from '../types/aninexus';

export const AnimeHomePage: React.FC = () => {
  const [trending, setTrending] = useState<FranchiseSummary[]>([]);
  const [popular, setPopular] = useState<FranchiseSummary[]>([]);
  const [rated, setRated] = useState<FranchiseSummary[]>([]);
  const [seasonal, setSeasonal] = useState<FranchiseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { history } = useBrowserLibrary();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [tr, pop, rat, sea] = await Promise.all([
          fetchTopAnime('trending', 20, 1),
          fetchTopAnime('popular', 20, 1),
          fetchTopAnime('rated', 20, 1),
          fetchSeasonalNow(20, 1),
        ]);
        if (cancelled) return;
        setTrending(tr.franchises || []);
        setPopular(pop.franchises || []);
        setRated(rat.franchises || []);
        setSeasonal(sea.franchises || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to reach AniNexus API. Please try again.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const animeHistory = history.filter((h) => h.mediaType === 'anime');

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      <HeroCarousel items={trending} mediaType="anime" loading={loading} />

      {error && (
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
            <strong>AniNexus API Notice:</strong> {error}
          </div>
        </div>
      )}

      {/* Browser-Saved Continue Watching */}
      {animeHistory.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-8 pb-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">Continue Watching</h2>
            <Link to="/watchlist" className="text-xs text-sky-300 hover:text-sky-200">
              Manage in Browser →
            </Link>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2 snap-x">
            {animeHistory.slice(0, 10).map((item) => (
              <div
                key={item.slug}
                className="group relative w-[240px] sm:w-[270px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b11] transition hover:-translate-y-1.5 hover:border-white/25"
              >
                <Link
                  to={`/watch/${item.slug}?ep=${item.episode || 1}&language=${item.language || 'sub'}`}
                  className="block relative aspect-video overflow-hidden"
                >
                  <img
                    src={item.backdrop || item.poster}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                      <p className="text-[11px] text-sky-300">
                        EP {item.episode || 1} • {(item.language || 'sub').toUpperCase()}
                      </p>
                    </div>
                    <span className="glass-btn glass-btn--bright h-8 w-8 p-0 shrink-0">
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => removeHistoryItem(item.slug, 'anime')}
                  aria-label={`Remove ${item.title} from history`}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 rounded-full bg-black/70 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <Top10Row title="TOP 10 CONTENT TODAY" items={trending} mediaType="anime" loading={loading} />

      <MediaRow
        title="Popular"
        items={popular}
        mediaType="anime"
        viewMoreTo="/catalog/popular"
        loading={loading}
      />

      <MediaRow
        title="Trending"
        items={trending}
        mediaType="anime"
        viewMoreTo="/catalog/trending"
        loading={loading}
      />

      <MediaRow
        title="Top Rated"
        items={rated}
        mediaType="anime"
        viewMoreTo="/catalog/rated"
        loading={loading}
      />

      <MediaRow
        title="Seasonal"
        items={seasonal}
        mediaType="anime"
        viewMoreTo="/catalog/seasonal"
        loading={loading}
      />
    </div>
  );
};
