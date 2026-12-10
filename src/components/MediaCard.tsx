import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Check, Info, Play, Plus, Star } from 'lucide-react';
import {
  getBestScore,
  getDisplayTitle,
  getPosterImage,
  getReleaseYear,
} from '../lib/aniNexusClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { FranchiseSummary, MangaEntry } from '../types/aninexus';

interface MediaCardProps {
  item: FranchiseSummary | MangaEntry;
  mediaType: 'anime' | 'manga';
  className?: string;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  mediaType,
  className = '',
}) => {
  const navigate = useNavigate();
  useBrowserLibrary(); // subscribe to watchlist updates

  const title = getDisplayTitle(item.titles);
  const poster = getPosterImage(item.images);
  const score = getBestScore(item);
  const saved = isInWatchlist(item.slug, mediaType);

  const isManga = mediaType === 'manga';
  const mangaItem = item as MangaEntry;
  const animeItem = item as FranchiseSummary;

  const year = isManga ? mangaItem.releaseYear ?? null : getReleaseYear(animeItem);
  const format = isManga
    ? mangaItem.type?.replace('_', ' ') || 'MANGA'
    : animeItem.timeline?.[0]?.format || 'TV';
  const countLabel = isManga
    ? mangaItem.chapters
      ? `${mangaItem.chapters} ch`
      : null
    : animeItem.totalEpisodes
      ? `${animeItem.totalEpisodes} ep`
      : null;

  const detailHref = isManga ? `/manga/${item.slug}` : `/anime/${item.slug}`;
  const actionHref = isManga ? `/manga/${item.slug}` : `/watch/${item.slug}?ep=1&language=sub`;

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWatchlistItem({
      slug: item.slug,
      mediaType,
      title,
      poster,
      format,
      year,
      score,
    });
    showToast(
      added ? `Saved "${title}" to your browser watchlist.` : `Removed "${title}" from watchlist.`,
      added ? 'success' : 'default'
    );
  };

  return (
    <div
      className={`group relative flex flex-col shrink-0 select-none ${className}`}
    >
      <div
        onClick={() => navigate(detailHref)}
        role="link"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') navigate(detailHref);
        }}
        className="poster-card relative aspect-[2/3] w-full overflow-hidden rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <img
          src={poster}
          alt={title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />

        {/* Top-left format / score pill */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
          <span className="rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-100 backdrop-blur-md">
            {format}
          </span>
          {score && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
              <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
              {score}
            </span>
          )}
        </div>

        {/* Hover / Focus Overlay with Action Buttons (OFFAnime Style) */}
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#050507] via-[#050507]/65 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
          <p className="font-heading text-base leading-tight text-white line-clamp-2 mb-1">
            {title}
          </p>
          <p className="text-[11px] text-zinc-300/90 mb-2.5 truncate">
            {[format, year, countLabel].filter(Boolean).join(' • ')}
          </p>

          <div className="flex items-center gap-1.5">
            <Link
              to={actionHref}
              onClick={(e) => e.stopPropagation()}
              aria-label={isManga ? `Read ${title}` : `Play ${title}`}
              className="glass-btn glass-btn--bright h-8 w-8 p-0 text-zinc-950"
              title={isManga ? 'View Chapters' : 'Watch Trailer / Info'}
            >
              {isManga ? (
                <BookOpen className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </Link>

            <button
              type="button"
              onClick={handleToggleWatchlist}
              aria-label={saved ? `Remove ${title} from watchlist` : `Save ${title} to watchlist`}
              className={`glass-btn h-8 w-8 p-0 cursor-pointer ${
                saved ? '!border-sky-400/70 !bg-sky-400/25 !text-sky-200' : ''
              }`}
              title={saved ? 'Saved in Browser' : 'Save to Watchlist'}
            >
              {saved ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>

            <Link
              to={detailHref}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Details for ${title}`}
              className="glass-btn h-8 w-8 p-0 ml-auto"
              title="More Info"
            >
              <Info className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Subtle title below card for mobile & quick scan */}
      <Link
        to={detailHref}
        className="mt-2 px-0.5 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 hover:text-white transition-colors"
      >
        {title}
      </Link>
    </div>
  );
};
