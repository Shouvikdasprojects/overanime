import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, ChevronLeft, ExternalLink, Eye, EyeOff, Heart, Mic2 } from 'lucide-react';
import {
  fetchStaffBySlugOrId,
  formatBirthDate,
  getCharacterHref,
  getDisplayTitle,
  getFormatLabel,
  getMediaHref,
  getMediaYear,
  getPosterImage,
  getScoreText,
  stripHtml,
} from '../lib/anilistClient';
import { SITE_URL, useSeo } from '../lib/seo';
import type { AniListStaffDetail } from '../types/anilist';

function cleanBio(text?: string | null, showSpoilers = false): string {
  if (!text) return '';
  let out = stripHtml(text);
  if (showSpoilers) out = out.replace(/~!([\s\S]*?)!~/g, '$1');
  else out = out.replace(/~![\s\S]*?!~/g, '[spoiler hidden — click Show Spoilers]');
  return out.replace(/__(.*?)__/g, '$1').replace(/\*\*(.*?)\*\*/g, '$1');
}

export const StaffDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();

  const [staff, setStaff] = useState<AniListStaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSpoilers, setShowSpoilers] = useState(false);

  useSeo(
    staff
      ? {
          title: `${staff.name.full || 'Cast & Staff'} — Voice Actor Profile, Roles & Works`,
          description: cleanBio(staff.description) || `Explore ${staff.name.full}'s voice acting roles, biography, and anime staff credits on OverAnime.`,
          image: staff.image?.large || undefined,
          path: `/staff/${slug}`,
          type: 'profile',
          keywords: [staff.name.full || '', staff.name.native || '', 'voice actor', 'seiyuu', 'anime cast', 'overanime'].filter(Boolean),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: staff.name.full || 'Staff',
            alternateName: staff.name.native || undefined,
            description: cleanBio(staff.description).slice(0, 300),
            image: staff.image?.large || undefined,
            jobTitle: staff.primaryOccupations?.[0] || 'Voice Actor / Staff',
            url: `${SITE_URL}/staff/${slug}`,
          },
        }
      : {
          title: 'Cast & Staff Profile',
          description: 'Explore anime voice actors and production staff on OverAnime.',
          path: `/staff/${slug}`,
        }
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!slug) {
      setError('Invalid cast/staff member.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchStaffBySlugOrId(slug);
        if (!cancelled) setStaff(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Staff member not found.');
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

  if (error || !staff) {
    return (
      <div className="min-h-screen bg-[#050507] pt-32 px-4 text-center space-y-4">
        <h1 className="font-heading text-3xl text-white">Cast / Staff Not Found</h1>
        <p className="text-sm text-zinc-400">{error || 'Unable to load profile.'}</p>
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

  const name = staff.name.full || 'Unknown';
  const dob = formatBirthDate(staff.dateOfBirth);
  const dod = formatBirthDate(staff.dateOfDeath);
  const hasSpoilers = Boolean(staff.description?.includes('~!'));
  const bio = cleanBio(staff.description, showSpoilers);
  const yearsActive =
    staff.yearsActive && staff.yearsActive.length > 0
      ? staff.yearsActive.length === 2
        ? `${staff.yearsActive[0]}–${staff.yearsActive[1]}`
        : `${staff.yearsActive[0]}–Present`
      : null;
  const roles = staff.characterMedia?.edges || [];
  const productions = staff.staffMedia?.edges || [];

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-10">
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
              {staff.image?.large ? (
                <img src={staff.image.large} alt={name} className="h-full w-full object-cover" />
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
                <Mic2 className="h-3 w-3" />
                Cast &amp; Staff Profile
              </div>
              <h1 className="font-heading text-4xl sm:text-5xl text-white">{name}</h1>
              {staff.name.native && (
                <p className="text-sm text-zinc-400">{staff.name.native}</p>
              )}
              {staff.name.alternative && staff.name.alternative.length > 0 && (
                <p className="text-xs text-zinc-500">
                  Also known as: {staff.name.alternative.join(', ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {staff.favourites !== undefined && staff.favourites !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-rose-200 font-semibold">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  {staff.favourites.toLocaleString()} Favorites
                </span>
              )}
              {staff.languageV2 && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Language: {staff.languageV2}
                </span>
              )}
              {staff.gender && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {staff.gender}
                </span>
              )}
              {staff.age && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Age: {staff.age}
                </span>
              )}
              {dob && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Born: {dob}
                </span>
              )}
              {dod && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-300">
                  Died: {dod}
                </span>
              )}
              {yearsActive && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Active: {yearsActive}
                </span>
              )}
              {staff.bloodType && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  Blood: {staff.bloodType}
                </span>
              )}
              {staff.homeTown && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-zinc-200">
                  {staff.homeTown}
                </span>
              )}
              {staff.primaryOccupations?.slice(0, 3).map((occ) => (
                <span
                  key={occ}
                  className="rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-sky-200"
                >
                  {occ}
                </span>
              ))}
            </div>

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

            {staff.siteUrl && (
              <a
                href={staff.siteUrl}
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

        {/* Voiced Characters */}
        {roles.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
              <Mic2 className="h-5 w-5 text-sky-400" />
              Voiced Characters ({roles.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {roles.map((edge, idx) => {
                const c = edge.characters?.[0];
                return (
                  <div
                    key={edge.id ?? idx}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0b12] p-2.5 hover:border-sky-400/35 transition"
                  >
                    {c ? (
                      <Link
                        to={getCharacterHref(c)}
                        className="flex items-center gap-3 min-w-0 flex-1 group"
                      >
                        {c.image?.large || c.image?.medium ? (
                          <img
                            src={c.image.large || c.image.medium || ''}
                            alt={c.name.full || 'Character'}
                            loading="lazy"
                            className="h-16 w-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-16 w-12 rounded-xl bg-zinc-800 shrink-0" />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-sky-300 transition-colors">
                            {c.name.full}
                          </p>
                          <p className="text-[11px] text-sky-300/80 uppercase tracking-wide">
                            {edge.characterRole || 'Character'}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {getDisplayTitle(edge.node.title)}
                          </p>
                        </div>
                      </Link>
                    ) : (
                      <Link
                        to={getMediaHref(edge.node)}
                        className="flex items-center gap-3 min-w-0 flex-1 group"
                      >
                        <img
                          src={getPosterImage(edge.node)}
                          alt={getDisplayTitle(edge.node.title)}
                          loading="lazy"
                          className="h-16 w-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-sky-300">
                            {getDisplayTitle(edge.node.title)}
                          </p>
                          <p className="text-[11px] text-zinc-400 uppercase">
                            {edge.characterRole || 'ROLE'}
                          </p>
                        </div>
                      </Link>
                    )}

                    <Link
                      to={getMediaHref(edge.node)}
                      title={getDisplayTitle(edge.node.title)}
                      className="shrink-0 overflow-hidden rounded-lg border border-white/10 hover:border-sky-400/50 transition"
                    >
                      <img
                        src={getPosterImage(edge.node)}
                        alt={getDisplayTitle(edge.node.title)}
                        loading="lazy"
                        className="h-14 w-10 object-cover"
                      />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Production / Staff Work */}
        {productions.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-sky-400" />
              Staff &amp; Production Works
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {productions.map((edge, idx) => (
                <Link key={edge.id ?? idx} to={getMediaHref(edge.node)} className="group">
                  <div className="poster-card relative aspect-[2/3] overflow-hidden rounded-2xl">
                    <img
                      src={getPosterImage(edge.node)}
                      alt={getDisplayTitle(edge.node.title)}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {edge.staffRole && (
                      <span className="absolute bottom-2 left-2 right-2 rounded-lg bg-black/80 px-2 py-1 text-[10px] text-sky-200 truncate">
                        {edge.staffRole}
                      </span>
                    )}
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
