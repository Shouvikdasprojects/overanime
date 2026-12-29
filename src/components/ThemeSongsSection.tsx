import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Headphones,
  Music,
  Pause,
  Play,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface ThemeItem {
  id: string;
  type: 'OP' | 'ED';
  sequence: number;
  title: string;
  artist: string;
  audioUrl: string | null;
  videoUrl: string | null;
}

interface ThemeSongsSectionProps {
  anilistId: number;
  animeTitle: string;
  poster: string;
}

const CACHE_PREFIX = 'oa_themes_v1_';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const ThemeSongsSection: React.FC<ThemeSongsSectionProps> = ({
  anilistId,
  animeTitle,
  poster,
}) => {
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<'audio' | 'video'>('audio');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSyncTime = useRef<number | null>(null);

  const cacheKey = `${CACHE_PREFIX}${anilistId}`;

  // Load cached themes silently on mount (no noisy 503/CORS console error!)
  useEffect(() => {
    setActiveId(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAttempted(false);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { expiresAt: number; data: ThemeItem[] };
        if (parsed.expiresAt > Date.now() && Array.isArray(parsed.data)) {
          setThemes(parsed.data);
          setAttempted(true);
          return;
        }
      }
    } catch {
      // ignore cache error
    }
    setThemes([]);
  }, [anilistId, cacheKey]);

  const loadFromAnimeThemes = async () => {
    setLoading(true);
    setAttempted(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://api.animethemes.moe/anime?filter[has]=resources&filter[site]=AniList&filter[external_id]=${anilistId}&include=animethemes.song.artists,animethemes.animethemeentries.videos.audio`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const anime = json?.anime?.[0];
      const rawThemes = Array.isArray(anime?.animethemes) ? anime.animethemes : [];

      const mapped: ThemeItem[] = rawThemes
        .map((t: Record<string, unknown>, idx: number) => {
          const type = t.type === 'ED' ? 'ED' : 'OP';
          const seq = typeof t.sequence === 'number' ? t.sequence : idx + 1;
          const song = (t.song || {}) as {
            title?: string;
            artists?: Array<{ name?: string }>;
          };
          const entries = Array.isArray(t.animethemeentries) ? t.animethemeentries : [];
          const firstEntry = entries[0] as {
            videos?: Array<{ link?: string; audio?: { link?: string } }>;
          } | undefined;
          const firstVideo = firstEntry?.videos?.[0];

          return {
            id: `${type}-${seq}-${idx}`,
            type,
            sequence: seq,
            title: song.title || `${type} ${seq}`,
            artist: (song.artists || []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
            videoUrl: firstVideo?.link || null,
            audioUrl: firstVideo?.audio?.link || null,
          } satisfies ThemeItem;
        })
        .filter((x: ThemeItem) => x.title);

      setThemes(mapped);
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ expiresAt: Date.now() + 24 * 60 * 60_000, data: mapped })
        );
      } catch {
        // ignore quota
      }
    } catch {
      setThemes([]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const activeTheme = themes.find((t) => t.id === activeId) || null;

  const selectTheme = (t: ThemeItem) => {
    if (activeId === t.id) {
      togglePlayPause();
      return;
    }
    pendingSyncTime.current = 0;
    setCurrentTime(0);
    setDuration(0);
    setActiveId(t.id);
    if (!t.audioUrl && t.videoUrl) setMode('video');
    else setMode('audio');
    setPlaying(true);
  };

  // Switch between Audio & Video seamlessly synced to exact same timestamp
  const switchMode = (nextMode: 'audio' | 'video') => {
    if (!activeTheme || nextMode === mode) return;
    if (nextMode === 'video' && !activeTheme.videoUrl) return;
    if (nextMode === 'audio' && !activeTheme.audioUrl) return;

    const activeEl = mode === 'audio' ? audioRef.current : videoRef.current;
    const savedTime = activeEl?.currentTime ?? currentTime;
    pendingSyncTime.current = savedTime;
    activeEl?.pause();
    setMode(nextMode);
  };

  const applyPendingSync = (el: HTMLMediaElement | null) => {
    if (!el) return;
    if (pendingSyncTime.current !== null) {
      try {
        el.currentTime = pendingSyncTime.current;
      } catch {
        // ignore seek before ready
      }
      pendingSyncTime.current = null;
    }
    if (playing) {
      el.play().catch(() => setPlaying(false));
    }
  };

  const togglePlayPause = () => {
    const el = mode === 'audio' ? audioRef.current : videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const handleSeek = (val: number) => {
    setCurrentTime(val);
    const el = mode === 'audio' ? audioRef.current : videoRef.current;
    if (el) el.currentTime = val;
  };

  const openings = themes.filter((t) => t.type === 'OP');
  const endings = themes.filter((t) => t.type === 'ED');

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-sky-400/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
            <Music className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl text-white">
              Opening &amp; Ending Songs
            </h2>
            <p className="text-xs text-zinc-400">
              {themes.length > 0
                ? 'Switch seamlessly between Music Player & Video — auto-synced!'
                : 'Stream themes & OSTs directly'}
            </p>
          </div>
        </div>

        {/* Fallback quick links always accessible */}
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${animeTitle} Opening OP`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-btn px-3.5 py-1.5 text-xs font-medium text-sky-200"
          >
            YouTube OP
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${animeTitle} Ending ED`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-btn px-3.5 py-1.5 text-xs font-medium text-indigo-200"
          >
            YouTube ED
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={`https://open.spotify.com/search/${encodeURIComponent(`${animeTitle} anime`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-btn px-3.5 py-1.5 text-xs font-medium text-emerald-200"
          >
            Spotify OST
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl liquid-skeleton" />
          ))}
        </div>
      ) : themes.length > 0 ? (
        <div className="space-y-4">
          {/* Active Synced Audio / Video Player */}
          {activeTheme && (
            <div className="rounded-3xl border border-sky-400/30 bg-gradient-to-br from-sky-500/10 via-[#0a0a12] to-indigo-500/10 p-4 sm:p-5 space-y-4 shadow-2xl">
              {mode === 'video' && activeTheme.videoUrl && (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-black">
                  <video
                    ref={videoRef}
                    src={activeTheme.videoUrl}
                    muted={muted}
                    playsInline
                    controls={false}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration || 0);
                      applyPendingSync(e.currentTarget);
                    }}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={() => setPlaying(false)}
                    onClick={togglePlayPause}
                    className="h-full w-full cursor-pointer object-contain bg-black"
                  />
                </div>
              )}

              {mode === 'audio' && activeTheme.audioUrl && (
                <audio
                  ref={audioRef}
                  src={activeTheme.audioUrl}
                  muted={muted}
                  onLoadedMetadata={(e) => {
                    setDuration(e.currentTarget.duration || 0);
                    applyPendingSync(e.currentTarget);
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                />
              )}

              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={poster}
                  alt={activeTheme.title}
                  className="h-14 w-11 rounded-xl object-cover shrink-0 border border-white/15"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-sky-400/20 border border-sky-400/40 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                      {activeTheme.type} {activeTheme.sequence}
                    </span>
                    <p className="text-sm font-semibold text-white truncate">
                      {activeTheme.title}
                    </p>
                  </div>
                  <p className="text-xs text-zinc-400 truncate">{activeTheme.artist}</p>

                  {/* Scrubber */}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[10px] text-zinc-400 w-9 tabular-nums">
                      {formatTime(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={currentTime}
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      aria-label="Seek theme playback"
                      className="flex-1 accent-sky-400 h-1.5 cursor-pointer"
                    />
                    <span className="text-[10px] text-zinc-400 w-9 text-right tabular-nums">
                      {formatTime(duration)}
                    </span>
                  </div>
                </div>

                {/* Controls + Audio/Video Sync Toggle */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={playing ? 'Pause' : 'Play'}
                    className="glass-btn glass-btn--bright h-10 w-10 p-0 cursor-pointer"
                  >
                    {playing ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="glass-btn h-9 w-9 p-0 cursor-pointer"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>

                  {activeTheme.audioUrl && activeTheme.videoUrl && (
                    <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1">
                      <button
                        type="button"
                        onClick={() => switchMode('audio')}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition ${
                          mode === 'audio' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Headphones className="h-3 w-3" />
                        Song
                      </button>
                      <button
                        type="button"
                        onClick={() => switchMode('video')}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition ${
                          mode === 'video' ? 'bg-sky-400 text-zinc-950' : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Video className="h-3 w-3" />
                        Video
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Openings & Endings Lists */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openings.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-sky-300">
                  Openings ({openings.length})
                </h3>
                {openings.map((t) => {
                  const isActive = t.id === activeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTheme(t)}
                      className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition cursor-pointer active:scale-[0.99] ${
                        isActive
                          ? 'border-sky-400/60 bg-sky-400/15'
                          : 'border-white/10 bg-[#0b0b12] hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-sky-400 text-zinc-950' : 'bg-white/10 text-white'
                        }`}
                      >
                        {isActive && playing ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          OP {t.sequence}: {t.title}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">{t.artist}</p>
                      </div>
                      <span className="text-[10px] text-sky-300 font-semibold shrink-0">
                        {t.videoUrl ? 'Song + Video' : 'Audio'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {endings.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
                  Endings ({endings.length})
                </h3>
                {endings.map((t) => {
                  const isActive = t.id === activeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTheme(t)}
                      className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition cursor-pointer active:scale-[0.99] ${
                        isActive
                          ? 'border-indigo-400/60 bg-indigo-400/15'
                          : 'border-white/10 bg-[#0b0b12] hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-indigo-400 text-zinc-950' : 'bg-white/10 text-white'
                        }`}
                      >
                        {isActive && playing ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          ED {t.sequence}: {t.title}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">{t.artist}</p>
                      </div>
                      <span className="text-[10px] text-indigo-300 font-semibold shrink-0">
                        {t.videoUrl ? 'Song + Video' : 'Audio'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl glass-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-zinc-400">
            {attempted
              ? 'AnimeThemes server is temporarily unavailable — use YouTube OP, YouTube ED, or Spotify OST above.'
              : 'Tap to load in-app synced OP/ED Song & Video player, or listen via YouTube / Spotify.'}
          </p>
          <button
            type="button"
            onClick={loadFromAnimeThemes}
            className="glass-btn px-4 py-2 text-xs font-semibold text-sky-200 shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {attempted ? 'Retry Theme Player' : 'Load Theme Player'}
          </button>
        </div>
      )}
    </section>
  );
};
