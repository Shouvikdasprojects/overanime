import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Loader2, Search, Star, X } from 'lucide-react';
import {
  ANILIST_GENRES,
  discoverMedia,
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  stripHtml,
} from '../lib/anilistClient';
import type { AniListMedia } from '../types/anilist';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'anime' | 'manga'>('anime');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AniListMedia[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setExpandedId(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await discoverMedia({
          type: tab === 'anime' ? 'ANIME' : 'MANGA',
          search: trimmed,
          sort: ['SEARCH_MATCH', 'POPULARITY_DESC'],
          perPage: 12,
        });
        if (!cancelled) setResults(res.media || []);
      } catch (err) {
        if (!cancelled) setErrorMsg(err instanceof Error ? err.message : 'Search failed');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, tab]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    navigate(`/search?q=${encodeURIComponent(query.trim())}&type=${tab}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search OverAnime"
      className="search-scrim-in fixed inset-0 z-[80] flex items-start justify-center bg-black/78 px-3 sm:px-6 pt-14 sm:pt-24 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="search-panel-in w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#0a0a0f] shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-white/10 px-4 sm:px-5 py-3.5"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 text-sky-400 animate-spin shrink-0" />
          ) : (
            <Search className="h-5 w-5 text-zinc-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === 'anime'
                ? 'Search anime (e.g. Frieren, One Piece, Solo Leveling)...'
                : 'Search manga, manhwa, light novels...'
            }
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/20 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        {/* Category Tabs */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 sm:px-5 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('anime')}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition cursor-pointer ${
                tab === 'anime'
                  ? 'bg-white text-zinc-950'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
              }`}
            >
              Anime
            </button>
            <button
              type="button"
              onClick={() => setTab('manga')}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition cursor-pointer ${
                tab === 'manga'
                  ? 'bg-white text-zinc-950'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
              }`}
            >
              Manga &amp; Novels
            </button>
          </div>
          <span className="hidden sm:inline text-[11px] text-zinc-400">
            Powered by AniList • Press Enter for all results
          </span>
        </div>

        {/* Results */}
        <div className="max-h-[62svh] overflow-y-auto p-3 sm:p-4 space-y-2">
          {errorMsg && (
            <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-200">
              {errorMsg}
            </div>
          )}

          {!query.trim() && (
            <div className="py-5 px-2 space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Quick Browse Genres
              </p>
              <div className="flex flex-wrap gap-2">
                {ANILIST_GENRES.slice(0, 12).map((genre) => (
                  <Link
                    key={genre}
                    to={`/catalog/discover?genre=${encodeURIComponent(genre)}&type=${tab}`}
                    onClick={onClose}
                    className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/15 hover:text-white transition"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {query.trim().length >= 2 && !loading && results.length === 0 && !errorMsg && (
            <div className="py-10 text-center text-sm text-zinc-300">
              No {tab} matches found for &ldquo;{query}&rdquo;.
            </div>
          )}

          {results.map((item) => {
            const title = getDisplayTitle(item.title);
            const poster = getPosterImage(item);
            const score = getScoreText(item);
            const isExpanded = expandedId === item.id;
            const detailPath = getMediaHref(item);
            const year = getMediaYear(item);
            const format = getFormatLabel(item);
            const synopsis = stripHtml(item.description);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-white/20 hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-3 p-2.5">
                  <Link
                    to={detailPath}
                    onClick={onClose}
                    className="h-16 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-900"
                  >
                    <img
                      src={poster}
                      alt={title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <Link to={detailPath} onClick={onClose} className="min-w-0 flex-1">
                    <h4 className="font-heading text-lg text-white truncate">{title}</h4>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-200">
                        {format}
                      </span>
                      {year && <span>{year}</span>}
                      {score && (
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {score}
                        </span>
                      )}
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    aria-label="Toggle quick preview"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-300 hover:bg-white/15 cursor-pointer"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/10 px-3.5 py-3 text-xs text-zinc-300 space-y-2.5">
                    <p className="line-clamp-3 leading-relaxed">
                      {synopsis || 'Open details to view full metadata, characters, and recommendations.'}
                    </p>
                    <Link
                      to={detailPath}
                      onClick={onClose}
                      className="glass-btn px-3.5 py-1.5 text-xs font-medium"
                    >
                      View details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
