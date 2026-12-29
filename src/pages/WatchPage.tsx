import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FastForward,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  fetchMediaBySlugOrId,
  getBackdropImage,
  getDisplayTitle,
  getMediaHref,
  getPosterImage,
  getTrailerEmbedUrl,
} from '../lib/anilistClient';
import { recordHistory } from '../lib/storage';
import type { AniListMediaDetail } from '../types/anilist';

export const WatchPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const epNum = Math.max(1, Number(searchParams.get('ep') || '1'));
  const lang = (searchParams.get('language') === 'dub' ? 'dub' : 'sub') as 'sub' | 'dub';

  const [detail, setDetail] = useState<AniListMediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<'trailer' | 'notice'>('trailer');
  const [epSearch, setEpSearch] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [fallbackCountdown, setFallbackCountdown] = useState(5);
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
    setStage('trailer');
    setFallbackCountdown(5);
  }, [slug, epNum]);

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

  // Fallback countdown when no trailer exists
  useEffect(() => {
    if (stage !== 'trailer' || embedSrc || loading) return;
    if (fallbackCountdown <= 0) {
      setStage('notice');
      return;
    }
    const t = setTimeout(() => setFallbackCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [stage, embedSrc, loading, fallbackCountdown]);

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
  };

  const setLanguage = (nextLang: 'sub' | 'dub') => {
    setSearchParams({ ep: String(epNum), language: nextLang });
  };

  const title = detail ? getDisplayTitle(detail.title) : 'Loading...';
  const backdrop = detail ? getBackdropImage(detail) : '';
  const licensedPlatforms = (detail?.externalLinks || []).filter(
    (l) => l.type === 'STREAMING' || /crunchyroll|netflix|hidive|hulu|disney|amazon|youtube|bilibili/i.test(l.site)
  );

  return (
    <div className="min-h-screen bg-[#050507] pt-20 sm:pt-24 pb-16 px-3 sm:px-6 lg:px-8">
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

          <Link to="/data" className="glass-btn px-3.5 py-2 text-xs text-sky-300">
            <Database className="h-3.5 w-3.5" />
            AniList API
          </Link>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Player */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/15 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
              {loading ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 liquid-skeleton">
                  <div className="h-9 w-9 rounded-full border-2 border-sky-400 border-t-transparent animate-spin relative z-10" />
                  <p className="text-xs uppercase tracking-widest text-sky-200 relative z-10">
                    Loading AniList Metadata...
                  </p>
                </div>
              ) : stage === 'trailer' ? (
                <>
                  {embedSrc ? (
                    <iframe
                      ref={iframeRef}
                      src={embedSrc}
                      title={`${title} Official Trailer`}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
                      <img
                        src={backdrop}
                        alt={title}
                        className="absolute inset-0 h-full w-full object-cover opacity-35 blur-sm"
                      />
                      <div className="relative z-10 space-y-3 max-w-md">
                        <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200">
                          No Trailer Available
                        </span>
                        <h2 className="font-heading text-2xl sm:text-3xl text-white">{title}</h2>
                        <p className="text-xs sm:text-sm text-zinc-300">
                          Opening official streaming platforms in {fallbackCountdown}s...
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                    Official Trailer Preview
                  </div>

                  <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20">
                    <button
                      type="button"
                      onClick={() => setStage('notice')}
                      className="glass-btn glass-btn--bright px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer shadow-2xl"
                    >
                      Where to Watch
                      <FastForward className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="relative flex h-full w-full items-center justify-center p-5 sm:p-8 overflow-y-auto">
                  <img
                    src={backdrop}
                    alt={title}
                    className="absolute inset-0 h-full w-full object-cover opacity-25 blur-md scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/80 to-[#050507]/70" />

                  <div className="relative z-10 max-w-xl w-full max-h-full overflow-y-auto rounded-3xl glass-surface p-5 sm:p-6 text-center space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-400/15 text-sky-300">
                      <ShieldAlert className="h-6 w-6" />
                    </div>

                    <h2 className="font-heading text-2xl sm:text-3xl text-white">
                      Official Licensed Platforms
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      OverAnime does not host pirated video streams. Watch{' '}
                      <strong className="text-white">{title}</strong> legally on the platforms below
                      (data directly from AniList):
                    </p>

                    {licensedPlatforms.length > 0 ? (
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        {licensedPlatforms.slice(0, 6).map((p) => (
                          <a
                            key={p.id}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn px-3.5 py-2 text-xs font-medium text-sky-200"
                          >
                            {p.site}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400">
                        No regional streaming links listed on AniList for this title yet.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {embedSrc && (
                        <button
                          type="button"
                          onClick={() => setStage('trailer')}
                          className="glass-btn px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Replay Trailer
                        </button>
                      )}
                      <Link
                        to={detail ? getMediaHref(detail) : `/anime/${slug}`}
                        className="glass-btn glass-btn--bright px-4 py-2 text-xs sm:text-sm font-semibold"
                      >
                        Full Anime Details
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Playback Bar */}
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

            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {tileNumbers.map((num) => {
                const active = num === epNum;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setEpisode(num)}
                    className={`watch-tile rounded-xl border py-2 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'watch-tile--active'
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
