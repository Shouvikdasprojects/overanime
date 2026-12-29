import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Drama,
  Flame,
  Ghost,
  Heart,
  Laugh,
  Music,
  Orbit,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
  Zap,
  Brain,
  Coffee,
} from 'lucide-react';
import { ANILIST_GENRES } from '../lib/anilistClient';
import { useSeo } from '../lib/seo';

const GENRE_META: Record<
  string,
  { icon: React.ElementType; gradient: string; desc: string }
> = {
  Action: {
    icon: Swords,
    gradient: 'from-rose-500/25 via-orange-500/10 to-transparent',
    desc: 'High-stakes battles, martial arts & adrenaline',
  },
  Adventure: {
    icon: Compass,
    gradient: 'from-amber-500/25 via-yellow-500/10 to-transparent',
    desc: 'Epic journeys, uncharted worlds & quests',
  },
  Comedy: {
    icon: Laugh,
    gradient: 'from-lime-500/25 via-emerald-500/10 to-transparent',
    desc: 'Parody, slapstick & feel-good laughs',
  },
  Drama: {
    icon: Drama,
    gradient: 'from-indigo-500/25 via-blue-500/10 to-transparent',
    desc: 'Deep emotions, character arcs & life stories',
  },
  Fantasy: {
    icon: Wand2,
    gradient: 'from-violet-500/25 via-purple-500/10 to-transparent',
    desc: 'Magic systems, kingdoms & mythical realms',
  },
  Horror: {
    icon: Ghost,
    gradient: 'from-red-600/25 via-zinc-700/15 to-transparent',
    desc: 'Chilling mysteries, dark curses & survival',
  },
  Mecha: {
    icon: Shield,
    gradient: 'from-slate-400/25 via-sky-500/10 to-transparent',
    desc: 'Giant robots, pilots & futuristic warfare',
  },
  Music: {
    icon: Music,
    gradient: 'from-pink-500/25 via-fuchsia-500/10 to-transparent',
    desc: 'Bands, idols, concerts & rhythmic stories',
  },
  Mystery: {
    icon: Search,
    gradient: 'from-teal-500/25 via-cyan-500/10 to-transparent',
    desc: 'Whodunits, clues, secrets & detective work',
  },
  Psychological: {
    icon: Brain,
    gradient: 'from-purple-600/25 via-rose-500/10 to-transparent',
    desc: 'Mind games, tension & philosophical twists',
  },
  Romance: {
    icon: Heart,
    gradient: 'from-pink-500/25 via-rose-500/10 to-transparent',
    desc: 'First love, heartfelt bonds & slow burns',
  },
  'Sci-Fi': {
    icon: Orbit,
    gradient: 'from-cyan-500/25 via-sky-500/10 to-transparent',
    desc: 'Space operas, cyberpunk & future tech',
  },
  'Slice of Life': {
    icon: Coffee,
    gradient: 'from-emerald-500/25 via-teal-500/10 to-transparent',
    desc: 'Cozy everyday moments, healing & calm vibes',
  },
  Sports: {
    icon: Trophy,
    gradient: 'from-orange-500/25 via-amber-500/10 to-transparent',
    desc: 'Team spirit, rivalries & tournament glory',
  },
  Supernatural: {
    icon: Sparkles,
    gradient: 'from-sky-500/25 via-indigo-500/10 to-transparent',
    desc: 'Spirits, yokai, curses & hidden powers',
  },
  Thriller: {
    icon: Zap,
    gradient: 'from-yellow-500/25 via-red-500/10 to-transparent',
    desc: 'Edge-of-your-seat suspense & high tension',
  },
};

export const GenresPage: React.FC = () => {
  const [mediaType, setMediaType] = useState<'anime' | 'manga'>('anime');

  useSeo({
    title: 'Browse Anime & Manga Genres',
    description:
      'Explore every anime, manga, manhwa and light novel genre on OverAnime — Action, Fantasy, Romance, Sci-Fi, Mystery, Thriller and more.',
    path: '/genres',
    keywords: ['anime genres', 'manga genres', 'action anime', 'fantasy anime', 'romance anime'],
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-30 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-semibold text-sky-200">
              <Flame className="h-3.5 w-3.5" />
              Browse by Genre
            </div>
            <h1 className="font-heading text-4xl sm:text-5xl text-white">
              Explore {mediaType === 'anime' ? 'Anime' : 'Manga & Novel'} Genres
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl">
              Jump directly into curated AniList catalogs tailored to your favorite mood and story
              style.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] p-1 w-fit">
            <button
              type="button"
              onClick={() => setMediaType('anime')}
              className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                mediaType === 'anime'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Anime
            </button>
            <button
              type="button"
              onClick={() => setMediaType('manga')}
              className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                mediaType === 'manga'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Manga &amp; Novels
            </button>
          </div>
        </div>

        {/* Genre Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ANILIST_GENRES.map((genre) => {
            const meta = GENRE_META[genre] || {
              icon: Sparkles,
              gradient: 'from-sky-500/20 via-indigo-500/10 to-transparent',
              desc: 'Explore top titles in this genre',
            };
            const Icon = meta.icon;

            return (
              <Link
                key={genre}
                to={`/catalog/discover?genre=${encodeURIComponent(genre)}&type=${mediaType}`}
                className={`group relative overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br ${meta.gradient} bg-[#0b0b12] p-5 sm:p-6 transition hover:-translate-y-1 hover:border-white/28 active:scale-[0.98]`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="h-11 w-11 rounded-2xl border border-white/15 bg-black/40 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-white/12 bg-black/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                    {mediaType}
                  </span>
                </div>

                <h2 className="font-heading text-2xl sm:text-3xl text-white mb-1">{genre}</h2>
                <p className="text-xs text-zinc-300/85 leading-relaxed">{meta.desc}</p>

                <span className="mt-4 inline-block text-xs font-semibold text-sky-300 group-hover:translate-x-1 transition-transform">
                  Explore {genre} →
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};
