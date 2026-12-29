import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Flame,
  Newspaper,
  Share2,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  fetchAiringSchedule,
  fetchAnimeHomeBundle,
  formatCountdown,
  getBackdropImage,
  getDisplayTitle,
  getMediaHref,
  getPosterImage,
  getScoreText,
  slugify,
  stripHtml,
} from '../lib/anilistClient';
import { SITE_URL, useSeo } from '../lib/seo';
import { showToast } from '../lib/toast';
import type { AniListMedia } from '../types/anilist';

type NewsCategory = 'ALL' | 'RELEASE' | 'TRENDING' | 'UPCOMING' | 'SPOTLIGHT';

interface NewsPost {
  slug: string;
  category: Exclude<NewsCategory, 'ALL'>;
  headline: string;
  summary: string;
  body: string[];
  image: string;
  poster: string;
  publishedAt: string;
  media: AniListMedia;
  score: string | null;
  badgeText: string;
}

export const NewsPage: React.FC = () => {
  const { slug } = useParams();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<NewsCategory>('ALL');

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [bundle, sched] = await Promise.all([
          fetchAnimeHomeBundle(),
          fetchAiringSchedule(3, 12).catch(() => []),
        ]);
        if (cancelled) return;

        const out: NewsPost[] = [];
        const seen = new Set<string>();

        const pushPost = (p: NewsPost) => {
          if (seen.has(p.slug)) return;
          seen.add(p.slug);
          out.push(p);
        };

        // 1. Live Release Alerts from Airing Schedule
        sched.slice(0, 6).forEach((entry) => {
          const t = getDisplayTitle(entry.media.title);
          const desc = stripHtml(entry.media.description);
          const studio = entry.media.studios?.nodes?.[0]?.name || 'Studio TBA';
          pushPost({
            slug: `${slugify(t)}-episode-${entry.episode}-release`,
            category: 'RELEASE',
            headline: `${t} Episode ${entry.episode} Airs in ${formatCountdown(entry.timeUntilAiring)}`,
            summary: `New episode alert for ${t} (${studio}). Check exact local broadcast time, trailers, and official streaming links on OverAnime.`,
            body: [
              `${t} continues its broadcast run with Episode ${entry.episode}, scheduled to air in ${formatCountdown(entry.timeUntilAiring)}.`,
              desc || `${t} is one of the most talked-about titles currently airing on AniList.`,
              `Produced by ${studio}. Visit the official anime guide to track your progress, inspect characters & voice actors, or jump straight to licensed streaming platforms.`,
            ],
            image: getBackdropImage(entry.media),
            poster: getPosterImage(entry.media),
            publishedAt: new Date(entry.airingAt * 1000).toISOString(),
            media: entry.media,
            score: getScoreText(entry.media),
            badgeText: `EP ${entry.episode} ALERT`,
          });
        });

        // 2. Trending Spotlights
        bundle.trending.slice(0, 6).forEach((m) => {
          const t = getDisplayTitle(m.title);
          const desc = stripHtml(m.description);
          const score = getScoreText(m);
          pushPost({
            slug: `${slugify(t)}-trending-spotlight`,
            category: 'TRENDING',
            headline: `${t} Dominates Trending Charts${score ? ` with ${score}/10 Score` : ''}`,
            summary: `${t} is surging in popularity on AniList right now. Explore full synopsis, characters, cast, and trailers.`,
            body: [
              `${t} is currently trending worldwide among anime fans, fueled by strong community buzz and ${m.popularity?.toLocaleString() || 'growing'} list entries on AniList.`,
              desc || `Discover why viewers are adding ${t} to their seasonal watchlist.`,
              `Genres: ${(m.genres || []).join(', ') || 'Anime'}. Check out related seasons, manga sources, and voice actor profiles right from the detail page.`,
            ],
            image: getBackdropImage(m),
            poster: getPosterImage(m),
            publishedAt: new Date().toISOString(),
            media: m,
            score,
            badgeText: 'TRENDING',
          });
        });

        // 3. Upcoming Season Previews
        bundle.upcoming.slice(0, 6).forEach((m) => {
          const t = getDisplayTitle(m.title);
          const desc = stripHtml(m.description);
          pushPost({
            slug: `${slugify(t)}-upcoming-preview`,
            category: 'UPCOMING',
            headline: `First Look: ${t} Coming in ${bundle.nextSeason} ${bundle.nextYear}`,
            summary: `Preview ${t}, one of the most anticipated releases arriving next season. Save it to your Plan to Watch list locally.`,
            body: [
              `Anticipation is building for ${t}, slated for the ${bundle.nextSeason} ${bundle.nextYear} anime season.`,
              desc || `Add ${t} to your browser watchlist to keep track of its premiere date and official trailer.`,
              `With ${(m.genres || []).join(', ') || 'exciting themes'}, ${t} is shaping up to be a standout debut of the upcoming lineup.`,
            ],
            image: getBackdropImage(m),
            poster: getPosterImage(m),
            publishedAt: new Date().toISOString(),
            media: m,
            score: getScoreText(m),
            badgeText: 'UPCOMING',
          });
        });

        // 4. Top Rated / Movie Spotlights
        bundle.movies.slice(0, 4).forEach((m) => {
          const t = getDisplayTitle(m.title);
          const desc = stripHtml(m.description);
          const score = getScoreText(m);
          pushPost({
            slug: `${slugify(t)}-movie-spotlight`,
            category: 'SPOTLIGHT',
            headline: `Feature Film Spotlight: ${t}`,
            summary: `Why ${t} remains a must-watch theatrical anime masterpiece${score ? ` rated ${score}/10` : ''}.`,
            body: [
              `Looking for an unforgettable anime movie? ${t} stands tall among the most celebrated feature films on AniList.`,
              desc || `Experience its story, animation studio highlights, characters, and official trailer on OverAnime.`,
            ],
            image: getBackdropImage(m),
            poster: getPosterImage(m),
            publishedAt: new Date().toISOString(),
            media: m,
            score,
            badgeText: 'SPOTLIGHT',
          });
        });

        setPosts(out);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activePost = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug) : undefined),
    [posts, slug]
  );

  // Dynamic SEO + NewsArticle JSON-LD
  useSeo(
    activePost
      ? {
          title: activePost.headline,
          description: activePost.summary,
          image: activePost.image,
          path: `/news/${activePost.slug}`,
          type: 'article',
          keywords: [
            getDisplayTitle(activePost.media.title),
            'anime news',
            'anilist',
            ...(activePost.media.genres || []),
          ],
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: activePost.headline,
            description: activePost.summary,
            image: [activePost.image, activePost.poster],
            datePublished: activePost.publishedAt,
            dateModified: activePost.publishedAt,
            author: { '@type': 'Organization', name: 'OverAnime' },
            publisher: {
              '@type': 'Organization',
              name: 'OverAnime',
              logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.svg` },
            },
            mainEntityOfPage: `${SITE_URL}/news/${activePost.slug}`,
          },
        }
      : {
          title: 'Anime & Manga News, Release Alerts & Spotlights',
          description:
            'Latest anime episode release alerts, trending spotlights, upcoming season previews, and feature film highlights powered by AniList.',
          path: '/news',
          type: 'website',
          keywords: ['anime news', 'upcoming anime', 'anime release alerts', 'manga news'],
        }
  );

  const handleShare = async (title: string, url: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Article link copied!', 'success');
      }
    } catch {
      // user cancelled share
    }
  };

  // Single Article View (/news/:slug)
  if (slug) {
    if (loading) {
      return (
        <div className="min-h-screen bg-[#050507] pt-28 pb-16 px-4 sm:px-8 max-w-4xl mx-auto space-y-6">
          <div className="h-8 w-32 liquid-skeleton liquid-skeleton--pill" />
          <div className="h-[380px] rounded-3xl liquid-skeleton" />
          <div className="h-12 w-3/4 rounded-xl liquid-skeleton" />
          <div className="h-32 rounded-2xl liquid-skeleton" />
        </div>
      );
    }

    if (!activePost) {
      return (
        <div className="min-h-screen bg-[#050507] pt-32 px-4 text-center space-y-4">
          <h1 className="font-heading text-3xl text-white">Article Not Found</h1>
          <Link to="/news" className="glass-btn px-5 py-2.5 text-sm">
            Back to News Feed
          </Link>
        </div>
      );
    }

    const articleUrl = `${window.location.origin}${import.meta.env.BASE_URL}news/${activePost.slug}`;

    return (
      <article className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-20 px-4 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link to="/news" className="glass-btn px-4 py-2 text-xs font-medium w-fit">
            <ArrowLeft className="h-4 w-4" />
            All News Posts
          </Link>

          <div className="relative overflow-hidden rounded-3xl border border-white/15 aspect-[16/9]">
            <img
              src={activePost.image}
              alt={activePost.headline}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/30 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-sky-400 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-950">
                {activePost.badgeText}
              </span>
              {activePost.score && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-xs text-amber-300 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-300" />
                  {activePost.score}
                </span>
              )}
            </div>
          </div>

          <header className="space-y-3">
            <h1 className="font-heading text-3xl sm:text-5xl text-white leading-tight">
              {activePost.headline}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400 border-b border-white/10 pb-4">
              <span>
                OverAnime Editorial • {new Date(activePost.publishedAt).toLocaleDateString()} • Powered by AniList
              </span>
              <button
                type="button"
                onClick={() => handleShare(activePost.headline, articleUrl)}
                className="glass-btn px-3.5 py-1.5 text-xs cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </div>
          </header>

          <div className="space-y-4 text-sm sm:text-base text-zinc-200 leading-relaxed">
            {activePost.body.map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          {/* Linked Media Card */}
          <div className="rounded-3xl glass-surface p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <img
              src={activePost.poster}
              alt={getDisplayTitle(activePost.media.title)}
              className="h-28 w-20 rounded-2xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
                Featured Title
              </p>
              <h2 className="font-heading text-2xl text-white truncate">
                {getDisplayTitle(activePost.media.title)}
              </h2>
              <p className="text-xs text-zinc-400">
                {(activePost.media.genres || []).slice(0, 4).join(' • ')}
              </p>
            </div>
            <Link
              to={getMediaHref(activePost.media)}
              className="glass-btn glass-btn--bright px-5 py-2.5 text-xs font-semibold shrink-0"
            >
              Open Full Guide
            </Link>
          </div>
        </div>
      </article>
    );
  }

  // News Feed Grid (/news)
  const filtered = category === 'ALL' ? posts : posts.filter((p) => p.category === category);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-7">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-semibold text-sky-200">
            <Newspaper className="h-3.5 w-3.5" />
            Discovery &amp; News Posts
          </div>
          <h1 className="font-heading text-3xl sm:text-5xl text-white">
            Anime News, Releases &amp; Spotlights
          </h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            SEO-ready editorial posts generated live from AniList airing schedules, trending charts,
            upcoming season announcements, and top-rated spotlights.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'ALL', label: 'All Posts', icon: Newspaper },
            { id: 'RELEASE', label: 'Release Alerts', icon: CalendarClock },
            { id: 'TRENDING', label: 'Trending', icon: TrendingUp },
            { id: 'UPCOMING', label: 'Upcoming', icon: Sparkles },
            { id: 'SPOTLIGHT', label: 'Spotlights', icon: Flame },
          ].map((c) => {
            const Icon = c.icon;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id as NewsCategory)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                  active
                    ? 'bg-white text-zinc-950'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {c.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[16/9] rounded-3xl liquid-skeleton" />
                <div className="h-5 w-5/6 rounded-full liquid-skeleton liquid-skeleton--pill" />
                <div className="h-3.5 w-2/3 rounded-full liquid-skeleton liquid-skeleton--pill" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((post) => (
              <Link
                key={post.slug}
                to={`/news/${post.slug}`}
                className="group rounded-3xl border border-white/10 bg-[#0b0b12] overflow-hidden hover:border-sky-400/40 active:scale-[0.985] transition flex flex-col"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-zinc-900">
                  <img
                    src={post.image}
                    alt={post.headline}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b12] via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-full bg-sky-400/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-950">
                    {post.badgeText}
                  </span>
                  {post.score && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-0.5 rounded-full bg-black/75 border border-white/15 px-2 py-0.5 text-[10px] text-amber-300 font-semibold">
                      <Star className="h-2.5 w-2.5 fill-amber-300" />
                      {post.score}
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <h2 className="font-heading text-xl text-white line-clamp-2 group-hover:text-sky-200 transition-colors">
                      {post.headline}
                    </h2>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-2 border-t border-white/5">
                    <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                    <span className="text-sky-300 font-medium">Read Post →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
