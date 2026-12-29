import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CalendarClock,
  Compass,
  Database,
  Dices,
  Film,
  LogIn,
  Newspaper,
  Search,
} from 'lucide-react';
import { OverAnimeLogo } from './OverAnimeLogo';
import { useBrowserLibrary } from '../lib/storage';
import { useAuth } from '../lib/auth';
import { usePrefs } from '../lib/prefs';
import { fetchRandomAnime, getMediaHref } from '../lib/anilistClient';
import { showToast } from '../lib/toast';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch, onOpenAuth }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [compact, setCompact] = useState(false);
  const [rolling, setRolling] = useState(false);
  const { watchlist } = useBrowserLibrary();
  const { user } = useAuth();
  const { titleLang, toggleTitleLang } = usePrefs();

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setCompact(window.scrollY > 36);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isAnimeActive =
    location.pathname === '/' ||
    location.pathname === '/anime' ||
    location.pathname.startsWith('/anime/') ||
    location.pathname.startsWith('/watch/');
  const isDiscoverActive = location.pathname.startsWith('/catalog');
  const isScheduleActive = location.pathname.startsWith('/schedule');
  const isNewsActive = location.pathname.startsWith('/news');
  const isMangaActive = location.pathname.startsWith('/manga');
  const isWatchlistActive = location.pathname.startsWith('/watchlist');
  const isDataActive = location.pathname.startsWith('/data');

  const handleRandom = async () => {
    if (rolling) return;
    setRolling(true);
    try {
      const pick = await fetchRandomAnime();
      if (pick) navigate(getMediaHref(pick));
    } catch {
      showToast('Could not fetch random title right now.');
    } finally {
      setRolling(false);
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-[max(0.85rem,env(safe-area-inset-top))] pointer-events-none">
        <div className="mx-auto max-w-7xl flex flex-col items-center">
          <nav
            aria-label="Primary navigation"
            className={`nav-pill pointer-events-auto flex items-center justify-between w-full gap-3 px-4 sm:px-6 ${
              compact ? 'nav-pill--compact h-[54px]' : 'h-[58px] sm:h-[64px]'
            }`}
          >
            {/* Left: Brand */}
            <Link
              to="/anime"
              className="flex items-center shrink-0 rounded-full py-1.5 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              aria-label="OverAnime Home"
            >
              <OverAnimeLogo size="md" />
            </Link>

            {/* Center: Desktop Nav */}
            <div className="hidden lg:flex items-center gap-1 rounded-full bg-white/[0.05] p-1.5 border border-white/[0.08]">
              <Link
                to="/anime"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isAnimeActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Film className="h-4 w-4" />
                Anime
              </Link>

              <Link
                to="/catalog/discover"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isDiscoverActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Compass className="h-4 w-4" />
                Discover
              </Link>

              <Link
                to="/schedule"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isScheduleActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <CalendarClock className="h-4 w-4" />
                Schedule
              </Link>

              <Link
                to="/news"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isNewsActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Newspaper className="h-4 w-4" />
                News
              </Link>

              <Link
                to="/manga"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isMangaActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Manga
              </Link>

              <Link
                to="/watchlist"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isWatchlistActive
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                Saved
                {watchlist.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-semibold ${
                      isWatchlistActive ? 'bg-zinc-900 text-white' : 'bg-sky-400/20 text-sky-300'
                    }`}
                  >
                    {watchlist.length}
                  </span>
                )}
              </Link>

              <Link
                to="/data"
                className={`nav-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ${
                  isDataActive
                    ? 'bg-sky-400 text-zinc-950 shadow-sm font-semibold'
                    : 'text-sky-300 hover:text-white hover:bg-sky-400/15'
                }`}
              >
                <Database className="h-4 w-4" />
                API
              </Link>
            </div>

            {/* Right: Search, Random, Profile/Login */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search anime and manga (shortcut /)"
                className="nav-chip inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[13px] text-zinc-100 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden xl:inline-block rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  /
                </kbd>
              </button>

              <button
                type="button"
                onClick={toggleTitleLang}
                title={titleLang === 'english' ? 'Switch to Romaji (JP) titles' : 'Switch to English titles'}
                aria-label="Toggle title language"
                className="nav-chip hidden sm:inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] px-3 text-xs font-bold tracking-wide text-sky-200 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                {titleLang === 'english' ? 'EN' : 'JP'}
              </button>

              <button
                type="button"
                onClick={handleRandom}
                disabled={rolling}
                title="Random Anime"
                aria-label="Open a random popular anime"
                className="nav-chip inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-100 hover:bg-white/15 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <Dices className={`h-4 w-4 ${rolling ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onOpenAuth}
                aria-label={user ? `Profile: ${user.name}` : 'Sign in locally'}
                className="nav-chip inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] pl-1.5 pr-3 py-1.5 text-[13px] font-medium text-white hover:bg-white/15 cursor-pointer"
              >
                {user ? (
                  <>
                    <span
                      className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-[88px] truncate">{user.name}</span>
                  </>
                ) : (
                  <>
                    <span className="h-7 w-7 rounded-full bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                      <LogIn className="h-4 w-4" />
                    </span>
                    <span className="hidden sm:inline">Sign In</span>
                  </>
                )}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile & Tablet Thumb-Friendly Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/12 bg-[#07070c]/95 backdrop-blur-md mobile-bottom-pad"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5 pb-1">
          {[
            { to: '/anime', label: 'Anime', icon: Film, active: isAnimeActive },
            { to: '/catalog/discover', label: 'Discover', icon: Compass, active: isDiscoverActive },
            { to: '/schedule', label: 'Schedule', icon: CalendarClock, active: isScheduleActive },
            { to: '/manga', label: 'Manga', icon: BookOpen, active: isMangaActive },
            {
              to: '/watchlist',
              label: 'Saved',
              icon: Bookmark,
              active: isWatchlistActive,
              badge: watchlist.length,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition active:scale-90 ${
                  item.active ? 'text-sky-300' : 'text-zinc-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-0.5 right-3 rounded-full bg-sky-400 px-1 text-[9px] font-bold text-zinc-950 leading-tight">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};
