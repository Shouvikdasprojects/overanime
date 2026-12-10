import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Database,
  Dices,
  Film,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { OverAnimeLogo } from './OverAnimeLogo';
import { useBrowserLibrary } from '../lib/storage';
import { fetchTopAnime } from '../lib/aniNexusClient';
import { showToast } from '../lib/toast';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [compact, setCompact] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const { watchlist } = useBrowserLibrary();

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpenSearch]);

  const isAnimeActive =
    location.pathname === '/' ||
    location.pathname.startsWith('/anime') ||
    location.pathname.startsWith('/watch/') ||
    location.pathname.startsWith('/catalog');
  const isMangaActive = location.pathname.startsWith('/manga');
  const isWatchlistActive = location.pathname.startsWith('/watchlist');
  const isDataActive = location.pathname.startsWith('/data');

  const handleRandom = async () => {
    if (rolling) return;
    setRolling(true);
    try {
      const res = await fetchTopAnime('popular', 30, 1);
      const list = res.franchises || [];
      if (list.length > 0) {
        const pick = list[Math.floor(Math.random() * list.length)];
        navigate(`/anime/${pick.slug}`);
      }
    } catch {
      showToast('Could not fetch random title right now.');
    } finally {
      setRolling(false);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none">
      <div className="mx-auto max-w-6xl flex flex-col items-center">
        <nav
          aria-label="Primary navigation"
          className={`nav-enter nav-pill pointer-events-auto flex items-center justify-between w-full gap-2 px-3 sm:px-4 ${
            compact ? 'nav-pill--compact h-[44px]' : 'h-[48px] sm:h-[52px]'
          }`}
        >
          {/* Left: Brand */}
          <Link
            to="/anime"
            className="flex items-center shrink-0 rounded-full py-1 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label="OverAnime Home"
          >
            <OverAnimeLogo size="sm" />
          </Link>

          {/* Center: Navigation Links (Desktop & Tablet) */}
          <div className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.04] p-1 border border-white/[0.06]">
            <Link
              to="/anime"
              className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                isAnimeActive
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Anime
            </Link>

            <Link
              to="/manga"
              className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                isMangaActive
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Manga &amp; Novels
            </Link>

            <Link
              to="/watchlist"
              className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                isWatchlistActive
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved
              {watchlist.length > 0 && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                    isWatchlistActive ? 'bg-zinc-900 text-white' : 'bg-sky-400/20 text-sky-300'
                  }`}
                >
                  {watchlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/data"
              className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                isDataActive
                  ? 'bg-sky-400 text-zinc-950 shadow-sm font-semibold'
                  : 'text-sky-300 hover:text-white hover:bg-sky-400/15'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              Data
            </Link>
          </div>

          {/* Right: Search, Random & Mobile Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search anime and manga (shortcut /)"
              className="nav-chip inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden lg:inline-block rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400">
                /
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleRandom}
              disabled={rolling}
              title="Random Anime"
              aria-label="Open a random popular anime"
              className="nav-chip inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 hover:text-white cursor-pointer disabled:opacity-50"
            >
              <Dices className={`h-4 w-4 ${rolling ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden nav-chip inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        {/* Mobile / Tablet Dropdown Menu */}
        {mobileOpen && (
          <div className="md:hidden pointer-events-auto mt-2 w-full rounded-3xl border border-white/15 bg-[#0a0a10]/95 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-3 flex flex-col gap-1.5 search-panel-in">
            <Link
              to="/anime"
              className={`flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium ${
                isAnimeActive ? 'bg-white text-zinc-950' : 'text-zinc-200 hover:bg-white/10'
              }`}
            >
              <Film className="h-4 w-4" />
              Anime Library
            </Link>
            <Link
              to="/manga"
              className={`flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium ${
                isMangaActive ? 'bg-white text-zinc-950' : 'text-zinc-200 hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Manga, Manhwa &amp; Novels
            </Link>
            <Link
              to="/watchlist"
              className={`flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium ${
                isWatchlistActive ? 'bg-white text-zinc-950' : 'text-zinc-200 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Bookmark className="h-4 w-4" />
                Saved in Browser
              </span>
              {watchlist.length > 0 && (
                <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-xs text-sky-300">
                  {watchlist.length}
                </span>
              )}
            </Link>
            <Link
              to="/data"
              className={`flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium ${
                isDataActive
                  ? 'bg-sky-400 text-zinc-950'
                  : 'text-sky-300 hover:bg-sky-400/15'
              }`}
            >
              <Database className="h-4 w-4" />
              Data Credits (AniNexus)
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
