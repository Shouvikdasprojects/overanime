import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home, Search } from 'lucide-react';
import { fetchAnimeHomeBundle, getDisplayTitle, getMediaHref, getPosterImage } from '../lib/anilistClient';
import { useSeo } from '../lib/seo';
import type { AniListMedia } from '../types/anilist';

interface NotFoundPageProps {
  onOpenSearch?: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onOpenSearch }) => {
  const navigate = useNavigate();
  const [posters, setPosters] = useState<AniListMedia[]>([]);

  useSeo({
    title: '404 — Lost in the Anime Universe',
    description: 'The page you are looking for could not be found on OverAnime.',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    (async () => {
      try {
        const bundle = await fetchAnimeHomeBundle();
        const combined = [...bundle.trending, ...bundle.popular, ...bundle.rated];
        const unique = Array.from(new Map(combined.map((m) => [m.id, m])).values()).slice(0, 24);
        if (!cancelled) setPosters(unique);
      } catch {
        // graceful fallback with glowing glass backdrop
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const columns = useMemo(() => {
    if (posters.length === 0) return [];
    const cols: AniListMedia[][] = [[], [], [], [], [], []];
    posters.forEach((m, i) => cols[i % cols.length].push(m));
    return cols;
  }, [posters]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#050507] flex items-center justify-center px-4 py-28">
      {/* Animated Floating Wall of Real Anime Posters */}
      {columns.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 h-[200%] -rotate-3 scale-110">
            {columns.map((col, ci) => {
              const items = [...col, ...col];
              const isUp = ci % 2 === 0;
              return (
                <div
                  key={ci}
                  className={`flex flex-col gap-3 sm:gap-4 ${
                    isUp ? 'poster-wall-up' : 'poster-wall-down'
                  } ${ci >= 3 ? 'hidden sm:flex' : ''} ${ci >= 4 ? 'hidden lg:flex' : ''}`}
                >
                  {items.map((m, idx) => (
                    <div
                      key={`${m.id}-${idx}`}
                      className="aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 shadow-xl shrink-0"
                    >
                      <img
                        src={getPosterImage(m)}
                        alt={getDisplayTitle(m.title)}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ambient Glow Orbs */}
      <div className="pointer-events-none absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-sky-500/20 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-indigo-500/20 blur-[120px]" />

      {/* Center Dark Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,5,7,0.72)_0%,rgba(5,5,7,0.92)_75%)]" />

      {/* Liquid Glass 404 Card */}
      <div className="relative z-10 max-w-xl w-full rounded-[2rem] border border-white/20 bg-[#0a0a12]/72 backdrop-blur-2xl p-7 sm:p-10 text-center shadow-[0_30px_90px_rgba(0,0,0,0.85)] space-y-6 animate-page-enter">
        <div className="animate-float-bob">
          <p className="font-black text-7xl sm:text-8xl md:text-9xl leading-none tracking-tight bg-gradient-to-br from-white via-sky-300 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(56,189,248,0.4)] select-none">
            404
          </p>
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-3xl sm:text-4xl text-white">
            Lost in Another Dimension
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed max-w-md mx-auto">
            Looks like this page got isekai&apos;d! Head back home, explore trending anime, or
            search for your next favorite show.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link to="/anime" className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold">
            <Home className="h-4 w-4" />
            Go Home
          </Link>

          <Link to="/catalog/discover" className="glass-btn px-5 py-3 text-sm font-medium">
            <Compass className="h-4 w-4 text-sky-300" />
            Discover
          </Link>

          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="glass-btn px-5 py-3 text-sm font-medium cursor-pointer"
            >
              <Search className="h-4 w-4 text-sky-300" />
              Search
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="glass-btn px-4 py-3 text-sm font-medium cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        {/* Clickable quick picks */}
        {posters.length > 0 && (
          <div className="border-t border-white/10 pt-5 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              Try Something Trending Instead
            </p>
            <div className="flex items-center justify-center gap-2">
              {posters.slice(0, 5).map((m) => (
                <Link
                  key={m.id}
                  to={getMediaHref(m)}
                  title={getDisplayTitle(m.title)}
                  className="w-12 sm:w-14 aspect-[2/3] overflow-hidden rounded-xl border border-white/15 hover:border-sky-400/70 hover:-translate-y-1 transition shrink-0"
                >
                  <img
                    src={getPosterImage(m)}
                    alt={getDisplayTitle(m.title)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
