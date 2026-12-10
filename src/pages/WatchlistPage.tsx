import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, HardDrive, Trash2 } from 'lucide-react';
import {
  clearHistory,
  clearWatchlist,
  removeHistoryItem,
  removeWatchlistItem,
  useBrowserLibrary,
} from '../lib/storage';
import { showToast } from '../lib/toast';

export const WatchlistPage: React.FC = () => {
  const { watchlist, history } = useBrowserLibrary();
  const [tab, setTab] = useState<'all' | 'anime' | 'manga' | 'history'>('all');

  const filteredWatchlist =
    tab === 'all'
      ? watchlist
      : watchlist.filter((w) => w.mediaType === tab);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-300">
              <HardDrive className="h-3.5 w-3.5" />
              Saved Locally in Your Browser
            </div>
            <h1 className="font-heading text-4xl sm:text-5xl text-white">
              Your Saved Library
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl">
              Zero accounts or databases needed—your Watch Later list and Continue Watching history
              are stored privately in your browser&apos;s <code className="text-zinc-300">localStorage</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {watchlist.length > 0 && tab !== 'history' && (
              <button
                type="button"
                onClick={() => {
                  clearWatchlist();
                  showToast('Cleared browser watchlist.');
                }}
                className="glass-btn px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Saved
              </button>
            )}
            {history.length > 0 && tab === 'history' && (
              <button
                type="button"
                onClick={() => {
                  clearHistory();
                  showToast('Cleared viewing history.');
                }}
                className="glass-btn px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All Saved (${watchlist.length})` },
            {
              id: 'anime',
              label: `Anime (${watchlist.filter((w) => w.mediaType === 'anime').length})`,
            },
            {
              id: 'manga',
              label: `Manga & Novels (${watchlist.filter((w) => w.mediaType === 'manga').length})`,
            },
            { id: 'history', label: `History (${history.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-zinc-950'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === 'history' ? (
          history.length === 0 ? (
            <div className="rounded-3xl glass-surface p-12 text-center space-y-3">
              <Clock className="h-8 w-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-300">No viewing history yet.</p>
              <Link to="/anime" className="glass-btn px-5 py-2 text-xs">
                Explore Anime
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.map((h) => (
                <div
                  key={`${h.mediaType}-${h.slug}`}
                  className="flex items-center gap-4 rounded-2xl glass-surface p-3"
                >
                  <Link
                    to={
                      h.mediaType === 'anime'
                        ? `/watch/${h.slug}?ep=${h.episode || 1}&language=${h.language || 'sub'}`
                        : `/manga/${h.slug}`
                    }
                    className="h-20 w-14 shrink-0 overflow-hidden rounded-xl"
                  >
                    <img src={h.poster} alt={h.title} className="h-full w-full object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={
                        h.mediaType === 'anime'
                          ? `/watch/${h.slug}?ep=${h.episode || 1}&language=${h.language || 'sub'}`
                          : `/manga/${h.slug}`
                      }
                      className="font-heading text-lg text-white truncate block hover:text-sky-300"
                    >
                      {h.title}
                    </Link>
                    <p className="text-xs text-sky-300">
                      {h.mediaType === 'anime'
                        ? `Episode ${h.episode || 1} • ${(h.language || 'sub').toUpperCase()}`
                        : 'Manga / Novel'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeHistoryItem(h.slug, h.mediaType)}
                    aria-label="Remove from history"
                    className="h-8 w-8 rounded-full bg-white/5 text-zinc-400 hover:bg-white/15 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : filteredWatchlist.length === 0 ? (
          <div className="rounded-3xl glass-surface p-12 text-center space-y-3">
            <Bookmark className="h-8 w-8 text-zinc-500 mx-auto" />
            <p className="text-sm text-zinc-300">
              Your browser watchlist is empty. Click <strong>+ Watch Later</strong> on any Anime or
              Manga to save it here!
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/anime" className="glass-btn px-5 py-2 text-xs">
                Browse Anime
              </Link>
              <Link to="/manga" className="glass-btn px-5 py-2 text-xs">
                Browse Manga &amp; Novels
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {filteredWatchlist.map((item) => {
              const href =
                item.mediaType === 'manga' ? `/manga/${item.slug}` : `/anime/${item.slug}`;
              return (
                <div key={`${item.mediaType}-${item.slug}`} className="group relative">
                  <Link
                    to={href}
                    className="poster-card block aspect-[2/3] overflow-hidden rounded-2xl relative"
                  >
                    <img
                      src={item.poster}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-100 backdrop-blur-md">
                      {item.format || item.mediaType}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      removeWatchlistItem(item.slug, item.mediaType);
                      showToast(`Removed "${item.title}" from watchlist.`);
                    }}
                    aria-label={`Remove ${item.title}`}
                    className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-black/75 text-zinc-300 hover:text-white border border-white/15 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    to={href}
                    className="mt-2 block text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 hover:text-white"
                  >
                    {item.title}
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
