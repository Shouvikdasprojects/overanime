import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaCard } from './MediaCard';
import { getDisplayTitle } from '../lib/aniNexusClient';
import type { FranchiseSummary, MangaEntry } from '../types/aninexus';

interface MediaRowProps {
  title: string;
  items: Array<FranchiseSummary | MangaEntry>;
  mediaType: 'anime' | 'manga';
  viewMoreTo?: string;
  loading?: boolean;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  items,
  mediaType,
  viewMoreTo,
  loading = false,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const uniqueItems = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<FranchiseSummary | MangaEntry> = [];
    for (const item of items) {
      const normTitle = getDisplayTitle(item.titles)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      const key = normTitle || item.slug;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
    return out;
  }, [items]);

  const scrollBy = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 820), behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative mx-auto max-w-[1440px] px-4 sm:px-8 py-5 sm:py-7 details-fade-up"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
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

        <div className="hidden sm:flex items-center gap-2">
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
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="w-[145px] sm:w-[178px] aspect-[2/3] shrink-0 rounded-2xl bg-white/[0.05] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory"
        >
          {uniqueItems.map((item) => (
            <MediaCard
              key={item.slug}
              item={item}
              mediaType={mediaType}
              className="w-[142px] sm:w-[174px] snap-start"
            />
          ))}
        </div>
      )}
    </section>
  );
};
