import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Check, Info, Play, Plus, Star } from 'lucide-react';
import {
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  getWatchHref,
} from '../lib/anilistClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { AniListMedia } from '../types/anilist';

interface MediaCardProps {
  item: AniListMedia;
  mediaType: 'anime' | 'manga';
  className?: string;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  mediaType,
  className = '',
}) => {
  const navigate = useNavigate();
  useBrowserLibrary();

  const title = getDisplayTitle(item.title);
  const poster = getPosterImage(item);
  const score = getScoreText(item);
  const saved = isInWatchlist(item.id, mediaType);
  const year = getMediaYear(item);
  const format = getFormatLabel(item);
  const isManga = mediaType === 'manga';
  const countLabel = isManga
    ? item.chapters
      ? `${item.chapters} ch`
      : item.volumes
        ? `${item.volumes} vol`
        : null
    : item.episodes
      ? `${item.episodes} ep`
      : item.nextAiringEpisode
        ? `Ep ${item.nextAiringEpisode.episode}`
        : null;

  const detailHref = getMediaHref(item);
  const actionHref = isManga ? detailHref : getWatchHref(item, 1, 'sub');

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWatchlistItem({
      id: item.id,
      mediaType,
      title,
      poster,
      format,
      year,
      score,
      totalUnits: isManga ? item.chapters : item.episodes,
    });
    showToast(
      added ? `Saved "${title}" to your library.` : `Removed "${title}" from library.`,
      added ? 'success' : 'default'
    );
  };

  return (
    <div className={`group relative flex flex-col shrink-0 select-none ${className}`}>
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

        {/* Top pills */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
          <span className="rounded-full border border-white/15 bg-black/68 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-100">
            {format}
          </span>
          {score && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/68 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
              {score}
            </span>
          )}
        </div>

        {/* Desktop hover overlay */}
        <div className="hidden md:flex absolute inset-0 flex-col justify-end bg-gradient-to-t from-[#050507] via-[#050507]/65 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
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
              aria-label={saved ? `Remove ${title} from library` : `Save ${title} to library`}
              className={`glass-btn h-8 w-8 p-0 cursor-pointer ${
                saved ? '!border-sky-400/70 !bg-sky-400/25 !text-sky-200' : ''
              }`}
            >
              {saved ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>

            <Link
              to={detailHref}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Details for ${title}`}
              className="glass-btn h-8 w-8 p-0 ml-auto"
            >
              <Info className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Saved badge for touch devices */}
        {saved && (
          <div className="md:hidden absolute bottom-2 right-2 h-6 w-6 rounded-full bg-sky-400 text-zinc-950 flex items-center justify-center shadow">
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </div>
        )}
      </div>

      <Link
        to={detailHref}
        className="mt-2 px-0.5 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 hover:text-white transition-colors"
      >
        {title}
      </Link>
      {countLabel && (
        <span className="px-0.5 text-[11px] text-zinc-500">
          {[year, countLabel].filter(Boolean).join(' • ')}
        </span>
      )}
    </div>
  );
};
