import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Star } from 'lucide-react';
import {
  fetchAiringSchedule,
  formatCountdown,
  getDisplayTitle,
  getMediaHref,
  getPosterImage,
  getScoreText,
} from '../lib/anilistClient';
import type { AiringScheduleEntry } from '../types/anilist';

function dayKey(unixSec: number): string {
  const d = new Date(unixSec * 1000);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function dayLabel(unixSec: number): string {
  const d = new Date(unixSec * 1000);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export const SchedulePage: React.FC = () => {
  const [entries, setEntries] = useState<AiringScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchAiringSchedule(7, 80);
        if (!cancelled) setEntries(list);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load airing schedule.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, { label: string; items: AiringScheduleEntry[] }>();
    for (const e of entries) {
      const k = dayKey(e.airingAt);
      const existing = map.get(k);
      if (existing) existing.items.push(e);
      else map.set(k, { label: dayLabel(e.airingAt), items: [e] });
    }
    return Array.from(map.entries());
  }, [entries]);

  const visibleGroups =
    selectedDay === 'ALL' ? grouped : grouped.filter(([k]) => k === selectedDay);

  return (
    <div className="animate-page-enter min-h-screen bg-[#050507] pt-24 sm:pt-28 pb-16 px-4 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-7">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-semibold text-sky-200">
            <CalendarClock className="h-3.5 w-3.5" />
            Live AniList Airing Schedule
          </div>
          <h1 className="font-heading text-3xl sm:text-5xl text-white">Weekly Release Calendar</h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Upcoming anime episodes over the next 7 days, shown in your local timezone.
          </p>
        </div>

        {/* Day Selector Pills */}
        {grouped.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedDay('ALL')}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                selectedDay === 'ALL'
                  ? 'bg-white text-zinc-950'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
              }`}
            >
              All Days ({entries.length})
            </button>
            {grouped.map(([key, g]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDay(key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium cursor-pointer transition ${
                  selectedDay === key
                    ? 'bg-white text-zinc-950'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
                }`}
              >
                {g.label} ({g.items.length})
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl liquid-skeleton" />
            ))}
          </div>
        ) : visibleGroups.length === 0 ? (
          <div className="rounded-3xl glass-surface p-12 text-center text-sm text-zinc-400">
            No scheduled episodes found for this period.
          </div>
        ) : (
          <div className="space-y-8">
            {visibleGroups.map(([key, group]) => (
              <section key={key} className="space-y-4">
                <h2 className="font-heading text-2xl sm:text-3xl text-white border-b border-white/10 pb-2">
                  {group.label}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {group.items.map((entry) => {
                    const title = getDisplayTitle(entry.media.title);
                    const score = getScoreText(entry.media);
                    const airTime = new Date(entry.airingAt * 1000).toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const studio = entry.media.studios?.nodes?.[0]?.name;

                    return (
                      <Link
                        key={entry.id}
                        to={getMediaHref(entry.media)}
                        className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#0b0b12] p-3 hover:border-sky-400/40 active:scale-[0.985] transition"
                      >
                        <img
                          src={getPosterImage(entry.media)}
                          alt={title}
                          loading="lazy"
                          className="h-20 w-14 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="text-sm font-semibold text-white line-clamp-1">{title}</h3>
                          <p className="text-xs text-zinc-400">
                            Ep {entry.episode} • {airTime}
                            {studio ? ` • ${studio}` : ''}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-sky-400/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                              {formatCountdown(entry.timeUntilAiring)}
                            </span>
                            {score && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-300">
                                <Star className="h-3 w-3 fill-amber-300" />
                                {score}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
