import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ExternalLink,
  Film,
  Plus,
  Star,
} from 'lucide-react';
import {
  fetchMangaChapters,
  fetchMangaDetail,
  fetchMangaRecommendations,
  getBackdropImage,
  getBestScore,
  getDisplayTitle,
  getPosterImage,
} from '../lib/aniNexusClient';
import { isInWatchlist, toggleWatchlistItem, useBrowserLibrary } from '../lib/storage';
import { showToast } from '../lib/toast';
import type { MangaChapter, MangaEntry } from '../types/aninexus';

export const MangaDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  useBrowserLibrary();

  const [manga, setManga] = useState<MangaEntry | null>(null);
  const [chapters, setChapters] = useState<MangaChapter[]>([]);
  const [officialUrl, setOfficialUrl] = useState<string | null>(null);
  const [lang, setLang] = useState<'en' | 'ja' | 'ko'>('en');
  const [recs, setRecs] = useState<
    Array<{ slug: string; title: string; poster: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [detail, recData] = await Promise.all([
          fetchMangaDetail(slug),
          fetchMangaRecommendations(slug, 14).catch(() => null),
        ]);
        if (cancelled) return;
        setManga(detail);

        const recArr = Array.isArray(recData)
          ? recData.map((r) => ({
              slug: r.slug,
              title: getDisplayTitle(r.titles),
              poster: getPosterImage(r.images),
            }))
          : (recData?.recommendations || []).map((r) => ({
              slug: r.targetSlug || r.slug || '',
              title: r.targetTitle || r.title || 'Untitled',
              poster: r.targetPoster || r.coverImage || '',
            }));
        setRecs(recArr.filter((r) => r.slug));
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

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      setChaptersLoading(true);
      try {
        const ch = await fetchMangaChapters(slug, lang, 1, 50);
        if (cancelled) return;
        setChapters(ch.chapters || []);
        setOfficialUrl(ch.officialReadingUrl || null);
      } catch {
        if (!cancelled) setChapters([]);
      } finally {
        if (!cancelled) setChaptersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, lang]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050507] pt-28 px-4 sm:px-8 max-w-[1440px] mx-auto space-y-6">
        <div className="h-[46vh] rounded-3xl bg-white/[0.05] animate-pulse" />
        <div className="h-10 w-64 rounded-xl bg-white/[0.05] animate-pulse" />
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

  const title = getDisplayTitle(manga.titles);
  const poster = getPosterImage(manga.images);
  const backdrop = getBackdropImage(manga.images);
  const score = getBestScore(manga);
  const saved = isInWatchlist(manga.slug, 'manga');

  const handleToggleSave = () => {
    const added = toggleWatchlistItem({
      slug: manga.slug,
      mediaType: 'manga',
      title,
      poster,
      format: manga.type?.replace('_', ' ') || 'MANGA',
      year: manga.releaseYear ?? null,
      score,
    });
    showToast(
      added ? `Saved "${title}" to your browser library.` : `Removed "${title}" from library.`,
      added ? 'success' : 'default'
    );
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507]">
      {/* Header Hero */}
      <section className="relative pt-28 pb-12 overflow-hidden">
        <img
          src={backdrop}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-35 blur-sm scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/85 to-[#050507]/60" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 lg:col-span-3">
            <div className="overflow-hidden rounded-3xl border border-white/15 shadow-2xl aspect-[2/3] max-w-[260px]">
              <img src={poster} alt={title} className="h-full w-full object-cover" />
            </div>
          </div>

          <div className="md:col-span-9 lg:col-span-9 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1 font-semibold uppercase text-sky-200">
                {manga.type?.replace('_', ' ') || 'MANGA'}
              </span>
              {manga.status && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {manga.status}
                </span>
              )}
              {score && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-300" />
                  {score}
                </span>
              )}
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl text-white">{title}</h1>

            {manga.creators && manga.creators.length > 0 && (
              <p className="text-sm text-zinc-300">
                By{' '}
                <span className="text-white font-medium">
                  {manga.creators.map((c) => `${c.name}${c.role ? ` (${c.role})` : ''}`).join(', ')}
                </span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleSave}
                className={`glass-btn px-5 py-2.5 text-sm font-medium cursor-pointer ${
                  saved ? '!border-sky-400/60 !bg-sky-400/20 !text-sky-200' : 'glass-btn--bright'
                }`}
              >
                {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {saved ? 'Saved in Browser' : 'Save to Library'}
              </button>

              {officialUrl && (
                <a
                  href={officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn px-5 py-2.5 text-sm font-medium"
                >
                  Official Reading Link
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>

            {manga.synopsis && (
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl">
                {manga.synopsis.replace(/<[^>]+>/g, '')}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {(manga.genres || []).map((g) => (
                <span
                  key={g.name}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300"
                >
                  {g.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Anime Adaptations */}
      {manga.adaptations && manga.adaptations.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4 flex items-center gap-2">
            <Film className="h-5 w-5 text-sky-400" />
            Anime Adaptations
          </h2>
          <div className="flex flex-wrap gap-4">
            {manga.adaptations.map((ad, idx) => {
              const isAnimeAd =
                ad.type === 'ANIME' ||
                ['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL'].includes((ad.format || '').toUpperCase());
              const targetHref = ad.slug
                ? isAnimeAd
                  ? `/anime/${ad.slug}`
                  : `/manga/${ad.slug}`
                : '/anime';
              return (
                <Link
                  key={ad.slug || idx}
                  to={targetHref}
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
                    <p className="text-xs uppercase text-sky-300">{ad.format || ad.type || 'ANIME'}</p>
                    <p className="text-sm font-medium text-white truncate">
                      {ad.title || ad.slug}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Chapters List */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sky-400" />
            Chapters
          </h2>
          <div className="flex items-center gap-1.5 rounded-full bg-white/[0.05] p-1 border border-white/10">
            {(['en', 'ja', 'ko'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase cursor-pointer transition ${
                  lang === l ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {chaptersLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 rounded-2xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : chapters.length === 0 ? (
          <div className="rounded-3xl glass-surface p-6 text-sm text-zinc-400">
            No {lang.toUpperCase()} chapters indexed via MangaDex for this title yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {chapters.slice(0, 30).map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0b11] px-4 py-3 hover:border-white/25 transition"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    Ch. {ch.chapter || '?'}
                    {ch.title ? ` — ${ch.title}` : ''}
                  </p>
                  <p className="text-xs text-zinc-400 truncate">
                    {ch.scanlationGroup || 'Official / Release'}
                    {ch.releaseDate ? ` • ${new Date(ch.releaseDate).toLocaleDateString()}` : ''}
                  </p>
                </div>
                {ch.externalUrl ? (
                  <a
                    href={ch.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-btn px-3 py-1.5 text-xs shrink-0"
                  >
                    Read
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-zinc-400">
                    Indexed
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommendations */}
      {recs.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6">
          <h2 className="font-heading text-2xl sm:text-3xl text-white mb-4">
            Recommended Titles
          </h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {recs.map((rec) => (
              <Link
                key={rec.slug}
                to={`/manga/${rec.slug}`}
                className="w-[145px] sm:w-[170px] shrink-0 group"
              >
                <div className="poster-card aspect-[2/3] overflow-hidden rounded-2xl">
                  <img
                    src={rec.poster || poster}
                    alt={rec.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                  {rec.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
