import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Code2,
  Database,
  ExternalLink,
  Gauge,
  Globe,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ANILIST_DOCS_URL,
  ANILIST_ENDPOINT,
  ANILIST_SITE_URL,
  anilistQuery,
  clearApiCache,
  getApiStats,
  type ApiRuntimeStats,
} from '../lib/anilistClient';
import { showToast } from '../lib/toast';

export const DataCreditsPage: React.FC = () => {
  const [stats, setStats] = useState<ApiRuntimeStats>(() => getApiStats());
  const [pingState, setPingState] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [pingText, setPingText] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    const id = setInterval(() => setStats(getApiStats()), 1500);
    return () => clearInterval(id);
  }, []);

  const handlePing = async () => {
    setPingState('checking');
    const started = performance.now();
    try {
      const res = await anilistQuery<{ Media: { id: number; title: { romaji: string } } }>(
        `query { Media(id: 1, type: ANIME) { id title { romaji } } }`,
        {},
        { skipCache: true, retries: 0 }
      );
      const ms = Math.round(performance.now() - started);
      setPingState('ok');
      setPingText(`Online (${ms}ms) • Verified response: ${res.Media.title.romaji}`);
    } catch (err) {
      setPingState('error');
      setPingText(err instanceof Error ? err.message : 'AniList API ping failed');
    }
  };

  const handleClearCache = () => {
    clearApiCache();
    setStats(getApiStats());
    showToast('Cleared local AniList API cache.', 'success');
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Header */}
        <section className="rounded-3xl border border-sky-400/30 bg-gradient-to-br from-sky-500/15 via-[#0b0b12] to-indigo-500/15 p-6 sm:p-10 shadow-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-sky-400/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-sky-200">
            <Database className="h-3.5 w-3.5" />
            Official Data Source
          </div>

          <h1 className="font-heading text-4xl sm:text-5xl text-white">
            100% Powered by AniList GraphQL API
          </h1>

          <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-3xl">
            Every anime, manga, manhwa, manhua, light novel, airing schedule, character, voice
            actor, trailer, relation, and recommendation on{' '}
            <strong className="text-white">OverAnime</strong> is fetched directly from{' '}
            <a
              href={ANILIST_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 underline underline-offset-4 hover:text-sky-200 font-medium"
            >
              AniList
            </a>{' '}
            (<code className="text-sky-200">{ANILIST_ENDPOINT}</code>) with zero middleman servers.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={ANILIST_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn glass-btn--bright px-6 py-3 text-sm font-semibold"
            >
              AniList API Docs
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={handlePing}
              className="glass-btn px-5 py-3 text-sm font-medium cursor-pointer"
            >
              <Activity className="h-4 w-4 text-sky-300" />
              {pingState === 'checking' ? 'Pinging...' : 'Test Live Connection'}
            </button>
          </div>

          {pingState !== 'idle' && (
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium ${
                pingState === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                  : pingState === 'error'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                    : 'bg-white/10 text-zinc-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {pingText || 'Contacting https://graphql.anilist.co ...'}
            </div>
          )}
        </section>

        {/* Runtime Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-3xl glass-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <Gauge className="h-4 w-4" />
              Client Request Rate
            </div>
            <p className="font-heading text-3xl text-white">
              {stats.requestsLastMinute} / {stats.maxPerMinute}
              <span className="text-sm font-sans text-zinc-400 ml-1.5">req/min</span>
            </p>
            <p className="text-xs text-zinc-400">
              {stats.headerRemaining !== null
                ? `AniList remaining quota: ${stats.headerRemaining}${stats.headerLimit ? ` / ${stats.headerLimit}` : ''}`
                : 'Batched GraphQL queries keep network usage minimal.'}
            </p>
          </div>

          <div className="rounded-3xl glass-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <RefreshCw className="h-4 w-4" />
              Browser Cache Hits
            </div>
            <p className="font-heading text-3xl text-white">
              {stats.cacheHits}
              <span className="text-sm font-sans text-zinc-400 ml-1.5">instant loads</span>
            </p>
            <p className="text-xs text-zinc-400">
              Network calls this session:{' '}
              <strong className="text-zinc-200">{stats.networkCalls}</strong>.
            </p>
          </div>

          <div className="rounded-3xl glass-surface p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                Zero-Backend Privacy
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Deployed statically on GitHub Pages. Accounts, watchlists &amp; history stay inside
                your own browser&apos;s <code className="text-sky-200">localStorage</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearCache}
              className="glass-btn px-3.5 py-2 text-xs cursor-pointer w-fit"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear API Cache
            </button>
          </div>
        </section>

        {/* Example Query */}
        <section className="rounded-3xl glass-surface p-6 sm:p-8 space-y-4">
          <h2 className="font-heading text-2xl sm:text-3xl text-white flex items-center gap-2">
            <Code2 className="h-6 w-6 text-sky-400" />
            Sample AniList GraphQL Query
          </h2>
          <pre className="rounded-2xl border border-white/10 bg-black/60 p-4 text-xs text-sky-200 overflow-x-auto leading-relaxed">
{`POST ${ANILIST_ENDPOINT}
{
  "query": "query { Page(perPage: 10) { media(type: ANIME, sort: TRENDING_DESC) { id title { english romaji } averageScore coverImage { large } } } }"
}`}
          </pre>
        </section>

        {/* Developer Card */}
        <section className="rounded-3xl border border-white/15 bg-white/[0.03] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-heading text-2xl text-white">Built by Shouvik Das</h3>
            <p className="text-sm text-zinc-400">
              Open-source under MIT License. Reach out for feedback or collaborations:
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="mailto:shouvikdaswork@gmail.com"
              className="glass-btn glass-btn--bright px-5 py-2.5 text-sm font-semibold"
            >
              <Mail className="h-4 w-4" />
              shouvikdaswork@gmail.com
            </a>
            <a
              href="https://shouvikdasportfolio.qzz.io"
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn px-5 py-2.5 text-sm font-medium"
            >
              <Globe className="h-4 w-4 text-sky-300" />
              Portfolio
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};
