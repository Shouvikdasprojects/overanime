import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FastForward,
  Film,
  FolderOpen,
  Maximize,
  Minimize,
  Play,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  ShieldCheck,
  SkipForward,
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
import {
  buildEmbedUrl,
  parseEmbedMessage,
  type EmbedSource,
  type EmbedTrack,
} from '../lib/embedAdapter';
import { useDisplayMode } from '../lib/displayMode';
import {
  buildYouTubePlaylistEmbedUrl,
  buildYouTubeVideoEmbedUrl,
  getAvailableHindiDubs,
  loadOfficialYtIndex,
  type OfficialYtIndex,
} from '../lib/hindiDub';
import {
  clearResumeSeconds,
  formatResumeTime,
  getResumeSeconds,
  saveResumeSeconds,
} from '../lib/playbackProgress';
import { NotFoundPage } from './NotFoundPage';
import { ShareButton } from '../components/ShareButton';
import type { AniListMediaDetail } from '../types/anilist';

type PlayerMode = 'stream' | 'hindi' | 'trailer' | 'platforms' | 'local';

const STREAM_PREFS_KEY = 'oa_player_prefs_v1';

interface PlayerPrefs {
  autoPlay: boolean;
  autoSkip: boolean;
  autoNext: boolean;
}

function readStreamPrefs(): PlayerPrefs {
  try {
    const raw =
      localStorage.getItem(STREAM_PREFS_KEY) || localStorage.getItem('oa_stream_prefs_v1');
    if (!raw) return { autoPlay: true, autoSkip: true, autoNext: true };
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    return {
      autoPlay: parsed.autoPlay !== false,
      autoSkip: parsed.autoSkip !== false,
      autoNext: parsed.autoNext !== false,
    };
  } catch {
    return { autoPlay: true, autoSkip: true, autoNext: true };
  }
}

