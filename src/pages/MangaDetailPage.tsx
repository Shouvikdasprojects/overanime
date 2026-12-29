import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ExternalLink, Film, Heart, Plus, Star } from 'lucide-react';
import {
  fetchMediaBySlugOrId,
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

const MANGA_STATUS_LABELS: Record<WatchStatus, string> = {
  watching: 'Reading',
  plan: 'Plan to Read',
  completed: 'Completed',
  on_hold: 'On Hold',
  dropped: 'Dropped',
};

export const MangaDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  useBrowserLibrary();

  const [manga, setManga] = useState<AniListMediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo(
    manga
      ? {
          title: `${getDisplayTitle(manga.title)} — ${getFormatLabel(manga)} Info, Characters & Adaptations`,
          description: stripHtml(manga.description) || `Read details about ${getDisplayTitle(manga.title)} including chapters, characters, creators, and anime adaptations on OverAnime.`,
          image: getPosterImage(manga),
          path: `/manga/${slug}`,
          type: 'book',
          keywords: [getDisplayTitle(manga.title), getFormatLabel(manga), ...(manga.genres || []), 'manga', 'anilist'],
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Book',
            name: getDisplayTitle(manga.title),
            alternateName: manga.title.native || manga.title.romaji || undefined,
            description: stripHtml(manga.description).slice(0, 300),
            image: getPosterImage(manga),
            genre: manga.genres || [],
            url: `${SITE_URL}/manga/${slug}`,
          },
        }
      : {
          title: 'Manga & Novel Details',
          description: 'Explore manga, manhwa, manhua and light novels on OverAnime.',
          path: `/manga/${slug}`,
        }
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!slug) {
      setError('Invalid title.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchMediaBySlugOrId(slug, 'MANGA');
        if (!cancelled) setManga(detail);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load title.');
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
        <div className="h-[44vh] rounded-3xl liquid-skeleton" />
        <div className="h-10 w-64 rounded-xl liquid-skeleton" />
        <div className="h-24 max-w-2xl rounded-2xl liquid-skeleton" />
      </div>
    );
  }

  if (error || !manga) {
    return (
      <div className="min-h-screen bg-[#050507] pt-32 px-4 text-center space-y-4">
        <h1 className="font-heading text-3xl text-white">Title Not Found</h1>
        <p className="text-sm text-zinc-400">{error || 'Unable to load this entry.'}</p>
        <Link to="/manga" className="glass-btn px-5 py-2.5 text-sm">
          Back to Manga &amp; Novels
        </Link>
      </div>
    );
  }

  const title = getDisplayTitle(manga.title);
  const poster = getPosterImage(manga);
  const backdrop = getBackdropImage(manga);
  const score = getScoreText(manga);
  const format = getFormatLabel(manga);
  const year = getMediaYear(manga);
  const synopsis = stripHtml(manga.description);
  const entry = getWatchlistEntry(manga.id, 'manga');
  const saved = Boolean(entry);
  const isFav = Boolean(entry?.favorite);

  const relations = manga.relations?.edges || [];
  const characters = manga.characters?.edges || [];
  const staff = manga.staff?.edges || [];
  const recs = (manga.recommendations?.nodes || [])
    .map((n) => n.mediaRecommendation)
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
  const links = (manga.externalLinks || []).slice(0, 6);

  const baseItem = {
    id: manga.id,
    mediaType: 'manga' as const,
    title,
    poster,
    format,
    year,
    score,
    totalUnits: manga.chapters ?? null,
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

  const handleIncrementChapter = () => {
    const max = manga.chapters ?? 9999;
    const next = Math.min(max, (entry?.progress ?? 0) + 1);
    upsertWatchlistItem({
      ...baseItem,
      status: manga.chapters && next >= manga.chapters ? 'completed' : 'watching',
      progress: next,
      favorite: entry?.favorite ?? false,
    });
    showToast(`Progress updated: Ch. ${next}${manga.chapters ? ` / ${manga.chapters}` : ''}`, 'success');
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pb-16">
      {/* Header Hero */}
      <section className="relative pt-24 sm:pt-28 pb-10 overflow-hidden">
        <img
          src={backdrop}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/85 to-[#050507]/60" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
          <div className="md:col-span-3">
            <div className="overflow-hidden rounded-3xl border border-white/15 shadow-2xl aspect-[2/3] max-w-[250px]">
              <img src={poster} alt={title} className="h-full w-full object-cover" />
            </div>
          </div>

          <div className="md:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1 font-semibold uppercase text-sky-200">
                {format}
              </span>
              {manga.status && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {formatStatus(manga.status)}
                </span>
              )}
              {manga.chapters && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {manga.chapters} Chapters
                </span>
              )}
              {manga.volumes && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {manga.volumes} Volumes
                </span>
              )}
              {score && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-amber-300 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-300" />
                  {score}
                </span>
              )}
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl text-white">{title}</h1>

            {staff.length > 0 && (
              <p className="text-sm text-zinc-300 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span>By</span>
                {staff.slice(0, 4).map((s, i) => (
                  <React.Fragment key={s.node.id}>
                    <Link
                      to={getStaffHref(s.node)}
                      className="text-sky-200 font-medium hover:text-white underline underline-offset-2"
                    >
                      {s.node.name.full}
                    </Link>
                    {s.role && <span className="text-zinc-400 text-xs">({s.role})</span>}
                    {i < Math.min(staff.length, 4) - 1 && <span>,</span>}
                  </React.Fragment>
                ))}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleSave}
                className={`glass-btn px-5 py-2.5 text-sm font-medium cursor-pointer ${
                  saved ? '!border-sky-400/60 !bg-sky-400/20 !text-sky-200' : 'glass-btn--bright'
                }`}
              >
                {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {saved ? 'Saved in Library' : 'Save to Library'}
              </button>

              <button
                type="button"
                onClick={handleFavorite}
                aria-label={isFav ? 'Remove favorite' : 'Add to favorites'}
                className={`glass-btn h-10 w-10 p-0 cursor-pointer ${
                  isFav ? '!border-rose-400/60 !bg-rose-500/20 !text-rose-300' : ''
                }`}
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
              </button>

              <select
                aria-label="Reading status"
                value={entry?.status || ''}
                onChange={(e) => {
                  if (e.target.value) {
                    upsertWatchlistItem({
                      ...baseItem,
                      status: e.target.value as WatchStatus,
                      progress: entry?.progress ?? 0,
                      favorite: entry?.favorite ?? false,
                    });
                    showToast(`Status updated`, 'success');
                  }
                }}
                className="rounded-full border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="">Track reading...</option>
                {(Object.keys(MANGA_STATUS_LABELS) as WatchStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {MANGA_STATUS_LABELS[k]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleIncrementChapter}
                className="rounded-full border border-sky-400/35 bg-sky-400/15 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-400/25 cursor-pointer transition active:scale-95"
              >
                +1 Ch ({entry?.progress ?? 0}
                {manga.chapters ? ` / ${manga.chapters}` : ''})
              </button>
            </div>

            {synopsis && (
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl whitespace-pre-line">
                {synopsis}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {(manga.genres || []).map((g) => (
                <Link
                  key={g}
                  to={`/catalog/discover?genre=${encodeURIComponent(g)}&type=manga`}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 hover:bg-white/15"
                >
                  {g}
                </Link>
              ))}
            </div>

            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {links.map((l) => (
                  <a
                    key={l.id}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-btn px-3.5 py-1.5 text-xs text-sky-200"
                  >
                    {l.site}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Adaptations & Relations */}
      {relations.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4 flex items-center gap-2">
            <Film className="h-5 w-5 text-sky-400" />
            Anime Adaptations &amp; Relations
          </h2>
          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {relations.slice(0, 16).map((rel, idx) => {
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
                to={getMediaHref(rel.node)}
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

      {/* Characters */}
      {characters.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">Characters</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {characters.slice(0, 12).map((edge, idx) => (
              <Link
                key={edge.id ?? idx}
                to={getCharacterHref(edge.node)}
                className="rounded-2xl border border-white/10 bg-[#0b0b12] overflow-hidden hover:border-sky-400/40 active:scale-[0.97] transition"
              >
                <div className="aspect-[3/4] bg-zinc-900">
                  {edge.node.image?.large && (
                    <img
                      src={edge.node.image.large}
                      alt={edge.node.name.full || 'Character'}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-2">
                  <p className="text-xs font-semibold text-white truncate">{edge.node.name.full}</p>
                  <p className="text-[10px] text-zinc-400 uppercase">{edge.role}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recommendations */}
      {recs.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Recommended Titles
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
