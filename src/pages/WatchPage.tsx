import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Film,
  FolderOpen,
  Play,
  PlayCircle,
  Search,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import {
  fetchMediaBySlugOrId,
  getBackdropImage,
  getDisplayTitle,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  getTrailerEmbedUrl,
  getWatchHref,
} from '../lib/anilistClient';
import {
  getWatchlistEntry,
  recordHistory,
  upsertWatchlistItem,
  useBrowserLibrary,
} from '../lib/storage';
import { showToast } from '../lib/toast';
import { SITE_URL, useSeo } from '../lib/seo';
import { NotFoundPage } from './NotFoundPage';
import type { AniListMediaDetail } from '../types/anilist';

type PlayerMode = 'trailer' | 'platforms' | 'local';

export const WatchPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  useBrowserLibrary();

  const epNum = Math.max(1, Number(searchParams.get('ep') || '1'));
  const lang = (searchParams.get('language') === 'dub' ? 'dub' : 'sub') as 'sub' | 'dub';

  const [detail, setDetail] = useState<AniListMediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<PlayerMode>('trailer');
  const [epSearch, setEpSearch] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);

  // Local device video player state (100% private, never uploaded)
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useSeo(
    detail
      ? {
          title: `${getDisplayTitle(detail.title)} Episode ${epNum} (${lang.toUpperCase()}) — Watch Guide & Official Links`,
          description: `Watch ${getDisplayTitle(detail.title)} Episode ${epNum} (${lang.toUpperCase()}) official preview, track progress, browse seasons, and find licensed streaming platforms on OverAnime.`,
          image: getBackdropImage(detail),
          path: `/watch/${slug}`,
          type: detail.format === 'MOVIE' ? 'video.movie' : 'video.tv_show',
          keywords: [
            getDisplayTitle(detail.title),
            `${getDisplayTitle(detail.title)} watch online`,
            `${getDisplayTitle(detail.title)} episode ${epNum}`,
            `${getDisplayTitle(detail.title)} ${lang}`,
            detail.title.romaji || '',
            'anime',
            'overanime',
          ].filter(Boolean),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'TVEpisode',
            name: `${getDisplayTitle(detail.title)} Episode ${epNum}`,
            episodeNumber: epNum,
            image: getBackdropImage(detail),
            url: `${SITE_URL}/watch/${slug}?ep=${epNum}&language=${lang}`,
            partOfSeries: {
              '@type': 'TVSeries',
              name: getDisplayTitle(detail.title),
              url: `${SITE_URL}/anime/${slug}`,
            },
          },
        }
      : {
          title: 'Watch Anime Guide & Official Streaming Links',
          description: 'Browse anime episodes, official previews, seasons, and licensed streaming links on OverAnime.',
          path: `/watch/${slug}`,
        }
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!slug) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const d = await fetchMediaBySlugOrId(slug, 'ANIME');
        if (!cancelled) setDetail(d);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    };
  }, [localVideoUrl]);

  useEffect(() => {
    if (!detail) return;
    recordHistory({
      id: detail.id,
      mediaType: 'anime',
      title: getDisplayTitle(detail.title),
      poster: getPosterImage(detail),
      backdrop: getBackdropImage(detail),
      episode: epNum,
      language: lang,
    });
  }, [detail, epNum, lang]);

  const embedSrc = detail ? getTrailerEmbedUrl(detail.trailer, true, false) : null;
  const totalEpisodes = Math.max(
    detail?.episodes || 0,
    detail?.nextAiringEpisode ? detail.nextAiringEpisode.episode - 1 : 0,
    12
  );

  // Auto-select platforms if no trailer exists when loading completes
  useEffect(() => {
    if (!loading && detail && !embedSrc && mode === 'trailer') {
      setMode('platforms');
    }
  }, [loading, detail, embedSrc, mode]);

  const tileNumbers = useMemo(() => {
    const nums = Array.from({ length: totalEpisodes }, (_, i) => i + 1);
    if (epSearch.trim()) {
      return nums.filter((n) => String(n).includes(epSearch.trim()));
    }
    const start = rangeIndex * 50;
    return nums.slice(start, start + 50);
  }, [totalEpisodes, epSearch, rangeIndex]);

  const ranges = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < totalEpisodes; i += 50) {
      out.push(`${i + 1}–${Math.min(i + 50, totalEpisodes)}`);
    }
    return out;
  }, [totalEpisodes]);

  const setEpisode = (nextEp: number) => {
    setSearchParams({ ep: String(nextEp), language: lang });
    if (embedSrc) setMode('trailer');
  };

  const setLanguage = (nextLang: 'sub' | 'dub') => {
    setSearchParams({ ep: String(epNum), language: nextLang });
  };

  const handlePickLocalFile = (file?: File | null) => {
    if (!file) return;
    if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    setLocalFileName(file.name);
    setMode('local');
    showToast(`Playing local file: ${file.name}`, 'success');
  };

  const handleMarkWatched = () => {
    if (!detail) return;
    const entry = getWatchlistEntry(detail.id, 'anime');
    const isCompleted = detail.episodes ? epNum >= detail.episodes : false;
    upsertWatchlistItem({
      id: detail.id,
      mediaType: 'anime',
      title: getDisplayTitle(detail.title),
      poster: getPosterImage(detail),
      format: detail.format || 'TV',
      year: getMediaYear(detail),
      score: getScoreText(detail),
      totalUnits: detail.episodes ?? null,
      status: isCompleted ? 'completed' : 'watching',
      progress: Math.max(entry?.progress ?? 0, epNum),
      favorite: entry?.favorite ?? false,
    });
    showToast(`Marked Episode ${epNum} as watched!`, 'success');
  };

  const title = detail ? getDisplayTitle(detail.title) : 'Loading...';

  if (!loading && !detail) {
    return <NotFoundPage />;
  }
  const backdrop = detail ? getBackdropImage(detail) : '';
  const entry = detail ? getWatchlistEntry(detail.id, 'anime') : undefined;
  const isEpWatched = (entry?.progress ?? 0) >= epNum;

  const licensedPlatforms = (detail?.externalLinks || []).filter(
    (l) =>
      l.type === 'STREAMING' ||
      /crunchyroll|netflix|hidive|hulu|disney|amazon|youtube|bilibili|tubi|retrocrush|muse|ani-one/i.test(
        l.site
      )
  );

  const seasonRelations = (detail?.relations?.edges || []).filter(
    (r) =>
      r.node.type === 'ANIME' &&
      ['PREQUEL', 'SEQUEL', 'SIDE_STORY', 'SPIN_OFF'].includes(r.relationType || '')
  );

  const ytSearchBase = encodeURIComponent(`${title} ${lang === 'dub' ? 'English Dub' : 'Sub'}`);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* Top Watch Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(detail ? getMediaHref(detail) : `/anime/${slug}`)}
              aria-label="Back to anime details"
              className="glass-btn h-10 w-10 p-0 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-heading text-xl sm:text-2xl text-white truncate">{title}</h1>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                <span className="uppercase tracking-wider text-sky-300 font-semibold">
                  EPISODE {epNum} OF {totalEpisodes} • {lang.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {detail && (
              <button
                type="button"
                onClick={handleMarkWatched}
                className={`glass-btn px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  isEpWatched ? '!border-emerald-400/50 !bg-emerald-500/15 !text-emerald-200' : ''
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isEpWatched ? `Watched Ep ${epNum}` : `Mark Ep ${epNum} Watched`}
              </button>
            )}
            <Link to="/data" className="hidden sm:inline-flex glass-btn px-3.5 py-2 text-xs text-sky-300">
              <Database className="h-3.5 w-3.5" />
              AniList
            </Link>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('trailer')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
              mode === 'trailer'
                ? 'bg-white text-zinc-950'
                : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Player
          </button>

          <button
            type="button"
            onClick={() => setMode('platforms')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
              mode === 'platforms'
                ? 'bg-white text-zinc-950'
                : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Tv className="h-3.5 w-3.5" />
            Official Platforms ({licensedPlatforms.length})
          </button>

          <button
            type="button"
            onClick={() => setMode('local')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
              mode === 'local'
                ? 'bg-sky-400 text-zinc-950'
                : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Play Local File
          </button>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Player Area */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/15 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
              {loading ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 liquid-skeleton">
                  <div className="h-9 w-9 rounded-full border-2 border-sky-400 border-t-transparent animate-spin relative z-10" />
                  <p className="text-xs uppercase tracking-widest text-sky-200 relative z-10">
                    Loading AniList Metadata...
                  </p>
                </div>
              ) : mode === 'local' ? (
                localVideoUrl ? (
                  <div className="relative h-full w-full bg-black flex flex-col">
                    <video
                      key={localVideoUrl}
                      src={localVideoUrl}
                      controls
                      autoPlay
                      playsInline
                      className="h-full w-full bg-black"
                    />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="truncate rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[11px] text-sky-200 backdrop-blur-md">
                        Local • {localFileName}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="pointer-events-auto glass-btn px-3 py-1 text-[11px] cursor-pointer"
                      >
                        Change File
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handlePickLocalFile(e.dataTransfer.files?.[0]);
                    }}
                    className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center space-y-4"
                  >
                    <img
                      src={backdrop}
                      alt={title}
                      className="absolute inset-0 h-full w-full object-cover opacity-20 blur-md"
                    />
                    <div className="relative z-10 max-w-md space-y-3 rounded-3xl glass-surface p-6">
                      <div className="mx-auto h-12 w-12 rounded-2xl bg-sky-400/15 border border-sky-400/35 flex items-center justify-center text-sky-300">
                        <FolderOpen className="h-6 w-6" />
                      </div>
                      <h2 className="font-heading text-2xl sm:text-3xl text-white">
                        Play Your Own Video File
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        Select or drag &amp; drop an <code className="text-sky-200">.mp4</code>,{' '}
                        <code className="text-sky-200">.webm</code>, or{' '}
                        <code className="text-sky-200">.mkv</code> file from your device. It plays
                        100% locally in your browser — never uploaded anywhere.
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="glass-btn glass-btn--bright px-5 py-2.5 text-sm font-semibold cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Choose Video File
                      </button>
                    </div>
                  </div>
                )
              ) : mode === 'trailer' && embedSrc ? (
                <iframe
                  key={`${detail?.id}-${epNum}-${lang}`}
                  src={embedSrc}
                  title={`${title} — Episode ${epNum}`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <div className="relative flex h-full w-full items-center justify-center p-5 sm:p-8 overflow-y-auto">
                  <img
                    src={backdrop}
                    alt={title}
                    className="absolute inset-0 h-full w-full object-cover opacity-22 blur-md scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/80 to-[#050507]/70" />

                  <div className="relative z-10 max-w-2xl w-full rounded-3xl glass-surface p-5 sm:p-7 text-center space-y-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                      <ShieldCheck className="h-6 w-6" />
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="font-heading text-2xl sm:text-3xl text-white">
                        Watch {title} Officially ({lang.toUpperCase()})
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        Stream high-quality 1080p HD legally on official licensed platforms directly
                        from AniList, or check free official YouTube releases:
                      </p>
                    </div>

                    {licensedPlatforms.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {licensedPlatforms.map((p) => (
                          <a
                            key={p.id}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn px-4 py-2 text-xs font-semibold text-sky-200 hover:text-white"
                          >
                            {p.site}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Free Official YouTube Channels Search Links */}
                    <div className="border-t border-white/10 pt-4 space-y-2.5">
                      <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                        Free Official YouTube Channels (Search)
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <a
                          href={`https://www.youtube.com/@MuseIndia/search?query=${ytSearchBase}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-rose-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                          Muse India
                        </a>
                        <a
                          href={`https://www.youtube.com/@MuseAsia/search?query=${ytSearchBase}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-rose-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                          Muse Asia
                        </a>
                        <a
                          href={`https://www.youtube.com/@AniOneAsia/search?query=${ytSearchBase}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-rose-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                          Ani-One Asia
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,.mkv"
                onChange={(e) => {
                  handlePickLocalFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {/* Playback Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl glass-surface px-4 py-3">
              <button
                type="button"
                disabled={epNum <= 1}
                onClick={() => setEpisode(epNum - 1)}
                className="glass-btn px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>

              <div className="relative grid grid-cols-2 rounded-full border border-white/15 bg-black/50 p-1 w-36">
                <div
                  aria-hidden="true"
                  className="watch-seg-thumb absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full"
                  style={{
                    transform: lang === 'dub' ? 'translateX(100%)' : 'translateX(0%)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setLanguage('sub')}
                  className={`relative z-10 py-1 text-xs font-semibold uppercase cursor-pointer ${
                    lang === 'sub' ? 'text-sky-100' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  SUB
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('dub')}
                  className={`relative z-10 py-1 text-xs font-semibold uppercase cursor-pointer ${
                    lang === 'dub' ? 'text-sky-100' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  DUB
                </button>
              </div>

              <button
                type="button"
                disabled={epNum >= totalEpisodes}
                onClick={() => setEpisode(epNum + 1)}
                className="glass-btn px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Related Seasons Quick-Switcher */}
            {seasonRelations.length > 0 && (
              <div className="space-y-3 pt-2">
                <h2 className="font-heading text-2xl text-white">Seasons &amp; Related Entries</h2>
                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 snap-x">
                  {seasonRelations.map((rel, i) => (
                    <Link
                      key={rel.id ?? i}
                      to={getWatchHref(rel.node, 1, lang)}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0b12] p-2.5 shrink-0 w-[235px] snap-start hover:border-sky-400/40 transition"
                    >
                      <img
                        src={getPosterImage(rel.node)}
                        alt={getDisplayTitle(rel.node.title)}
                        loading="lazy"
                        className="h-16 w-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-sky-300">
                          {(rel.relationType || '').replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs font-semibold text-white line-clamp-2">
                          {getDisplayTitle(rel.node.title)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Episodes Grid Panel */}
          <aside className="lg:col-span-4 xl:col-span-3 rounded-3xl glass-surface p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl text-white">Episodes</h2>
              <span className="rounded-full bg-sky-400/15 border border-sky-400/30 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                EP {epNum} / {totalEpisodes}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {ranges.length > 1 && (
                <select
                  aria-label="Episode range"
                  value={rangeIndex}
                  onChange={(e) => setRangeIndex(Number(e.target.value))}
                  className="rounded-xl border border-white/15 bg-black/60 px-2.5 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                >
                  {ranges.map((r, i) => (
                    <option key={r} value={i}>
                      {r}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={epSearch}
                  onChange={(e) => setEpSearch(e.target.value)}
                  placeholder="Jump to ep..."
                  className="w-full rounded-xl border border-white/15 bg-black/50 pl-8 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5 gap-2 max-h-[400px] overflow-y-auto pr-1">
              {tileNumbers.map((num) => {
                const active = num === epNum;
                const watched = (entry?.progress ?? 0) >= num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setEpisode(num)}
                    className={`watch-tile rounded-xl border py-2 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'watch-tile--active'
                        : watched
                          ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
