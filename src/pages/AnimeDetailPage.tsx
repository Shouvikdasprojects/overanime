import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  Plus,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  fetchSeriesAdaptations,
  fetchSeriesDetail,
  fetchSeriesEpisodes,
  fetchSeriesRecommendations,
  fetchSeriesTimeline,
  getBackdropImage,
  getBestScore,
  getDisplayTitle,
  getPosterImage,
  getReleaseYear,
} from '../lib/aniNexusClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { EpisodeItem, FranchiseDetail, TimelinePart } from '../types/aninexus';

export const AnimeDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  useBrowserLibrary();

  const [detail, setDetail] = useState<FranchiseDetail | null>(null);
  const [timeline, setTimeline] = useState<TimelinePart[]>([]);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [recommendations, setRecommendations] = useState<
    NonNullable<FranchiseDetail['recommendations']>
  >([]);
  const [adaptations, setAdaptations] = useState<
    Array<{ slug?: string; title?: string; type?: string; coverImage?: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showTrailer, setShowTrailer] = useState(false);
  const [muted, setMuted] = useState(true);
  const epScrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    setShowTrailer(false);
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [d, tl, epRes, recRes, adpRes] = await Promise.all([
          fetchSeriesDetail(slug),
          fetchSeriesTimeline(slug).catch(() => null),
          fetchSeriesEpisodes(slug).catch(() => null),
          fetchSeriesRecommendations(slug, 14).catch(() => null),
          fetchSeriesAdaptations(slug).catch(() => null),
        ]);
        if (cancelled) return;
        setDetail(d);
        setTimeline(tl?.timeline || d.timeline || []);
        setEpisodes(epRes?.episodes || tl?.timeline?.[0]?.episodes || []);
        setRecommendations(recRes?.recommendations || d.recommendations || []);
        setAdaptations(adpRes?.adaptations || []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load anime details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050507] pt-28 px-4 sm:px-8 max-w-[1440px] mx-auto space-y-6">
        <div className="h-[52vh] rounded-3xl bg-white/[0.05] animate-pulse" />
        <div className="h-10 w-72 rounded-xl bg-white/[0.05] animate-pulse" />
        <div className="h-24 max-w-2xl rounded-2xl bg-white/[0.05] animate-pulse" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="min-h-screen bg-[#050507] pt-32 px-4 text-center space-y-4">
        <h1 className="font-heading text-3xl text-white">Anime Not Found</h1>
        <p className="text-sm text-zinc-400">{error || 'Unable to load this series.'}</p>
        <Link to="/anime" className="glass-btn px-5 py-2.5 text-sm">
          Back to Anime
        </Link>
      </div>
    );
  }

  const title = getDisplayTitle(detail.titles);
  const backdrop = getBackdropImage(detail.images);
  const poster = getPosterImage(detail.images);
  const score = getBestScore(detail);
  const year = getReleaseYear(detail);
  const firstPart = timeline[0] || detail.timeline?.[0];
  const trailer = firstPart?.trailer;
  const saved = isInWatchlist(detail.slug, 'anime');

  const handleToggleSave = () => {
    const added = toggleWatchlistItem({
      slug: detail.slug,
      mediaType: 'anime',
      title,
      poster,
      format: firstPart?.format || 'TV',
      year,
      score,
    });
    showToast(
      added ? `Saved "${title}" to your browser watchlist.` : `Removed "${title}" from watchlist.`,
      added ? 'success' : 'default'
    );
  };

  const scrollEpisodes = (dir: number) => {
    epScrollerRef.current?.scrollBy({ left: dir * 640, behavior: 'smooth' });
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      {/* Hero Backdrop */}
      <section className="relative min-h-[70svh] flex items-end overflow-hidden pt-24 pb-12">
        <img
          src={backdrop}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/70 to-[#050507]/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/60 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4 details-fade-up">
            {/* Genre Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-200">
              {(detail.classification?.genres || []).slice(0, 5).map((g) => (
                <span
                  key={g.name}
                  className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 backdrop-blur-md"
                >
                  {g.name}
                </span>
              ))}
              {score && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-300" />
                  {score}
                </span>
              )}
            </div>

            {detail.images?.logo ? (
              <img
                src={detail.images.logo}
                alt={title}
                className="max-h-24 w-auto object-contain"
              />
            ) : (
              <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl text-white">
                {title}
              </h1>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/watch/${detail.slug}?ep=1&language=sub`}
                className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold"
              >
                <Play className="h-4 w-4 fill-current" />
                Play
              </Link>

              <button
                type="button"
                onClick={handleToggleSave}
                className={`glass-btn px-5 py-3 text-sm font-medium cursor-pointer ${
                  saved ? '!border-sky-400/60 !bg-sky-400/20 !text-sky-200' : ''
                }`}
              >
                {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {saved ? 'Saved in Browser' : 'Watch Later'}
              </button>

              {trailer?.embedUrl && (
                <button
                  type="button"
                  onClick={() => setShowTrailer((v) => !v)}
                  className="glass-btn px-5 py-3 text-sm font-medium cursor-pointer"
                >
                  {showTrailer ? (
                    <>
                      <X className="h-4 w-4" />
                      Close Trailer
                    </>
                  ) : (
                    <>
                      <Film className="h-4 w-4 text-sky-300" />
                      Watch Trailer
                    </>
                  )}
                </button>
              )}

              {showTrailer && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="glass-btn px-4 py-3 text-sm cursor-pointer"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {muted ? 'Unmute' : 'Mute'}
                </button>
              )}
            </div>

            {detail.overview && (
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
                {detail.overview.replace(/<[^>]+>/g, '')}
              </p>
            )}
          </div>

          {/* Right Metadata Glass Box */}
          <div className="lg:col-span-4">
            <div className="glass-surface rounded-3xl p-5 grid grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Status</p>
                <p className="mt-1 font-medium text-white">{firstPart?.status || 'Completed'}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Format</p>
                <p className="mt-1 font-medium text-white">{firstPart?.format || 'TV'}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Episodes</p>
                <p className="mt-1 font-medium text-white">
                  {detail.totalEpisodes || episodes.length || firstPart?.episodeCount || '—'}
                </p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Duration</p>
                <p className="mt-1 font-medium text-white">
                  {firstPart?.durationMinutes ? `${firstPart.durationMinutes} min` : '24 min'}
                </p>
              </div>
              {detail.studios && detail.studios.length > 0 && (
                <div className="col-span-2 border-t border-white/10 pt-3">
                  <p className="text-zinc-400 text-xs uppercase tracking-wider">Studios</p>
                  <p className="mt-1 font-medium text-sky-200">
                    {detail.studios.map((s) => s.name).join(', ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Inline Trailer Modal/Panel */}
      {showTrailer && (trailer?.embedUrl?.trim() || trailer?.id?.trim()) && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pb-8 details-fade-up">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl aspect-video max-h-[540px] w-full">
            <iframe
              src={`${
                trailer.embedUrl?.trim() ||
                `https://www.youtube.com/embed/${trailer.id?.trim()}`
              }?autoplay=1&mute=${muted ? 1 : 0}&rel=0`}
              title={`${title} Official Trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {/* Episodes Horizontal Carousel */}
      {episodes.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">
              Episodes ({episodes.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollEpisodes(-1)}
                aria-label="Scroll episodes left"
                className="glass-btn h-8 w-8 p-0 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollEpisodes(1)}
                aria-label="Scroll episodes right"
                className="glass-btn h-8 w-8 p-0 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={epScrollerRef}
            className="no-scrollbar flex gap-4 overflow-x-auto pb-2 scroll-smooth snap-x"
          >
            {episodes.slice(0, 40).map((ep) => {
              const epTitle =
                typeof ep.title === 'string'
                  ? ep.title
                  : ep.title?.english || ep.title?.romaji || `Episode ${ep.episodeNumber}`;
              return (
                <Link
                  key={`${ep.season || 1}-${ep.episodeNumber}`}
                  to={`/watch/${detail.slug}?ep=${ep.episodeNumber}&language=sub`}
                  className="group w-[240px] sm:w-[270px] shrink-0 snap-start rounded-2xl border border-white/10 bg-[#0b0b11] overflow-hidden transition hover:-translate-y-1 hover:border-white/25"
                >
                  <div className="relative aspect-video overflow-hidden bg-zinc-900">
                    <img
                      src={ep.thumbnail || backdrop}
                      alt={epTitle}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                      E{ep.episodeNumber}
                    </div>
                    {ep.durationMinutes && (
                      <div className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] text-zinc-200 backdrop-blur-md">
                        {ep.durationMinutes}m
                      </div>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-sm font-medium text-white line-clamp-1">{epTitle}</p>
                    {ep.synopsis && (
                      <p className="text-xs text-zinc-400 line-clamp-2">{ep.synopsis}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Seasons / Timeline */}
      {timeline.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white uppercase mb-4">
            Seasons &amp; Watch Order
          </h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {timeline.map((part, idx) => (
              <Link
                key={part.partId || idx}
                to={`/watch/${detail.slug}?ep=1&language=sub`}
                className="w-[155px] sm:w-[180px] shrink-0 rounded-2xl border border-white/10 bg-[#0b0b11] overflow-hidden transition hover:-translate-y-1 hover:border-white/25"
              >
                <div className="relative aspect-[2/3]">
                  <img
                    src={part.images?.poster || poster}
                    alt={part.partName || `Part ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      idx === 0
                        ? 'bg-white text-zinc-950'
                        : 'bg-black/75 text-zinc-200 border border-white/15'
                    }`}
                  >
                    {idx === 0 ? 'Part 1' : `Part ${idx + 1}`}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium text-white line-clamp-2">
                    {part.partName || `Season ${idx + 1}`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    {[part.format, part.year, part.episodeCount ? `${part.episodeCount} ep` : null]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Source Manga / Light Novel Adaptations */}
      {adaptations.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sky-400" />
            Source Manga &amp; Novels
          </h2>
          <div className="flex flex-wrap gap-4">
            {adaptations.map((ad, i) => (
              <Link
                key={ad.slug || i}
                to={ad.slug ? `/manga/${ad.slug}` : '/manga'}
                className="flex items-center gap-3 rounded-2xl glass-surface p-3 hover:border-sky-400/40 transition max-w-xs"
              >
                {ad.coverImage && (
                  <img
                    src={ad.coverImage}
                    alt={ad.title || 'Adaptation'}
                    className="h-16 w-11 rounded-lg object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-sky-300">
                    {ad.type || 'SOURCE'}
                  </p>
                  <p className="text-sm font-medium text-white truncate">
                    {ad.title || ad.slug}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Anime */}
      {recommendations.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Recommended Anime
          </h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {recommendations.map((rec) => (
              <Link
                key={rec.targetSlug}
                to={`/anime/${rec.targetSlug}`}
                className="w-[145px] sm:w-[170px] shrink-0 group"
              >
                <div className="poster-card aspect-[2/3] overflow-hidden rounded-2xl">
                  <img
                    src={rec.targetPoster || poster}
                    alt={rec.targetTitle}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                  {rec.targetTitle}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
