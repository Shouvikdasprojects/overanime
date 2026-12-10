import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaCard } from './MediaCard';
import { getDisplayTitle } from '../lib/aniNexusClient';
import type { FranchiseSummary, MangaEntry } from '../types/aninexus';

interface Top10RowProps {
  title?: string;
  items: Array<FranchiseSummary | MangaEntry>;
  mediaType: 'anime' | 'manga';
  loading?: boolean;
}

export const Top10Row: React.FC<Top10RowProps> = ({
  title = 'TOP 10 CONTENT TODAY',
  items,
  mediaType,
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
    return out.slice(0, 10);
  }, [items]);

  const scrollBy = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.78, 760), behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      className="relative mx-auto max-w-[1440px] px-4 sm:px-8 py-6 sm:py-8 details-fade-up"
    >
      <div className="mb-4 sm:mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-5 w-1 rounded-full bg-gradient-to-b from-white to-sky-400" />
          <h2 className="font-heading text-2xl sm:text-3xl tracking-wide text-white uppercase">
            {title}
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Scroll left"
            className="glass-btn h-9 w-9 p-0 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Scroll right"
            className="glass-btn h-9 w-9 p-0 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex gap-6 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="w-[155px] sm:w-[190px] aspect-[2/3] shrink-0 rounded-2xl bg-white/[0.05] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-4 sm:gap-7 overflow-x-auto pb-3 scroll-smooth snap-x snap-mandatory"
        >
          {uniqueItems.map((item, idx) => (
            <div
              key={item.slug}
              className="group top10-card-wrap relative flex items-end shrink-0 w-[180px] sm:w-[224px] pl-10 sm:pl-13 snap-start"
            >
              <span
                aria-hidden="true"
                className="top10-rank pointer-events-none absolute left-0 bottom-7 z-0 select-none"
              >
                {idx + 1}
              </span>
              <div className="relative z-10 w-[140px] sm:w-[172px] shrink-0">
                <MediaCard item={item} mediaType={mediaType} className="w-full" />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
