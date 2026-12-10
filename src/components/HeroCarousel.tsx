import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Plus,
  Star,
} from 'lucide-react';
import {
  getBackdropImage,
  getBestScore,
  getDisplayTitle,
  getPosterImage,
  getReleaseYear,
} from '../lib/aniNexusClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { FranchiseSummary, MangaEntry } from '../types/aninexus';

interface HeroCarouselProps {
  items: Array<FranchiseSummary | MangaEntry>;
  mediaType: 'anime' | 'manga';
  loading?: boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  items,
  mediaType,
  loading = false,
}) => {
  const [index, setIndex] = useState(0);
  useBrowserLibrary();

  const slides = items.slice(0, 7);

  useEffect(() => {
    setIndex(0);
  }, [mediaType, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (loading || slides.length === 0) {
    return (
      <section className="relative h-[88svh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-[#050507] flex items-end">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 pb-16 space-y-4">
          <div className="h-5 w-36 rounded-full bg-white/10 animate-pulse" />
          <div className="h-14 w-2/3 max-w-xl rounded-2xl bg-white/10 animate-pulse" />
          <div className="h-4 w-1/2 max-w-md rounded-full bg-white/10 animate-pulse" />
          <div className="relative h-1 w-48 overflow-hidden rounded-full bg-white/10">
            <div className="hero-loading-bar h-full w-1/3 rounded-full bg-sky-400/70" />
          </div>
        </div>
      </section>
    );
  }

  const current = slides[index % slides.length];
  const title = getDisplayTitle(current.titles);
  const backdrop = getBackdropImage(current.images);
  const poster = getPosterImage(current.images);
  const logo = current.images?.logo;
  const score = getBestScore(current);
  const isManga = mediaType === 'manga';
  const mangaItem = current as MangaEntry;
  const animeItem = current as FranchiseSummary;

  const year = isManga ? mangaItem.releaseYear ?? null : getReleaseYear(animeItem);
  const synopsis = (isManga ? mangaItem.synopsis : animeItem.overview) || '';
  const countText = isManga
    ? mangaItem.chapters
      ? `${mangaItem.chapters} Chapters`
      : mangaItem.status || 'Manga / Novel'
    : animeItem.totalEpisodes
      ? `${animeItem.totalEpisodes} Episodes`
      : 'Series';

  const saved = isInWatchlist(current.slug, mediaType);
  const detailHref = isManga ? `/manga/${current.slug}` : `/anime/${current.slug}`;
  const playHref = isManga ? `/manga/${current.slug}` : `/watch/${current.slug}?ep=1&language=sub`;

  const handleWatchlist = () => {
    const added = toggleWatchlistItem({
      slug: current.slug,
      mediaType,
      title,
      poster,
      format: isManga ? mangaItem.type : animeItem.timeline?.[0]?.format || 'TV',
      year,
      score,
    });
    showToast(
      added ? `Saved "${title}" to your browser watchlist.` : `Removed "${title}" from watchlist.`,
      added ? 'success' : 'default'
    );
  };

  return (
    <section className="relative h-[88svh] min-h-[540px] max-h-[860px] w-full overflow-hidden bg-[#050507]">
      {/* Backdrop with Ken Burns 9s zoom */}
      <div key={`${current.slug}-${index}`} className="absolute inset-0">
        <img
          src={backdrop}
          alt={title}
          className="hero-zoom h-full w-full object-cover object-center opacity-75"
        />
      </div>

      {/* Directional Cinemascope Dark Scrims */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/45 to-[#050507]/55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/55 to-transparent" />

      {/* Content */}
      <div
        key={`content-${current.slug}-${index}`}
        className="hero-content-in relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 sm:px-8 pb-14 sm:pb-18 pt-24"
      >
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-200">
            <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-sky-200 backdrop-blur-md">
              {isManga ? mangaItem.type?.replace('_', ' ') || 'MANGA' : 'FEATURED ANIME'}
            </span>
            {year && (
              <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 backdrop-blur-md">
                {year}
              </span>
            )}
            <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 backdrop-blur-md">
              {countText}
            </span>
            {score && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/45 px-2.5 py-0.5 text-amber-300 backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-300" />
                {score}
              </span>
            )}
          </div>

          {logo ? (
            <img
              src={logo}
              alt={title}
              className="mb-3 max-h-20 sm:max-h-24 w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl text-white drop-shadow-lg mb-3">
              {title}
            </h1>
          )}

          {synopsis && (
            <p className="text-sm sm:text-base text-zinc-300/95 line-clamp-3 leading-relaxed mb-6 max-w-xl">
              {synopsis.replace(/<[^>]+>/g, '')}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={playHref}
              className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold"
            >
              {isManga ? (
                <>
                  <BookOpen className="h-4 w-4" />
                  Read &amp; Chapters
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  Play Now
                </>
              )}
            </Link>

            <button
              type="button"
              onClick={handleWatchlist}
              className={`glass-btn px-5 py-3 text-sm font-medium cursor-pointer ${
                saved ? '!border-sky-400/60 !bg-sky-400/20 !text-sky-200' : ''
              }`}
            >
              {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saved ? 'Saved' : 'Watch Later'}
            </button>

            <Link
              to={detailHref}
              aria-label={`More details about ${title}`}
              className="glass-btn h-11 w-11 p-0"
              title="More Info"
            >
              <Info className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Bottom Controls: Dot Indicators & Prev/Next */}
        {slides.length > 1 && (
          <div className="mt-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
              {slides.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Slide ${i + 1}: ${getDisplayTitle(s.titles)}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      active
                        ? 'w-7 bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]'
                        : 'w-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
                aria-label="Previous slide"
                className="glass-btn h-10 w-10 p-0 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % slides.length)}
                aria-label="Next slide"
                className="glass-btn h-10 w-10 p-0 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
