import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Code2,
  Database,
  ExternalLink,
  Gauge,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ANINEXUS_BASE_URL,
  ANINEXUS_DOCS_URL,
  checkGatewayHealth,
  clearApiCache,
  getApiStats,
  type ApiRuntimeStats,
} from '../lib/aniNexusClient';
import { showToast } from '../lib/toast';

export const DataCreditsPage: React.FC = () => {
  const [stats, setStats] = useState<ApiRuntimeStats>(() => getApiStats());
  const [healthStatus, setHealthStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [healthText, setHealthText] = useState<string>('');

  useEffect(() => {
    window.scrollTo(0, 0);
    const id = setInterval(() => setStats(getApiStats()), 1500);
    return () => clearInterval(id);
  }, []);

  const handleHealthCheck = async () => {
    setHealthStatus('checking');
    try {
      const res = await checkGatewayHealth();
      setHealthStatus('ok');
      setHealthText(
        `Online • Status: ${res.status || 'OK'}${res.uptime ? ` • Uptime: ${Math.round(res.uptime)}s` : ''}`
      );
    } catch (err) {
      setHealthStatus('error');
      setHealthText(err instanceof Error ? err.message : 'Health check failed');
    }
  };

  const handleClearCache = () => {
    clearApiCache();
    setStats(getApiStats());
    showToast('Cleared local AniNexus API cache.', 'success');
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Hero Credit Header */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-br from-sky-500/15 via-[#0b0b12] to-indigo-500/15 p-7 sm:p-10 shadow-2xl">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-sky-400/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-sky-200">
              <Database className="h-3.5 w-3.5" />
              Official Data Attribution
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl text-white">
              Data Credits from AniNexus
            </h1>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-3xl">
              Every anime franchise, episode guide, timeline, trailer, manga, manhwa, light novel,
              chapter index, and recommendation on <strong className="text-white">OverAnime</strong>{' '}
              is powered 100% by the{' '}
              <a
                href={ANINEXUS_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 underline underline-offset-4 hover:text-sky-200 font-medium"
              >
                AniNexus API Engine
              </a>
              . OverAnime runs as a pure static frontend on Cloudflare Pages with zero backend
              database.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={ANINEXUS_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold"
              >
                Visit AniNexus API Website
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={handleHealthCheck}
                className="glass-btn px-5 py-3 text-sm font-medium cursor-pointer"
              >
                <Activity className="h-4 w-4 text-sky-300" />
                {healthStatus === 'checking' ? 'Checking Gateway...' : 'Ping AniNexus Gateway'}
              </button>
            </div>

            {healthStatus !== 'idle' && (
              <div
                className={`mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium ${
                  healthStatus === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                    : healthStatus === 'error'
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                      : 'bg-white/10 text-zinc-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {healthText || 'Contacting https://ani-nexus.onrender.com/health ...'}
              </div>
            )}
          </div>
        </section>

        {/* Live Rate-Limit & Caching Engine Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-3xl glass-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <Gauge className="h-4 w-4" />
              Rate Limit Protection
            </div>
            <p className="font-heading text-3xl text-white">
              {stats.requestsLastMinute} / {stats.maxPerMinute}
              <span className="text-sm font-sans text-zinc-400 ml-1.5">req/min</span>
            </p>
            <p className="text-xs text-zinc-400">
              AniNexus enforces 90 requests/min per IP. OverAnime queues, deduplicates, and caches
              responses so you stay well below the cap.
            </p>
          </div>

          <div className="rounded-3xl glass-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <RefreshCw className="h-4 w-4" />
              Browser Cache Hits
            </div>
            <p className="font-heading text-3xl text-white">
              {stats.cacheHits}
              <span className="text-sm font-sans text-zinc-400 ml-1.5">saved calls</span>
            </p>
            <p className="text-xs text-zinc-400">
              Network calls this session: <strong className="text-zinc-200">{stats.networkCalls}</strong>.
              Cached in memory &amp; <code className="text-zinc-300">localStorage</code>.
            </p>
          </div>

          <div className="rounded-3xl glass-surface p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                Zero Auth &amp; CORS Ready
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Public REST API with <code className="text-sky-200">Access-Control-Allow-Origin: *</code>{' '}
                and no API key required.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearCache}
              className="glass-btn px-3.5 py-2 text-xs cursor-pointer w-fit"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Local API Cache
            </button>
          </div>
        </section>

        {/* How Anyone Can Use AniNexus API */}
        <section className="rounded-3xl glass-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
                <Code2 className="h-6 w-6 text-sky-400" />
                How to Use AniNexus API in Your Own Project
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Full interactive docs, OpenAPI spec, TypeScript &amp; Python SDKs are available at{' '}
                <a
                  href={ANINEXUS_DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 underline underline-offset-4"
                >
                  {ANINEXUS_DOCS_URL}
                </a>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              {
                label: 'Top Trending / Popular / Rated Anime',
                endpoint: `${ANINEXUS_BASE_URL}/top?type=trending&limit=20&page=1`,
              },
              {
                label: 'Full Franchise Details & Timeline',
                endpoint: `${ANINEXUS_BASE_URL}/series/frieren-beyond-journeys-end`,
              },
              {
                label: 'Top Manga, Manhwa & Light Novels',
                endpoint: `${ANINEXUS_BASE_URL}/manga/top?type=popular&limit=20`,
              },
              {
                label: 'Live Anime Search',
                endpoint: `${ANINEXUS_BASE_URL}/search?q=solo+leveling&limit=10`,
              },
            ].map((ex) => (
              <div
                key={ex.label}
                className="rounded-2xl border border-white/10 bg-black/50 p-4 space-y-1.5"
              >
                <p className="font-semibold text-zinc-200">{ex.label}</p>
                <code className="block break-all text-sky-300">{ex.endpoint}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Developer Contact Card */}
        <section className="rounded-3xl border border-white/15 bg-white/[0.03] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-heading text-2xl text-white">Developer Contact</h3>
            <p className="text-sm text-zinc-400">
              Questions, feedback, or collaboration for OverAnime? Reach out directly:
            </p>
          </div>
          <a
            href="mailto:shouvikdaswork@gmail.com"
            className="glass-btn glass-btn--bright px-5 py-2.5 text-sm font-semibold shrink-0"
          >
            <Mail className="h-4 w-4" />
            shouvikdaswork@gmail.com
          </a>
        </section>
      </div>
    </div>
  );
};
