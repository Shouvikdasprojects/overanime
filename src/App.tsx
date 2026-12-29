import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';
import { ToastHost } from './components/ToastHost';
import { usePrefs } from './lib/prefs';
import { ArrowUp } from 'lucide-react';

// Lazy-loaded route chunks for ultra-fast initial load & high concurrency
const AnimeHomePage = lazy(() =>
  import('./pages/AnimeHomePage').then((m) => ({ default: m.AnimeHomePage }))
);
const MangaHomePage = lazy(() =>
  import('./pages/MangaHomePage').then((m) => ({ default: m.MangaHomePage }))
);
const AnimeDetailPage = lazy(() =>
  import('./pages/AnimeDetailPage').then((m) => ({ default: m.AnimeDetailPage }))
);
const MangaDetailPage = lazy(() =>
  import('./pages/MangaDetailPage').then((m) => ({ default: m.MangaDetailPage }))
);
const WatchPage = lazy(() =>
  import('./pages/WatchPage').then((m) => ({ default: m.WatchPage }))
);
const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const SchedulePage = lazy(() =>
  import('./pages/SchedulePage').then((m) => ({ default: m.SchedulePage }))
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage').then((m) => ({ default: m.NewsPage }))
);
const CharacterDetailPage = lazy(() =>
  import('./pages/CharacterDetailPage').then((m) => ({ default: m.CharacterDetailPage }))
);
const StaffDetailPage = lazy(() =>
  import('./pages/StaffDetailPage').then((m) => ({ default: m.StaffDetailPage }))
);
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const WatchlistPage = lazy(() =>
  import('./pages/WatchlistPage').then((m) => ({ default: m.WatchlistPage }))
);
const DataCreditsPage = lazy(() =>
  import('./pages/DataCreditsPage').then((m) => ({ default: m.DataCreditsPage }))
);
const DisplayPrefsPage = lazy(() =>
  import('./pages/DisplayPrefsPage').then((m) => ({ default: m.DisplayPrefsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteSkeleton() {
  return (
    <div className="min-h-screen bg-[#050507] pt-28 px-4 sm:px-8 max-w-[1440px] mx-auto space-y-6">
      <div className="h-[46vh] rounded-3xl liquid-skeleton" />
      <div className="h-9 w-64 rounded-xl liquid-skeleton" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] rounded-2xl liquid-skeleton" />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  usePrefs(); // re-render site titles instantly on EN/JP toggle

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <div className="flex min-h-screen flex-col bg-[#050507] text-white">
          <Navbar
            onOpenSearch={() => setSearchOpen(true)}
            onOpenAuth={() => setAuthOpen(true)}
          />
          <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
          <ToastHost />

          <main className="flex-1">
            <Suspense fallback={<RouteSkeleton />}>
              <Routes>
                <Route path="/" element={<AnimeHomePage />} />
                <Route path="/anime" element={<AnimeHomePage />} />
                <Route path="/anime/:slug" element={<AnimeDetailPage />} />
                <Route path="/manga" element={<MangaHomePage />} />
                <Route path="/manga/:slug" element={<MangaDetailPage />} />
                <Route path="/watch/:slug" element={<WatchPage />} />
                <Route path="/character/:slug" element={<CharacterDetailPage />} />
                <Route path="/staff/:slug" element={<StaffDetailPage />} />
                <Route path="/catalog/:type" element={<CatalogPage />} />
                <Route path="/schedule" element={<SchedulePage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/news/:slug" element={<NewsPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route
                  path="/watchlist"
                  element={<WatchlistPage onOpenAuth={() => setAuthOpen(true)} />}
                />
                <Route path="/data" element={<DataCreditsPage />} />
                <Route path="/master" element={<DisplayPrefsPage />} />
                <Route path="*" element={<NotFoundPage onOpenSearch={() => setSearchOpen(true)} />} />
              </Routes>
            </Suspense>
          </main>

          <Footer />

          {showTop && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll to top"
              className="fixed right-4 bottom-20 lg:bottom-6 z-40 glass-btn h-11 w-11 p-0 shadow-2xl cursor-pointer"
            >
              <ArrowUp className="h-4 w-4 text-sky-300" />
            </button>
          )}
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
