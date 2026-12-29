import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CalendarClock,
  Check,
  ExternalLink,
  Film,
  Heart,
  Music,
  Play,
  Plus,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  fetchMediaBySlugOrId,
  formatCountdown,
  formatStatus,
  getBackdropImage,
  getCharacterHref,
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  getStaffHref,
  getTrailerEmbedUrl,
  getWatchHref,
  stripHtml,
} from '../lib/anilistClient';
import {
  getWatchlistEntry,
  toggleFavoriteItem,
  toggleWatchlistItem,
  upsertWatchlistItem,
  useBrowserLibrary,
  type WatchStatus,
} from '../lib/storage';
import { showToast } from '../lib/toast';
import { SITE_URL, useSeo } from '../lib/seo';
import type { AniListMediaDetail } from '../types/anilist';

const STATUS_LABELS: Record<WatchStatus, string> = {
  watching: 'Watching',
  plan: 'Plan to Watch',
  completed: 'Completed',
  on_hold: 'On Hold',
  dropped: 'Dropped',
};

export const AnimeDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  useBrowserLibrary();

  const [detail, setDetail] = useState<AniListMediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [muted, setMuted] = useState(true);
  const [relTab, setRelTab] = useState<'ALL' | 'MAIN' | 'SIDE' | 'MANGA' | 'MANHWA' | 'NOVEL'>('ALL');

  useSeo(
    detail
      ? {
          title: `${getDisplayTitle(detail.title)} — Watch Trailer, Episodes, Cast & Info`,
          description: stripHtml(detail.description) || `Explore ${getDisplayTitle(detail.title)} episodes, characters, voice actors, trailer and official streaming links on OverAnime.`,
          image: getBackdropImage(detail),
          path: `/anime/${slug}`,
          type: detail.format === 'MOVIE' ? 'video.movie' : 'video.tv_show',
          keywords: [getDisplayTitle(detail.title), detail.title.romaji || '', ...(detail.genres || []), 'anime', 'anilist'].filter(Boolean),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': detail.format === 'MOVIE' ? 'Movie' : 'TVSeries',
            name: getDisplayTitle(detail.title),
            alternateName: detail.title.native || detail.title.romaji || undefined,
            description: stripHtml(detail.description).slice(0, 300),
            image: getPosterImage(detail),
            genre: detail.genres || [],
            url: `${SITE_URL}/anime/${slug}`,
            aggregateRating: detail.averageScore
              ? {
                  '@type': 'AggregateRating',
                  ratingValue: (detail.averageScore / 10).toFixed(1),
                  bestRating: '10',
                  ratingCount: detail.popularity || 100,
                }
              : undefined,
          },
        }
      : {
          title: 'Anime Details',
          description: 'Explore anime details, characters, voice actors, trailer and official streaming links on OverAnime.',
          path: `/anime/${slug}`,
        }
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    setShowTrailer(false);
    if (!slug) {
      setError('Invalid anime.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const d = await fetchMediaBySlugOrId(slug, 'ANIME');
        if (!cancelled) setDetail(d);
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
      <div className="min-h-screen bg-[#050507] pt-24 px-4 sm:px-8 max-w-[1440px] mx-auto space-y-6">
        <div className="h-[48vh] rounded-3xl liquid-skeleton" />
        <div className="flex flex-wrap gap-2">
          <div className="h-7 w-20 liquid-skeleton liquid-skeleton--pill" />
          <div className="h-7 w-24 liquid-skeleton liquid-skeleton--pill" />
          <div className="h-7 w-16 liquid-skeleton liquid-skeleton--pill" />
        </div>
        <div className="h-10 w-72 rounded-xl liquid-skeleton" />
        <div className="h-24 max-w-2xl rounded-2xl liquid-skeleton" />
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

  const title = getDisplayTitle(detail.title);
  const backdrop = getBackdropImage(detail);
  const poster = getPosterImage(detail);
  const score = getScoreText(detail);
  const year = getMediaYear(detail);
  const format = getFormatLabel(detail);
  const description = stripHtml(detail.description);
  const trailerUrl = getTrailerEmbedUrl(detail.trailer, true, muted);
  const entry = getWatchlistEntry(detail.id, 'anime');
  const saved = Boolean(entry);
  const isFav = Boolean(entry?.favorite);

  const streamingLinks = (detail.externalLinks || []).filter(
    (l) => l.type === 'STREAMING' || /crunchyroll|netflix|hidive|hulu|disney|amazon|youtube|bilibili/i.test(l.site)
  );
  const relations = detail.relations?.edges || [];
  const episodesList = detail.streamingEpisodes || [];
  const characters = detail.characters?.edges || [];

  const mainAnimeRels = relations.filter(
    (r) => r.node.type === 'ANIME' && !['SIDE_STORY', 'SPIN_OFF'].includes(r.relationType || '')
  );
  const sideStoryRels = relations.filter(
    (r) => ['SIDE_STORY', 'SPIN_OFF'].includes(r.relationType || '')
  );
  const mangaRels = relations.filter(
    (r) =>
      r.node.type === 'MANGA' &&
      r.node.format !== 'NOVEL' &&
      !['KR', 'CN', 'TW'].includes(r.node.countryOfOrigin || '')
  );
  const manhwaRels = relations.filter(
    (r) =>
      r.node.type === 'MANGA' &&
      r.node.format !== 'NOVEL' &&
      ['KR', 'CN', 'TW'].includes(r.node.countryOfOrigin || '')
  );
  const novelRels = relations.filter(
    (r) => r.node.type === 'MANGA' && r.node.format === 'NOVEL'
  );

  const relationTabs = [
    { id: 'ALL' as const, label: 'All', count: relations.length },
    { id: 'MAIN' as const, label: 'Anime / Main Story', count: mainAnimeRels.length },
    { id: 'SIDE' as const, label: 'Side Stories', count: sideStoryRels.length },
    { id: 'MANGA' as const, label: 'Manga', count: mangaRels.length },
    { id: 'MANHWA' as const, label: 'Manhwa / Manhua', count: manhwaRels.length },
    { id: 'NOVEL' as const, label: 'Light Novels', count: novelRels.length },
  ].filter((t) => t.id === 'ALL' || t.count > 0);

  const visibleRelations =
    relTab === 'MAIN'
      ? mainAnimeRels
      : relTab === 'SIDE'
        ? sideStoryRels
        : relTab === 'MANGA'
          ? mangaRels
          : relTab === 'MANHWA'
            ? manhwaRels
            : relTab === 'NOVEL'
              ? novelRels
              : relations;
  const recs = (detail.recommendations?.nodes || [])
    .map((n) => n.mediaRecommendation)
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const baseItem = {
    id: detail.id,
    mediaType: 'anime' as const,
    title,
    poster,
    format,
    year,
    score,
    totalUnits: detail.episodes ?? null,
  };

  const handleToggleSave = () => {
    const added = toggleWatchlistItem(baseItem);
    showToast(
      added ? `Saved "${title}" to your library.` : `Removed "${title}" from library.`,
      added ? 'success' : 'default'
    );
  };

  const handleFavorite = () => {
    const fav = toggleFavoriteItem(baseItem);
    showToast(fav ? `Added "${title}" to favorites.` : `Removed from favorites.`, fav ? 'success' : 'default');
  };

  const handleStatusChange = (status: WatchStatus) => {
    upsertWatchlistItem({
      ...baseItem,
      status,
      progress:
        status === 'completed' && detail.episodes
          ? detail.episodes
          : entry?.progress ?? 0,
      favorite: entry?.favorite ?? false,
    });
    showToast(`Status set to ${STATUS_LABELS[status]}`, 'success');
  };

  const handleIncrementProgress = () => {
    const max = detail.episodes ?? 9999;
    const next = Math.min(max, (entry?.progress ?? 0) + 1);
    upsertWatchlistItem({
      ...baseItem,
      status: detail.episodes && next >= detail.episodes ? 'completed' : 'watching',
      progress: next,
      favorite: entry?.favorite ?? false,
    });
    showToast(`Progress updated: Ep ${next}${detail.episodes ? ` / ${detail.episodes}` : ''}`, 'success');
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pb-16">
      {/* Hero Backdrop */}
      <section className="relative min-h-[64svh] flex items-end overflow-hidden pt-24 pb-10">
        <img
          src={backdrop}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/72 to-[#050507]/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/60 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-end">
          {/* High-Quality Portrait Poster */}
          <div className="hidden sm:block lg:col-span-3 xl:col-span-2">
            <div className="overflow-hidden rounded-3xl border border-white/20 bg-zinc-900 shadow-[0_24px_60px_rgba(0,0,0,0.75)] aspect-[2/3] max-w-[220px]">
              <img
                src={poster}
                alt={title}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 xl:col-span-7 space-y-4">
            {/* Mobile Portrait Poster + Title */}
            <div className="sm:hidden w-[132px] overflow-hidden rounded-2xl border border-white/20 bg-zinc-900 shadow-2xl aspect-[2/3]">
              <img
                src={poster}
                alt={title}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            {/* Genre Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-200">
              {(detail.genres || []).slice(0, 5).map((g) => (
                <Link
                  key={g}
                  to={`/catalog/discover?genre=${encodeURIComponent(g)}&type=anime`}
                  className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 hover:bg-white/15 transition"
                >
                  {g}
                </Link>
              ))}
              {score && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-amber-300 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-300" />
                  {score}
                </span>
              )}
              {detail.nextAiringEpisode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1 text-sky-200 font-semibold">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Ep {detail.nextAiringEpisode.episode} in{' '}
                  {formatCountdown(detail.nextAiringEpisode.timeUntilAiring)}
                </span>
              )}
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl text-white">
              {title}
            </h1>
            {detail.title.native && detail.title.native !== title && (
              <p className="text-sm text-zinc-400">{detail.title.native}</p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to={getWatchHref(detail, 1, 'sub')}
                className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch
              </Link>

              <button
                type="button"
                onClick={handleToggleSave}
                className={`glass-btn px-5 py-3 text-sm font-medium cursor-pointer ${
                  saved ? '!border-sky-400/60 !bg-sky-400/20 !text-sky-200' : ''
                }`}
              >
                {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {saved ? 'Saved' : 'Save'}
              </button>

              <button
                type="button"
                onClick={handleFavorite}
                aria-label={isFav ? 'Remove favorite' : 'Add to favorites'}
                className={`glass-btn h-11 w-11 p-0 cursor-pointer ${
                  isFav ? '!border-rose-400/60 !bg-rose-500/20 !text-rose-300' : ''
                }`}
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
              </button>

              {trailerUrl && (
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
                      Trailer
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

            {/* Personal Local Tracker */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <select
                aria-label="Personal tracking status"
                value={entry?.status || ''}
                onChange={(e) => {
                  if (e.target.value) handleStatusChange(e.target.value as WatchStatus);
                }}
                className="rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="">Track status...</option>
                {(Object.keys(STATUS_LABELS) as WatchStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {STATUS_LABELS[k]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleIncrementProgress}
                className="rounded-full border border-sky-400/35 bg-sky-400/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/25 cursor-pointer transition active:scale-95"
              >
                +1 Ep ({entry?.progress ?? 0}
                {detail.episodes ? ` / ${detail.episodes}` : ''})
              </button>
            </div>

            {description && (
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl whitespace-pre-line">
                {description}
              </p>
            )}
          </div>

          {/* Metadata Glass Box */}
          <div className="lg:col-span-3 xl:col-span-3">
            <div className="glass-surface rounded-3xl p-5 grid grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Status</p>
                <p className="mt-1 font-medium text-white">{formatStatus(detail.status)}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Format</p>
                <p className="mt-1 font-medium text-white">{format}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Episodes</p>
                <p className="mt-1 font-medium text-white">{detail.episodes ?? '—'}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Duration</p>
                <p className="mt-1 font-medium text-white">
                  {detail.duration ? `${detail.duration} min` : '—'}
                </p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Season</p>
                <p className="mt-1 font-medium text-white">
                  {detail.season && detail.seasonYear
                    ? `${detail.season} ${detail.seasonYear}`
                    : year ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Favorites</p>
                <p className="mt-1 font-medium text-white">
                  {detail.favourites ? detail.favourites.toLocaleString() : '—'}
                </p>
              </div>
              {detail.studios?.nodes && detail.studios.nodes.length > 0 && (
                <div className="col-span-2 border-t border-white/10 pt-3">
                  <p className="text-zinc-400 text-xs uppercase tracking-wider">Studios</p>
                  <p className="mt-1 font-medium text-sky-200">
                    {detail.studios.nodes.map((s) => s.name).join(', ')}
                  </p>
                </div>
              )}
              {streamingLinks.length > 0 && (
                <div className="col-span-2 border-t border-white/10 pt-3 space-y-2">
                  <p className="text-zinc-400 text-xs uppercase tracking-wider">Where to Watch</p>
                  <div className="flex flex-wrap gap-1.5">
                    {streamingLinks.slice(0, 6).map((l) => (
                      <a
                        key={l.id}
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] text-sky-200 hover:bg-white/15"
                      >
                        {l.site}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Inline Trailer */}
      {showTrailer && trailerUrl && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pb-8">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl aspect-video max-h-[540px] w-full">
            <iframe
              src={trailerUrl}
              title={`${title} Official Trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {/* Characters & Voice Actors */}
      {characters.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Characters &amp; Cast
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {characters.slice(0, 12).map((edge, idx) => {
              const va = edge.voiceActors?.[0];
              return (
                <div
                  key={edge.id ?? idx}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b0b12] p-2.5 hover:border-sky-400/35 transition"
                >
                  <Link
                    to={getCharacterHref(edge.node)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 group"
                  >
                    {edge.node.image?.large && (
                      <img
                        src={edge.node.image.large}
                        alt={edge.node.name.full || 'Character'}
                        loading="lazy"
                        className="h-14 w-11 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate group-hover:text-sky-300 transition-colors">
                        {edge.node.name.full}
                      </p>
                      <p className="text-[10px] text-zinc-400 uppercase">{edge.role}</p>
                    </div>
                  </Link>
                  {va && (
                    <Link
                      to={getStaffHref(va)}
                      className="flex items-center gap-2 min-w-0 text-right group"
                    >
                      <div className="min-w-0 hidden sm:block">
                        <p className="text-[11px] text-zinc-200 truncate group-hover:text-sky-300 transition-colors">
                          {va.name.full}
                        </p>
                        <p className="text-[10px] text-zinc-500">JP Cast</p>
                      </div>
                      {va.image?.medium && (
                        <img
                          src={va.image.medium}
                          alt={va.name.full || 'Voice actor'}
                          loading="lazy"
                          className="h-12 w-9 rounded-lg object-cover shrink-0"
                        />
                      )}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Episodes with Thumbnails & Titles (from AniList streamingEpisodes) */}
      {episodesList.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Episodes ({episodesList.length})
          </h2>
          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {episodesList.map((ep, idx) => {
              const epTitle = ep.title || `Episode ${idx + 1}`;
              return (
                <a
                  key={`${epTitle}-${idx}`}
                  href={ep.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group w-[240px] sm:w-[270px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b12] hover:border-sky-400/40 active:scale-[0.98] transition"
                >
                  <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                    <img
                      src={ep.thumbnail || backdrop}
                      alt={epTitle}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute top-2 left-2 rounded-full bg-black/75 border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                      EP {idx + 1}
                    </span>
                    {ep.site && (
                      <span className="absolute top-2 right-2 rounded-full bg-black/75 px-2 py-0.5 text-[10px] text-sky-300">
                        {ep.site}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-xs sm:text-sm font-medium text-white line-clamp-2 group-hover:text-sky-200 transition-colors">
                      {epTitle}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Opening & Ending Themes */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-4">
        <div className="rounded-3xl glass-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-sky-400/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
              <Music className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl sm:text-2xl text-white">
                Opening &amp; Ending Songs
              </h2>
              <p className="text-xs text-zinc-400">
                Listen to {title} OP &amp; ED themes (AniList doesn&apos;t list audio tracks directly)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} Opening OP`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn px-4 py-2 text-xs font-semibold text-sky-200"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Opening (OP)
            </a>
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} Ending ED`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn px-4 py-2 text-xs font-semibold text-indigo-200"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Ending (ED)
            </a>
            <a
              href={`https://open.spotify.com/search/${encodeURIComponent(`${title} anime`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn px-4 py-2 text-xs font-semibold text-emerald-200"
            >
              Spotify OST
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </section>

      {/* Relations / Watch Order */}
      {relations.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">
              Relations &amp; Watch Order
            </h2>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              {relationTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRelTab(t.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                    relTab === t.id
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {t.label} ({t.count})
                </button>
              ))}
            </div>
          </div>
          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {visibleRelations.slice(0, 24).map((rel, idx) => {
              const targetPath = getMediaHref(rel.node);
              const status = rel.node.status;
              const statusMeta =
                status === 'FINISHED'
                  ? { label: 'Released', cls: 'bg-emerald-500/90 text-zinc-950' }
                  : status === 'RELEASING'
                    ? { label: 'Airing', cls: 'bg-sky-400/95 text-zinc-950' }
                    : status === 'NOT_YET_RELEASED'
                      ? { label: 'Upcoming', cls: 'bg-amber-400/95 text-zinc-950' }
                      : status === 'HIATUS'
                        ? { label: 'Hiatus', cls: 'bg-zinc-600/90 text-white' }
                        : status === 'CANCELLED'
                          ? { label: 'Cancelled', cls: 'bg-rose-500/90 text-white' }
                          : null;
              return (
                <Link
                  key={rel.id ?? idx}
                  to={targetPath}
                  className="w-[144px] sm:w-[168px] shrink-0 snap-start group"
                >
                  <div className="poster-card relative aspect-[2/3] overflow-hidden rounded-2xl">
                    <img
                      src={getPosterImage(rel.node)}
                      alt={getDisplayTitle(rel.node.title)}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-black/75 border border-white/15 px-2 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                      {(rel.relationType || rel.node.format || '').replace(/_/g, ' ')}
                    </span>
                    {statusMeta && (
                      <span
                        className={`absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide shadow ${statusMeta.cls}`}
                      >
                        {statusMeta.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                    {getDisplayTitle(rel.node.title)}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {[rel.node.format?.replace('_', ' '), rel.node.seasonYear].filter(Boolean).join(' • ')}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Recommended Anime */}
      {recs.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Recommended Anime
          </h2>
          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {recs.map((rec) => (
              <Link
                key={rec.id}
                to={getMediaHref(rec)}
                className="w-[140px] sm:w-[168px] shrink-0 snap-start group"
              >
                <div className="poster-card aspect-[2/3] overflow-hidden rounded-2xl">
                  <img
                    src={getPosterImage(rec)}
                    alt={getDisplayTitle(rec.title)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                  {getDisplayTitle(rec.title)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