export const WatchPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  useBrowserLibrary();

  const streamAccess = useDisplayMode();
  const streamEnabled = streamAccess.enabled;

  const epNum = Math.max(1, Number(searchParams.get('ep') || '1'));
  const rawLang = searchParams.get('language');
  const track: EmbedTrack =
    rawLang === 'dub'
      ? 'dub'
      : rawLang === 'hsub' && streamEnabled
        ? 'hsub'
        : rawLang === 'sub'
          ? 'sub'
          : streamEnabled
            ? streamAccess.defaultTrack
            : 'sub';
  const lang: 'sub' | 'dub' = track === 'dub' ? 'dub' : 'sub';

  const [detail, setDetail] = useState<AniListMediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<PlayerMode>(() => (streamEnabled ? 'stream' : 'trailer'));
  const [streamSource, setStreamSource] = useState<EmbedSource>(() => streamAccess.defaultSource);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamPrefs, setStreamPrefs] = useState<PlayerPrefs>(() => readStreamPrefs());
  const [resumeStartSeconds, setResumeStartSeconds] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveDuration, setLiveDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastSavedAtRef = useRef(0);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [epSearch, setEpSearch] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [officialYt, setOfficialYt] = useState<OfficialYtIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadOfficialYtIndex().then((idx) => {
      if (alive) setOfficialYt(idx);
    });
    return () => {
      alive = false;
    };
  }, []);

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

  const activeStreamId =
    streamSource === 'mal' && detail?.idMal ? detail.idMal : detail?.id ?? null;
  const effectiveSource: EmbedSource =
    streamSource === 'mal' && detail?.idMal ? 'mal' : 'anilist';

  const zokoEmbedUrl = useMemo(() => {
    if (!streamEnabled || !activeStreamId) return null;
    return buildEmbedUrl({
      source: effectiveSource,
      id: activeStreamId,
      episode: epNum,
      track,
      color: '38bdf8',
      autoplay: streamPrefs.autoPlay,
      autoSkip: streamPrefs.autoSkip,
      autoNext: streamPrefs.autoNext,
      startTime: resumeStartSeconds > 0 ? resumeStartSeconds : undefined,
    });
  }, [
    streamEnabled,
    activeStreamId,
    effectiveSource,
    epNum,
    track,
    streamPrefs.autoPlay,
    streamPrefs.autoSkip,
    streamPrefs.autoNext,
    resumeStartSeconds,
  ]);

  // Load saved resume position when switching anime or episode
  useEffect(() => {
    if (!detail) {
      setResumeStartSeconds(0);
      setLiveSeconds(0);
      setLiveDuration(0);
      return;
    }
    const saved = getResumeSeconds(detail.id, epNum);
    setResumeStartSeconds(saved);
    setLiveSeconds(saved);
    setLiveDuration(0);
    lastSavedAtRef.current = 0;
  }, [detail, epNum]);

  // If streaming access is disabled while on stream mode, fall back cleanly to trailer/platforms
  useEffect(() => {
    if (!streamEnabled && mode === 'stream') {
      setMode('trailer');
    } else if (streamEnabled && mode === 'trailer') {
      setMode('stream');
    }
  }, [streamEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset stream source & error when switching anime/episode/track
  useEffect(() => {
    setStreamError(null);
  }, [slug, epNum, track, streamSource, reloadNonce]);

  useEffect(() => {
    try {
      localStorage.setItem(STREAM_PREFS_KEY, JSON.stringify(streamPrefs));
    } catch {
      // ignore storage errors
    }
  }, [streamPrefs]);

  // Listen to ZokoAnime player postMessage events (origin-verified)
  useEffect(() => {
    if (!streamEnabled || mode !== 'stream' || !detail) return;
    const onMessage = (event: MessageEvent) => {
      const msg = parseEmbedMessage(event);
      if (!msg) return;
      const evtType = String(msg.type || msg.event || '').toLowerCase();
      const payload = (msg.data && typeof msg.data === 'object' ? msg.data : msg) as Record<
        string,
        unknown
      >;

      // Save playback progress for seamless resume
      if (evtType === 'progress' || evtType === 'timeupdate' || evtType === 'time') {
        const rawSec = Number(payload.currentTime ?? payload.time ?? payload.seconds ?? NaN);
        const rawDur = Number(payload.duration ?? NaN);
        if (Number.isFinite(rawSec) && rawSec >= 0) {
          setLiveSeconds(Math.floor(rawSec));
        }
        if (Number.isFinite(rawDur) && rawDur > 0) {
          setLiveDuration(Math.floor(rawDur));
        }
        if (Number.isFinite(rawSec) && rawSec >= 3) {
          const now = Date.now();
          if (now - lastSavedAtRef.current >= 4000) {
            lastSavedAtRef.current = now;
            saveResumeSeconds(
              detail.id,
              epNum,
              rawSec,
              Number.isFinite(rawDur) ? rawDur : undefined
            );
          }
        }
      } else if (evtType === 'complete' || evtType === 'ended') {
        clearResumeSeconds(detail.id, epNum);
        setResumeStartSeconds(0);
        const currentEntry = getWatchlistEntry(detail.id, 'anime');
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
          progress: Math.max(currentEntry?.progress ?? 0, epNum),
          favorite: currentEntry?.favorite ?? false,
        });
        if (streamPrefs.autoNext && epNum < totalEpisodes) {
          setSearchParams({ ep: String(epNum + 1), language: track });
          showToast(`Auto-playing Episode ${epNum + 1}`, 'success');
        }
      } else if (evtType === 'error') {
        setStreamError('Stream failed to load on this source or track. Try switching source/track or reload.');
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [streamEnabled, mode, detail, epNum, totalEpisodes, track, streamPrefs.autoNext, setSearchParams]);

  const hindiDubs = useMemo(
    () => getAvailableHindiDubs(detail, officialYt, epNum),
    [detail, officialYt, epNum]
  );
  const primaryHindiEmbed =
    hindiDubs.find((h) => h.youtubeVideoId || h.youtubePlaylistId) || null;
  const hindiEmbedSrc = primaryHindiEmbed?.youtubeVideoId
    ? buildYouTubeVideoEmbedUrl(primaryHindiEmbed.youtubeVideoId, {
        autoplay: true,
        startSeconds: resumeStartSeconds,
      })
    : primaryHindiEmbed?.youtubePlaylistId
      ? buildYouTubePlaylistEmbedUrl(primaryHindiEmbed.youtubePlaylistId, epNum, {
          autoplay: true,
          startSeconds: resumeStartSeconds,
        })
      : null;

  // If user switches to an anime without Hindi dub while on hindi tab, fall back cleanly
  useEffect(() => {
    if (!loading && detail && mode === 'hindi' && hindiDubs.length === 0) {
      setMode(streamEnabled ? 'stream' : embedSrc ? 'trailer' : 'platforms');
    }
  }, [loading, detail, mode, hindiDubs.length, streamEnabled, embedSrc]);

  // Auto-select platforms if no trailer exists when user explicitly picks trailer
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
    setSearchParams({ ep: String(nextEp), language: streamEnabled ? track : lang });
    if (mode !== 'local') {
      setMode(streamEnabled ? 'stream' : embedSrc ? 'trailer' : 'platforms');
    }
  };

  const setTrack = (nextTrack: EmbedTrack) => {
    setSearchParams({ ep: String(epNum), language: nextTrack });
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

  const handleSeekBy = (deltaSeconds: number) => {
    if (!detail) return;
    if (mode === 'local' && localVideoRef.current) {
      const vid = localVideoRef.current;
      const maxTime = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : Infinity;
      const next = Math.max(0, Math.min(maxTime, vid.currentTime + deltaSeconds));
      vid.currentTime = next;
      setLiveSeconds(Math.floor(next));
      saveResumeSeconds(detail.id, epNum, next, Number.isFinite(vid.duration) ? vid.duration : undefined);
      return;
    }
    const base = liveSeconds > 0 ? liveSeconds : resumeStartSeconds;
    const maxTime = liveDuration > 0 ? Math.max(0, liveDuration - 1) : Infinity;
    const next = Math.max(0, Math.min(maxTime, Math.floor(base + deltaSeconds)));
    setLiveSeconds(next);
    setResumeStartSeconds(next);
    saveResumeSeconds(detail.id, epNum, next, liveDuration > 0 ? liveDuration : undefined);
    setReloadNonce((n) => n + 1);
  };

  // Sync fullscreen state & auto-unlock orientation when exiting fullscreen
  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        try {
          const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
          orientation?.unlock?.();
        } catch {
          // ignore unsupported orientation unlock
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const el = playerContainerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;

    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await doc.webkitExitFullscreen?.();
      } else if (el) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else await el.webkitRequestFullscreen?.();

        // Auto-rotate to landscape on supported mobile/tablet browsers
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
          };
          await orientation?.lock?.('landscape');
        } catch {
          // desktop browsers / iOS Safari reject lock safely
        }
      }
    } catch {
      // ignore fullscreen permission errors
    }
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
                  EPISODE {epNum} OF {totalEpisodes} • {track.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {detail && (
              <>
                <ShareButton
                  title={`${title} — Episode ${epNum}`}
                  text={`Watch ${title} Episode ${epNum} on OverAnime`}
                  image={getPosterImage(detail)}
                  compact
                />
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
              </>
            )}
            <Link to="/data" className="hidden sm:inline-flex glass-btn px-3.5 py-2 text-xs text-sky-300">
              <Database className="h-3.5 w-3.5" />
              AniList
            </Link>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {streamEnabled && (
            <button
              type="button"
              onClick={() => setMode('stream')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                mode === 'stream'
                  ? 'bg-sky-400 text-zinc-950 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Stream
            </button>
          )}

          {hindiDubs.length > 0 && (
            <button
              type="button"
              onClick={() => setMode('hindi')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                mode === 'hindi'
                  ? 'bg-orange-400 text-zinc-950 shadow-[0_0_20px_rgba(251,146,60,0.35)]'
                  : 'bg-orange-500/15 text-orange-200 border border-orange-400/35 hover:bg-orange-500/25'
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Hindi Dub
            </button>
          )}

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
            {streamEnabled ? 'Trailer' : 'Player'}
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
                ? 'bg-white text-zinc-950'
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
            <div
              ref={playerContainerRef}
              className={`relative w-full overflow-hidden bg-black ${
                isFullscreen
                  ? 'fixed inset-0 h-screen w-screen rounded-none border-0 flex items-center justify-center'
                  : 'aspect-video rounded-3xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
              }`}
            >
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
                      ref={localVideoRef}
                      key={`${localVideoUrl}-${epNum}-${reloadNonce}`}
                      src={localVideoUrl}
                      controls
                      autoPlay={streamPrefs.autoPlay}
                      playsInline
                      onLoadedMetadata={(e) => {
                        if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                          setLiveDuration(Math.floor(e.currentTarget.duration));
                        }
                        if (resumeStartSeconds >= 5 && e.currentTarget.duration > resumeStartSeconds + 5) {
                          e.currentTarget.currentTime = resumeStartSeconds;
                        }
                      }}
                      onTimeUpdate={(e) => {
                        if (!detail) return;
                        setLiveSeconds(Math.floor(e.currentTarget.currentTime));
                        const now = Date.now();
                        if (now - lastSavedAtRef.current >= 4000) {
                          lastSavedAtRef.current = now;
                          saveResumeSeconds(
                            detail.id,
                            epNum,
                            e.currentTarget.currentTime,
                            e.currentTarget.duration
                          );
                        }
                      }}
                      onPause={(e) => {
                        if (!detail) return;
                        saveResumeSeconds(
                          detail.id,
                          epNum,
                          e.currentTarget.currentTime,
                          e.currentTarget.duration
                        );
                      }}
                      onEnded={() => {
                        if (!detail) return;
                        clearResumeSeconds(detail.id, epNum);
                        setResumeStartSeconds(0);
                        handleMarkWatched();
                        if (streamPrefs.autoNext && epNum < totalEpisodes) {
                          setSearchParams({ ep: String(epNum + 1), language: streamEnabled ? track : lang });
                          showToast(`Ready for Episode ${epNum + 1}`, 'success');
                        }
                      }}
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
              ) : streamEnabled && mode === 'stream' && zokoEmbedUrl ? (
                <>
                  <iframe
                    key={`${effectiveSource}-${activeStreamId}-${epNum}-${track}-${reloadNonce}`}
                    src={zokoEmbedUrl}
                    title={`${title} — Episode ${epNum} (${track.toUpperCase()})`}
                    allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="origin"
                    className="h-full w-full border-0 bg-black"
                  />
                  {streamError && (
                    <div className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-[#0b0b12]/95 px-4 py-2.5 text-xs text-amber-200 backdrop-blur-md">
                      <span className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                        {streamError}
                      </span>
                      <div className="flex items-center gap-2">
                        {detail?.idMal && (
                          <button
                            type="button"
                            onClick={() =>
                              setStreamSource((s) => (s === 'anilist' ? 'mal' : 'anilist'))
                            }
                            className="glass-btn px-2.5 py-1 text-[11px] cursor-pointer"
                          >
                            Switch to {effectiveSource === 'anilist' ? 'MAL' : 'AniList'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReloadNonce((n) => n + 1)}
                          className="glass-btn px-2.5 py-1 text-[11px] cursor-pointer"
                        >
                          Reload
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : mode === 'hindi' && hindiDubs.length > 0 ? (
                hindiEmbedSrc ? (
                  <iframe
                    key={`hindi-${detail?.id}-${epNum}-${reloadNonce}`}
                    src={hindiEmbedSrc}
                    title={`${title} — Episode ${epNum} (Hindi Dub)`}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0 bg-black"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center p-5 sm:p-8 overflow-y-auto">
                    <img
                      src={backdrop}
                      alt={title}
                      className="absolute inset-0 h-full w-full object-cover opacity-22 blur-md scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/80 to-[#050507]/70" />
                    <div className="relative z-10 max-w-xl w-full rounded-3xl glass-surface p-6 text-center space-y-4">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-orange-400/35 bg-orange-500/15 text-orange-300">
                        <PlayCircle className="h-6 w-6" />
                      </div>
                      <h2 className="font-heading text-2xl sm:text-3xl text-white">
                        {title} — Official Hindi Dub
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-300">
                        Available officially on the platform{hindiDubs.length > 1 ? 's' : ''} below:
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {hindiDubs.map((h) => (
                          <a
                            key={h.id}
                            href={h.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn px-4 py-2 text-xs font-semibold text-orange-200 hover:text-white border border-orange-400/30"
                          >
                            {h.label}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ))}
                      </div>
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
                          href={`https://www.youtube.com/@MuseIndiaChannel/search?query=${ytSearchBase}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-rose-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                          Muse India
                        </a>
                        <a
                          href={`https://www.youtube.com/@Muse_HindiDub/search?query=${encodeURIComponent(`${title} Hindi`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-orange-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-orange-400" />
                          Muse Hindi Dub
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
                          href={`https://www.youtube.com/@AniOneIN/search?query=${ytSearchBase}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn px-3.5 py-1.5 text-xs text-rose-200"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                          Ani-One India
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

              {streamEnabled ? (
                <div className="relative grid grid-cols-3 rounded-full border border-white/15 bg-black/50 p-1 w-52">
                  <div
                    aria-hidden="true"
                    className="watch-seg-thumb absolute top-1 bottom-1 left-1 w-[calc(33.333%-2.66px)] rounded-full"
                    style={{
                      transform:
                        track === 'dub'
                          ? 'translateX(200%)'
                          : track === 'hsub'
                            ? 'translateX(100%)'
                            : 'translateX(0%)',
                    }}
                  />
                  {(['sub', 'hsub', 'dub'] as EmbedTrack[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTrack(t)}
                      className={`relative z-10 py-1 text-[11px] font-semibold uppercase cursor-pointer ${
                        track === t ? 'text-sky-100' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t === 'hsub' ? 'H-SUB' : t.toUpperCase()}
                    </button>
                  ))}
                </div>
              ) : (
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
                    onClick={() => setTrack('sub')}
                    className={`relative z-10 py-1 text-xs font-semibold uppercase cursor-pointer ${
                      lang === 'sub' ? 'text-sky-100' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    SUB
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrack('dub')}
                    className={`relative z-10 py-1 text-xs font-semibold uppercase cursor-pointer ${
                      lang === 'dub' ? 'text-sky-100' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    DUB
                  </button>
                </div>
              )}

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

            {/* Playback Options Bar (Available for both master stream & public players) */}
            {(mode === 'stream' || mode === 'hindi' || mode === 'local') && detail && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b0b12]/80 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {streamEnabled && mode === 'stream' ? (
                    <>
                      <span className="text-[11px] uppercase tracking-wider text-zinc-400 mr-1">
                        ID Source:
                      </span>
                      <button
                        type="button"
                        onClick={() => setStreamSource('anilist')}
                        className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                          effectiveSource === 'anilist'
                            ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
                            : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        AniList #{detail.id}
                      </button>
                      {detail.idMal && (
                        <button
                          type="button"
                          onClick={() => setStreamSource('mal')}
                          className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                            effectiveSource === 'mal'
                              ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
                              : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:text-white'
                          }`}
                        >
                          MAL #{detail.idMal}
                        </button>
                      )}
                    </>
                  ) : resumeStartSeconds > 0 ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 text-sky-200 font-medium">
                      Resuming from {formatResumeTime(resumeStartSeconds)}
                      <button
                        type="button"
                        onClick={() => {
                          clearResumeSeconds(detail.id, epNum);
                          setResumeStartSeconds(0);
                          setReloadNonce((n) => n + 1);
                        }}
                        className="text-[11px] underline text-sky-100 hover:text-white cursor-pointer"
                      >
                        Start Over
                      </button>
                    </span>
                  ) : (
                    <span className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Playback Controls
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(liveSeconds > 0 || liveDuration > 0) && (
                    <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] font-mono text-zinc-200 tabular-nums">
                      {formatResumeTime(liveSeconds)}
                      {liveDuration > 0 ? ` / ${formatResumeTime(liveDuration)}` : ''}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSeekBy(-10)}
                    title={mode === 'local' ? 'Rewind 10 seconds' : 'Rewind 10 seconds (reloads player at target time)'}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-semibold text-zinc-200 hover:bg-white/15 hover:text-white cursor-pointer transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    -10s
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSeekBy(10)}
                    title={mode === 'local' ? 'Skip forward 10 seconds' : 'Skip forward 10 seconds (reloads player at target time)'}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-semibold text-zinc-200 hover:bg-white/15 hover:text-white cursor-pointer transition"
                  >
                    +10s
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen (auto-rotates on mobile/tablet)'}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Toggle fullscreen'}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-semibold text-zinc-200 hover:bg-white/15 hover:text-white cursor-pointer transition"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {streamEnabled && mode === 'stream' && resumeStartSeconds > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearResumeSeconds(detail.id, epNum);
                        setResumeStartSeconds(0);
                        setReloadNonce((n) => n + 1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer transition"
                    >
                      Resume {formatResumeTime(resumeStartSeconds)} ×
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setStreamPrefs((p) => ({ ...p, autoPlay: !p.autoPlay }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold cursor-pointer border transition ${
                      streamPrefs.autoPlay
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Auto-Play {streamPrefs.autoPlay ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStreamPrefs((p) => ({ ...p, autoSkip: !p.autoSkip }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold cursor-pointer border transition ${
                      streamPrefs.autoSkip
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    Auto-Skip {streamPrefs.autoSkip ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStreamPrefs((p) => ({ ...p, autoNext: !p.autoNext }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold cursor-pointer border transition ${
                      streamPrefs.autoNext
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Auto-Next {streamPrefs.autoNext ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    aria-label="Reload player"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-semibold text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reload
                  </button>
                </div>
              </div>
            )}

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
