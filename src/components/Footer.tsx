import React from 'react';
import { Link } from 'react-router-dom';
import { Database, ExternalLink, Globe, Mail } from 'lucide-react';
import { OverAnimeLogo } from './OverAnimeLogo';
import { ANILIST_DOCS_URL, ANILIST_SITE_URL } from '../lib/anilistClient';

export const Footer: React.FC = () => {
  return (
    <footer className="relative mt-16 border-t border-white/10 bg-[#050507] pb-24 lg:pb-0 overflow-hidden">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-12 sm:py-16">
        {/* AniList Attribution Banner */}
        <div className="mb-12 rounded-3xl border border-sky-400/25 bg-gradient-to-br from-sky-500/10 via-white/[0.03] to-indigo-500/10 p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Database className="h-3.5 w-3.5" />
                Powered 100% by AniList GraphQL API
              </div>
              <h3 className="font-heading text-2xl sm:text-3xl text-white">
                All Anime, Manga, Manhwa, Light Novel &amp; Schedule Data Comes Directly from AniList
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                OverAnime is a fast, zero-backend static web app deployed on GitHub Pages. Every
                title, airing schedule, character, voice actor, trailer, and recommendation is
                fetched directly from the official{' '}
                <a
                  href={ANILIST_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 underline underline-offset-4 hover:text-sky-200"
                >
                  AniList API
                </a>{' '}
                with smart client-side batching and browser caching.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/data" className="glass-btn glass-btn--bright px-5 py-2.5 text-sm font-semibold">
                API Status &amp; Credits
              </Link>
              <a
                href={ANILIST_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn px-4 py-2.5 text-sm font-medium"
              >
                AniList Docs
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-4">
            <OverAnimeLogo size="md" />
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              A cinematic discovery hub for Anime, Manga, Manhwa, Manhua, and Light Novels. Your
              account, watchlist, favorites, and viewing history stay 100% private in your own
              browser storage.
            </p>
            <div className="space-y-2 text-sm text-zinc-300">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-400 shrink-0" />
                <a
                  href="mailto:shouvikdaswork@gmail.com"
                  className="text-sky-300 hover:text-sky-200 underline underline-offset-4"
                >
                  shouvikdaswork@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-400 shrink-0" />
                <a
                  href="https://shouvikdasportfolio.qzz.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 hover:text-sky-200 underline underline-offset-4"
                >
                  shouvikdasportfolio.qzz.io
                </a>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Explore
            </h4>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>
                <Link to="/anime" className="hover:text-white transition-colors">
                  Anime Home
                </Link>
              </li>
              <li>
                <Link to="/catalog/discover" className="hover:text-white transition-colors">
                  Discover &amp; Filters
                </Link>
              </li>
              <li>
                <Link to="/schedule" className="hover:text-white transition-colors">
                  Airing Schedule
                </Link>
              </li>
              <li>
                <Link to="/news" className="hover:text-white transition-colors">
                  News &amp; Spotlights
                </Link>
              </li>
              <li>
                <Link to="/manga" className="hover:text-white transition-colors">
                  Manga, Manhwa &amp; Novels
                </Link>
              </li>
              <li>
                <Link to="/watchlist" className="hover:text-white transition-colors">
                  Saved Library (Browser)
                </Link>
              </li>
              <li>
                <Link to="/genres" className="hover:text-white transition-colors">
                  Browse Genres
                </Link>
              </li>
              <li>
                <Link to="/data" className="hover:text-sky-300 transition-colors">
                  API Status &amp; Credits
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 flex flex-col items-start md:items-end justify-between gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-zinc-400 leading-relaxed max-w-sm">
              <strong className="text-zinc-200">Licensing Notice:</strong> OverAnime does not host
              or stream copyrighted video files. Official trailers and licensed streaming platform
              links are provided directly from AniList metadata.
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              GitHub Pages Edition • MIT License
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} OverAnime. Built with ❤️ by{' '}
            <a
              href="https://shouvikdasportfolio.qzz.io"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-white underline underline-offset-2"
            >
              Shouvik Das
            </a>
            . Licensed under MIT.
          </span>
          <span>Data: AniList GraphQL API • Local Browser Storage</span>
        </div>
      </div>
    </footer>
  );
};
