import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Clock,
  Download,
  HardDrive,
  Heart,
  LogIn,
  LogOut,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearHistory,
  clearWatchlist,
  exportLibraryBackup,
  importLibraryBackup,
  removeHistoryItem,
  removeWatchlistItem,
  useBrowserLibrary,
} from '../lib/storage';
import { useAuth } from '../lib/auth';
import { registerSlug, slugify } from '../lib/anilistClient';
import { showToast } from '../lib/toast';

interface WatchlistPageProps {
  onOpenAuth: () => void;
}

export const WatchlistPage: React.FC<WatchlistPageProps> = ({ onOpenAuth }) => {
  const { watchlist, history } = useBrowserLibrary();
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<'all' | 'watching' | 'plan' | 'completed' | 'favorites' | 'manga' | 'history'>('all');
  const fileRef = useRef<HTMLInputElement>(null);

  const filteredWatchlist = watchlist.filter((w) => {
    if (tab === 'all') return true;
    if (tab === 'favorites') return Boolean(w.favorite);
    if (tab === 'manga') return w.mediaType === 'manga';
    return w.status === tab;
  });

  const handleExport = () => {
    const json = exportLibraryBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `overanime-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded!', 'success');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importLibraryBackup(text);
    if (res.ok) showToast(`Imported ${res.count} saved titles!`, 'success');
    else showToast(res.error);
    e.target.value = '';
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-7">
        {/* Local Account Card */}
        <section className="rounded-3xl border border-sky-400/25 bg-gradient-to-r from-sky-500/10 via-[#0c0c14] to-indigo-500/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {user ? (
              <div
                className="h-14 w-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-lg"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            ) : (
              <div className="h-14 w-14 rounded-2xl border border-sky-400/35 bg-sky-400/15 text-sky-300 flex items-center justify-center shrink-0">
                <HardDrive className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-heading text-2xl sm:text-3xl text-white truncate">
                {user ? user.name : 'Guest Library (Local Browser)'}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                {user
                  ? `${user.email} • Saved privately in localStorage`
                  : 'Sign in locally to keep separate personal profiles in this browser.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  signOut();
                  showToast('Signed out. Your profile data remains saved locally.');
                }}
                className="glass-btn px-4 py-2 text-xs font-medium text-rose-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="glass-btn glass-btn--bright px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Create Profile
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              className="glass-btn px-3.5 py-2 text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="glass-btn px-3.5 py-2 text-xs cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </section>

        {/* Header & Clear Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All (${watchlist.length})` },
              { id: 'watching', label: `Watching (${watchlist.filter((w) => w.status === 'watching').length})` },
              { id: 'plan', label: `Plan (${watchlist.filter((w) => w.status === 'plan').length})` },
              { id: 'completed', label: `Done (${watchlist.filter((w) => w.status === 'completed').length})` },
              { id: 'favorites', label: `Favorites (${watchlist.filter((w) => w.favorite).length})` },
              { id: 'manga', label: `Manga (${watchlist.filter((w) => w.mediaType === 'manga').length})` },
              { id: 'history', label: `History (${history.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-white text-zinc-950'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'history' && history.length > 0 && (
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
          {tab !== 'history' && watchlist.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearWatchlist();
                showToast('Cleared library.');
              }}
              className="glass-btn px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Library
            </button>
          )}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {history.map((h) => {
                const slug = slugify(h.title);
                registerSlug(h.mediaType, slug, h.id);
                const hLink =
                  h.mediaType === 'anime'
                    ? `/watch/${slug}?ep=${h.episode || 1}&language=${h.language || 'sub'}`
                    : `/manga/${slug}`;
                return (
                <div
                  key={`${h.mediaType}-${h.id}`}
                  className="flex items-center gap-3.5 rounded-2xl glass-surface p-3"
                >
                  <Link
                    to={hLink}
                    className="h-20 w-14 shrink-0 overflow-hidden rounded-xl"
                  >
                    <img src={h.poster} alt={h.title} className="h-full w-full object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={hLink}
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
                    onClick={() => removeHistoryItem(h.id, h.mediaType)}
                    aria-label="Remove from history"
                    className="h-8 w-8 rounded-full bg-white/5 text-zinc-400 hover:bg-white/15 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                );
              })}
            </div>
          )
        ) : filteredWatchlist.length === 0 ? (
          <div className="rounded-3xl glass-surface p-12 text-center space-y-3">
            <Bookmark className="h-8 w-8 text-zinc-500 mx-auto" />
            <p className="text-sm text-zinc-300">No saved titles in this section yet.</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/anime" className="glass-btn px-5 py-2 text-xs">
                Browse Anime
              </Link>
              <Link to="/manga" className="glass-btn px-5 py-2 text-xs">
                Browse Manga &amp; Novels
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {filteredWatchlist.map((item) => {
              const slug = slugify(item.title);
              registerSlug(item.mediaType, slug, item.id);
              const href =
                item.mediaType === 'manga' ? `/manga/${slug}` : `/anime/${slug}`;
              return (
                <div key={`${item.mediaType}-${item.id}`} className="group relative">
                  <Link
                    to={href}
                    className="poster-card block aspect-[2/3] overflow-hidden rounded-2xl relative"
                  >
                    <img
                      src={item.poster}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-100">
                      {item.format || item.mediaType}
                    </span>
                    {item.favorite && (
                      <span className="absolute bottom-2 left-2 h-6 w-6 rounded-full bg-rose-500/85 text-white flex items-center justify-center">
                        <Heart className="h-3.5 w-3.5 fill-current" />
                      </span>
                    )}
                    {item.progress > 0 && (
                      <span className="absolute bottom-2 right-2 rounded-full bg-sky-500/85 px-2 py-0.5 text-[10px] font-bold text-white">
                        {item.mediaType === 'manga' ? 'Ch' : 'Ep'} {item.progress}
                      </span>
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      removeWatchlistItem(item.id, item.mediaType);
                      showToast(`Removed "${item.title}" from library.`);
                    }}
                    aria-label={`Remove ${item.title}`}
                    className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/75 text-zinc-300 hover:text-white border border-white/15 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-pointer"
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
