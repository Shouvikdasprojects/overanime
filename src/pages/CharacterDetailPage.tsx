import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ExternalLink, Eye, EyeOff, Heart, Mic2, Sparkles } from 'lucide-react';
import {
  fetchCharacterBySlugOrId,
  formatBirthDate,
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  getStaffHref,
  stripHtml,
} from '../lib/anilistClient';
import { SITE_URL, useSeo } from '../lib/seo';
import type { AniListCharacterDetail } from '../types/anilist';

function cleanAniListBio(text?: string | null, showSpoilers = false): string {
  if (!text) return '';
  let out = stripHtml(text);
  if (showSpoilers) {
    out = out.replace(/~!([\s\S]*?)!~/g, '$1');
  } else {
    out = out.replace(/~![\s\S]*?!~/g, '[spoiler hidden — click Show Spoilers]');
  }
  return out.replace(/__(.*?)__/g, '$1').replace(/\*\*(.*?)\*\*/g, '$1');
}

export const CharacterDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();

  const [char, setChar] = useState<AniListCharacterDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSpoilers, setShowSpoilers] = useState(false);

  useSeo(
    char
      ? {
          title: `${char.name.full || 'Character'} — Anime Character Profile, Bio & Voice Actors`,
          description: cleanAniListBio(char.description) || `Explore ${char.name.full}'s biography, voice actors, and anime/manga appearances on OverAnime.`,
          image: char.image?.large || undefined,
          path: `/character/${slug}`,
          type: 'profile',
          keywords: [char.name.full || '', char.name.native || '', 'anime character', 'voice actor', 'overanime'].filter(Boolean),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: char.name.full || 'Character',
            alternateName: char.name.native || undefined,
            description: cleanAniListBio(char.description).slice(0, 300),
            image: char.image?.large || undefined,
            url: `${SITE_URL}/character/${slug}`,
          },
        }
      : {
          title: 'Character Profile',
          description: 'Explore anime & manga character profiles on OverAnime.',
          path: `/character/${slug}`,
        }
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!slug) {
      setError('Invalid character.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCharacterBySlugOrId(slug);
        if (!cancelled) setChar(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Character not found.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050507] pt-28 px-4 sm:px-8 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-[240px] aspect-[2/3] rounded-3xl liquid-skeleton shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="h-6 w-36 liquid-skeleton liquid-skeleton--pill" />
            <div className="h-11 w-64 rounded-xl liquid-skeleton" />
            <div className="h-36 rounded-3xl liquid-skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !char) {
    return (
      <div className="min-h-screen bg-[#050507] pt-32 px-4 text-center space-y-4">
        <h1 className="font-heading text-3xl text-white">Character Not Found</h1>
        <p className="text-sm text-zinc-400">{error || 'Unable to load character.'}</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="glass-btn px-5 py-2.5 text-sm cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const name = char.name.full || 'Unknown Character';
  const dob = formatBirthDate(char.dateOfBirth);
  const hasSpoilers = Boolean(char.description?.includes('~!') || (char.name.alternativeSpoiler?.length ?? 0) > 0);
  const bio = cleanAniListBio(char.description, showSpoilers);
  const appearances = char.media?.edges || [];

  // Deduplicate voice actors across appearances
  const voiceActors = Array.from(
    new Map(
      appearances.flatMap((e) => (e.voiceActors || []).map((va) => [va.id, va] as const))
    ).values()
  );

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-10">
        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="glass-btn px-4 py-2 text-xs font-medium cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        {/* Hero Profile */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl aspect-[2/3] max-w-[280px]">
              {char.image?.large ? (
                <img src={char.image.large} alt={name} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-zinc-500 text-sm">
                  No Image
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-9 space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-200">
                <Sparkles className="h-3 w-3" />
                Character Profile
              </div>
              <h1 className="font-heading text-4xl sm:text-5xl text-white">{name}</h1>
              {char.name.native && (
                <p className="text-sm text-zinc-400">{char.name.native}</p>
              )}
              {char.name.alternative && char.name.alternative.length > 0 && (
                <p className="text-xs text-zinc-400">
                  Also known as: {char.name.alternative.join(', ')}
                </p>
              )}
              {showSpoilers && char.name.alternativeSpoiler && char.name.alternativeSpoiler.length > 0 && (
                <p className="text-xs text-amber-300/90">
                  Spoiler aliases: {char.name.alternativeSpoiler.join(', ')}
                </p>
              )}
            </div>

            {/* Info Pills */}
            <div className="flex flex-wrap gap-2 text-xs">
              {char.favourites !== undefined && char.favourites !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-rose-200 font-semibold">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  {char.favourites.toLocaleString()} Favorites
                </span>
              )}
              {char.gender && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Gender: {char.gender}
                </span>
              )}
              {char.age && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Age: {char.age}
                </span>
              )}
              {dob && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Birthday: {dob}
                </span>
              )}
              {char.bloodType && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Blood: {char.bloodType}
                </span>
              )}
            </div>

            {/* Bio */}
            {bio && (
              <div className="rounded-3xl glass-surface p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Biography
                  </span>
                  {hasSpoilers && (
                    <button
                      type="button"
                      onClick={() => setShowSpoilers((v) => !v)}
                      className="glass-btn px-3 py-1 text-[11px] font-medium text-amber-200 cursor-pointer"
                    >
                      {showSpoilers ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      {showSpoilers ? 'Hide Spoilers' : 'Show Spoilers'}
                    </button>
                  )}
                </div>
                <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {bio}
                </div>
              </div>
            )}

            {char.siteUrl && (
              <a
                href={char.siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn px-4 py-2 text-xs font-medium text-sky-200 w-fit"
              >
                View on AniList
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>

        {/* Voice Actors */}
        {voiceActors.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
              <Mic2 className="h-5 w-5 text-sky-400" />
              Voice Actors
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {voiceActors.slice(0, 12).map((va) => (
                <Link
                  key={va.id}
                  to={getStaffHref(va)}
                  className="rounded-2xl border border-white/10 bg-[#0b0b12] overflow-hidden hover:border-sky-400/40 active:scale-[0.97] transition"
                >
                  <div className="aspect-[3/4] bg-zinc-900">
                    {va.image?.large && (
                      <img
                        src={va.image.large}
                        alt={va.name.full || 'Voice actor'}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-white truncate">{va.name.full}</p>
                    <p className="text-[10px] text-sky-300">{va.languageV2 || 'Japanese'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Anime & Manga Appearances */}
        {appearances.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading text-2xl sm:text-3xl text-white">
              Appearances ({appearances.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {appearances.map((edge, idx) => (
                <Link
                  key={edge.id ?? idx}
                  to={getMediaHref(edge.node)}
                  className="group"
                >
                  <div className="poster-card relative aspect-[2/3] overflow-hidden rounded-2xl">
                    <img
                      src={getPosterImage(edge.node)}
                      alt={getDisplayTitle(edge.node.title)}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-black/75 border border-white/15 px-2 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                      {edge.characterRole || edge.node.type}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                    {getDisplayTitle(edge.node.title)}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {[getFormatLabel(edge.node), getMediaYear(edge.node), getScoreText(edge.node) ? `★ ${getScoreText(edge.node)}` : null].filter(Boolean).join(' • ')}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
