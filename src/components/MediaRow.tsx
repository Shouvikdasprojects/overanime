import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaCard } from './MediaCard';
import type { AniListMedia } from '../types/anilist';

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: AniListMedia[];
  mediaType: 'anime' | 'manga';
  viewMoreTo?: string;
  loading?: boolean;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  subtitle,
  items,
  mediaType,
  viewMoreTo,
  loading = false,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const uniqueItems = useMemo(() => {
    const seen = new Set<number>();
    const out: AniListMedia[] = [];
    for (const item of items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        out.push(item);
      }
    }
    return out;
  }, [items]);

  const scrollBy = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.82, 820), behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section className="cv-auto relative mx-auto max-w-[1440px] px-4 sm:px-8 py-5 sm:py-6 details-fade-up">
      <div className="mb-3.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">{title}</h2>
            {viewMoreTo && (
              <Link
                to={viewMoreTo}
                className="glass-btn px-3 py-1 text-xs font-medium text-zinc-200 hover:text-white"
              >
                View more
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="glass-btn h-8 w-8 p-0 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="glass-btn h-8 w-8 p-0 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex gap-3.5 sm:gap-4 overflow-hidden">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="w-[138px] sm:w-[174px] shrink-0 space-y-2.5">
              <div className="aspect-[2/3] w-full rounded-2xl liquid-skeleton" />
              <div className="h-3.5 w-4/5 rounded-full liquid-skeleton liquid-skeleton--pill" />
              <div className="h-2.5 w-1/2 rounded-full liquid-skeleton liquid-skeleton--pill" />
            </div>
          ))}
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
        >
          {uniqueItems.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              mediaType={mediaType}
              className="w-[138px] sm:w-[174px] snap-start"
            />
          ))}
        </div>
      )}
    </section>
  );
};
