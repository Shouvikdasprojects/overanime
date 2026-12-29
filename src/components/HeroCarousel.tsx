import React, { useEffect, useRef, useState } from 'react';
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
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  getWatchHref,
  stripHtml,
} from '../lib/anilistClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { AniListMedia } from '../types/anilist';

interface HeroCarouselProps {
  items: AniListMedia[];
  mediaType: 'anime' | 'manga';
  loading?: boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  items,
  mediaType,
  loading = false,
}) => {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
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

  const goNext = () => setIndex((i) => (i + 1) % slides.length);
  const goPrev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (loading || slides.length === 0) {
    return (
      <section className="relative h-[82svh] sm:h-[88svh] min-h-[500px] max-h-[820px] w-full overflow-hidden bg-[#050507] flex items-end liquid-skeleton--hero">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-sky-500/12 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 right-0 h-80 w-80 rounded-full bg-indigo-500/12 blur-3xl" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8 pb-14 space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-32 liquid-skeleton liquid-skeleton--pill" />
            <div className="h-6 w-16 liquid-skeleton liquid-skeleton--pill" />
            <div className="h-6 w-20 liquid-skeleton liquid-skeleton--pill" />
          </div>
          <div className="h-12 sm:h-14 w-3/4 max-w-xl rounded-2xl liquid-skeleton" />
          <div className="h-4 w-2/3 max-w-lg rounded-full liquid-skeleton liquid-skeleton--pill" />
          <div className="h-4 w-1/2 max-w-md rounded-full liquid-skeleton liquid-skeleton--pill" />
          <div className="flex items-center gap-3 pt-2">
            <div className="h-11 w-36 liquid-skeleton liquid-skeleton--pill" />
            <div className="h-11 w-32 liquid-skeleton liquid-skeleton--pill" />
            <div className="h-11 w-11 liquid-skeleton liquid-skeleton--pill" />
          </div>
        </div>
      </section>
    );
  }

  const current = slides[index % slides.length];
  const title = getDisplayTitle(current.title);
  const backdrop = getBackdropImage(current);
  const poster = getPosterImage(current);
  const score = getScoreText(current);
  const year = getMediaYear(current);
  const format = getFormatLabel(current);
  const isManga = mediaType === 'manga';
  const synopsis = stripHtml(current.description);
  const countText = isManga
    ? current.chapters
      ? `${current.chapters} Chapters`
      : current.volumes
        ? `${current.volumes} Volumes`
        : format
    : current.episodes
      ? `${current.episodes} Episodes`
      : current.nextAiringEpisode
        ? `Ep ${current.nextAiringEpisode.episode} Airing`
        : format;

  const saved = isInWatchlist(current.id, mediaType);
  const detailHref = getMediaHref(current);
  const playHref = isManga ? detailHref : getWatchHref(current, 1, 'sub');

  const handleWatchlist = () => {
    const added = toggleWatchlistItem({
      id: current.id,
      mediaType,
      title,
      poster,
      format,
      year,
      score,
      totalUnits: isManga ? current.chapters : current.episodes,
    });
    showToast(
      added ? `Saved "${title}" to your library.` : `Removed "${title}" from library.`,
      added ? 'success' : 'default'
    );
  };

  return (
    <section
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative h-[82svh] sm:h-[88svh] min-h-[500px] max-h-[850px] w-full overflow-hidden bg-[#050507] select-none"
    >
      {/* Backdrop */}
      <div key={`${current.id}-${index}`} className="absolute inset-0">
        <img
          src={backdrop}
          alt={title}
          className="hero-zoom h-full w-full object-cover object-center opacity-75"
          decoding="async"
        />
      </div>

      {/* Cinemascope Dark Scrims */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/45 to-[#050507]/55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/55 to-transparent" />

      {/* Content */}
      <div
        key={`content-${current.id}-${index}`}
        className="hero-content-in relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 sm:px-8 pb-12 sm:pb-16 pt-24"
      >
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-200">
            <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-sky-200">
              {isManga ? format : `FEATURED • ${format}`}
            </span>
            {year && (
              <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5">
                {year}
              </span>
            )}
            <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5">
              {countText}
            </span>
            {score && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/50 px-2.5 py-0.5 text-amber-300">
                <Star className="h-3 w-3 fill-amber-300" />
                {score}
              </span>
            )}
          </div>

          <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl text-white drop-shadow-lg mb-3 line-clamp-2">
            {title}
          </h1>

          {synopsis && (
            <p className="text-sm sm:text-base text-zinc-300/95 line-clamp-3 leading-relaxed mb-6 max-w-xl">
              {synopsis}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              to={playHref}
              className="glass-btn glass-btn--bright px-5 sm:px-6 py-3 text-sm font-semibold"
            >
              {isManga ? (
                <>
                  <BookOpen className="h-4 w-4" />
                  Explore Details
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  Watch Trailer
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

        {/* Bottom Controls */}
        {slides.length > 1 && (
          <div className="mt-7 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
              {slides.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Slide ${i + 1}: ${getDisplayTitle(s.title)}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                      active
                        ? 'w-7 bg-white shadow-[0_0_10px_rgba(255,255,255,0.55)]'
                        : 'w-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="glass-btn h-10 w-10 p-0 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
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
