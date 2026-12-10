import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { Footer } from './components/Footer';
import { ToastHost } from './components/ToastHost';
import { AnimeHomePage } from './pages/AnimeHomePage';
import { MangaHomePage } from './pages/MangaHomePage';
import { AnimeDetailPage } from './pages/AnimeDetailPage';
import { MangaDetailPage } from './pages/MangaDetailPage';
import { WatchPage } from './pages/WatchPage';
import { CatalogPage } from './pages/CatalogPage';
import { SearchPage } from './pages/SearchPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { DataCreditsPage } from './pages/DataCreditsPage';

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#050507] text-white">
        <Navbar onOpenSearch={() => setSearchOpen(true)} />
        <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
        <ToastHost />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<AnimeHomePage />} />
            <Route path="/anime" element={<AnimeHomePage />} />
            <Route path="/anime/:slug" element={<AnimeDetailPage />} />
            <Route path="/manga" element={<MangaHomePage />} />
            <Route path="/manga/:slug" element={<MangaDetailPage />} />
            <Route path="/watch/:slug" element={<WatchPage />} />
            <Route path="/catalog/:type" element={<CatalogPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/data" element={<DataCreditsPage />} />
            <Route path="*" element={<Navigate to="/anime" replace />} />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
