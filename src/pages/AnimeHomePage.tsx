import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Play, Trash2 } from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';
import { Top10Row } from '../components/Top10Row';
import { MediaRow } from '../components/MediaRow';
import {
  ANILIST_GENRES,
  fetchAiringSchedule,
  fetchAnimeHomeBundle,
  formatCountdown,
  getDisplayTitle,
  getMediaHref,
  getPosterImage,
  registerSlug,
  slugify,
} from '../lib/anilistClient';
import { removeHistoryItem, useBrowserLibrary } from '../lib/storage';
import type { AiringScheduleEntry, AnimeHomeBundle } from '../types/anilist';

export const AnimeHomePage: React.FC = () => {
  const [bundle, setBundle] = useState<AnimeHomeBundle | null>(null);
  const [schedule, setSchedule] = useState<AiringScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { history } = useBrowserLibrary();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [homeData, schedData] = await Promise.all([
          fetchAnimeHomeBundle(),
          fetchAiringSchedule(3, 18).catch(() => []),
        ]);
        if (cancelled) return;
        setBundle(homeData);
        setSchedule(schedData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to reach AniList API. Please check your connection and try again.'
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
  const seasonLabel = bundle
    ? `${bundle.season.charAt(0) + bundle.season.slice(1).toLowerCase()} ${bundle.year}`
    : 'This Season';
  const nextSeasonLabel = bundle
    ? `${bundle.nextSeason.charAt(0) + bundle.nextSeason.slice(1).toLowerCase()} ${bundle.nextYear}`
    : 'Next Season';

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      <HeroCarousel items={bundle?.trending || []} mediaType="anime" loading={loading} />

      {error && (
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong>AniList API Notice:</strong> {error}
            </span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="glass-btn px-4 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Quick Browse by Genre Pills */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6 pb-2">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <Link
            to="/catalog/discover"
            className="shrink-0 rounded-full border border-sky-400/35 bg-sky-400/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/25 transition"
          >
            All Filters
          </Link>
          {ANILIST_GENRES.map((genre) => (
            <Link
              key={genre}
              to={`/catalog/discover?genre=${encodeURIComponent(genre)}&type=anime`}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/25 hover:bg-white/10 hover:text-white transition"
            >
              {genre}
            </Link>
          ))}
        </div>
      </section>

      {/* Browser-Saved Continue Watching */}
      {animeHistory.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-6 pb-2">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">Continue Watching</h2>
            <Link to="/watchlist" className="text-xs text-sky-300 hover:text-sky-200">
              Manage Library →
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {animeHistory.slice(0, 10).map((item) => {
              const slug = slugify(item.title);
              registerSlug('anime', slug, item.id);
              return (
              <div
                key={item.id}
                className="group relative w-[235px] sm:w-[265px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b11] transition hover:border-white/25"
              >
                <Link
                  to={`/watch/${slug}?ep=${item.episode || 1}&language=${item.language || 'sub'}`}
                  className="block relative aspect-video overflow-hidden"
                >
                  <img
                    src={item.backdrop || item.poster}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
                  onClick={() => removeHistoryItem(item.id, 'anime')}
                  aria-label={`Remove ${item.title} from history`}
                  className="absolute top-2 right-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity h-7 w-7 rounded-full bg-black/75 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              );
            })}
          </div>
        </section>
      )}

      <Top10Row
        title="TOP 10 TRENDING TODAY"
        items={bundle?.trending || []}
        mediaType="anime"
        loading={loading}
      />

      {/* Airing Soon Strip */}
      {schedule.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-5 sm:py-6">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-5 w-5 text-sky-400" />
              <h2 className="font-heading text-2xl sm:text-3xl text-white">Airing Soon</h2>
            </div>
            <Link
              to="/schedule"
              className="glass-btn px-3.5 py-1.5 text-xs font-medium text-sky-200"
            >
              Full Schedule
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 snap-x">
            {schedule.slice(0, 12).map((entry) => {
              const t = getDisplayTitle(entry.media.title);
              return (
                <Link
                  key={entry.id}
                  to={getMediaHref(entry.media)}
                  className="w-[235px] sm:w-[260px] shrink-0 snap-start flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0b12] p-2.5 hover:border-sky-400/40 active:scale-[0.98] transition"
                >
                  <img
                    src={getPosterImage(entry.media)}
                    alt={t}
                    loading="lazy"
                    className="h-16 w-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-semibold text-white line-clamp-1">{t}</p>
                    <p className="text-[11px] text-zinc-400">Episode {entry.episode}</p>
                    <span className="inline-block rounded-full bg-sky-400/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                      {formatCountdown(entry.timeUntilAiring)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <MediaRow
        title="Popular Anime"
        subtitle="All-time fan favorites on AniList"
        items={bundle?.popular || []}
        mediaType="anime"
        viewMoreTo="/catalog/popular"
        loading={loading}
      />

      <MediaRow
        title={`Seasonal • ${seasonLabel}`}
        subtitle="Hottest shows airing right now"
        items={bundle?.seasonal || []}
        mediaType="anime"
        viewMoreTo="/catalog/seasonal"
        loading={loading}
      />

      <MediaRow
        title="Top Rated"
        subtitle="Highest community scores of all time"
        items={bundle?.rated || []}
        mediaType="anime"
        viewMoreTo="/catalog/rated"
        loading={loading}
      />

      <MediaRow
        title={`Upcoming • ${nextSeasonLabel}`}
        subtitle="Most anticipated releases coming next"
        items={bundle?.upcoming || []}
        mediaType="anime"
        viewMoreTo="/catalog/upcoming"
        loading={loading}
      />

      <MediaRow
        title="Top Anime Movies"
        subtitle="Feature films & theatrical masterpieces"
        items={bundle?.movies || []}
        mediaType="anime"
        viewMoreTo="/catalog/movies"
        loading={loading}
      />
    </div>
  );
};
