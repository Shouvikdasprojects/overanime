import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Power,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  lockDisplayMode,
  unlockDisplayMode,
  updateDisplayMode,
  useDisplayMode,
  verifyDisplayKey,
} from '../lib/displayMode';
import type { EmbedSource, EmbedTrack } from '../lib/embedAdapter';
import { showToast } from '../lib/toast';

export const DisplayPrefsPage: React.FC = () => {
  const prefs = useDisplayMode();
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Display Preferences — OverAnime';
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const prevContent = meta?.content ?? null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';
    return () => {
      if (meta) {
        if (prevContent === null) meta.remove();
        else meta.content = prevContent;
      }
    };
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      const ok = await verifyDisplayKey(code);
      if (!ok) {
        setError('Invalid code.');
        return;
      }
      unlockDisplayMode(true);
      setCode('');
      showToast('Preferences unlocked.', 'success');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] pt-28 pb-20 px-4 sm:px-6 flex items-start justify-center">
      <div className="w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="glass-btn px-3.5 py-2 text-xs text-zinc-300 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Shield className="h-3.5 w-3.5 text-sky-400" />
            Display Config
          </span>
        </div>

        {!prefs.unlocked ? (
          <form
            onSubmit={handleUnlock}
            className="rounded-3xl glass-surface p-6 sm:p-8 space-y-5 border border-white/12"
          >
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-sky-400/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-heading text-2xl text-white">Protected Settings</h1>
                <p className="text-xs text-zinc-400">Enter your key to edit local display options.</p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="oa-display-key" className="text-xs font-medium text-zinc-300">
                Passkey
              </label>
              <div className="relative">
                <input
                  id="oa-display-key"
                  type={showCode ? 'text' : 'password'}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter key..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-white/15 bg-black/60 pl-4 pr-10 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((s) => !s)}
                  aria-label={showCode ? 'Hide key' : 'Show key'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && <p className="text-xs text-rose-400">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={checking || !code.trim()}
              className="w-full glass-btn glass-btn--bright py-3 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {checking ? 'Checking...' : 'Continue'}
            </button>
          </form>
        ) : (
          <div className="rounded-3xl glass-surface p-6 sm:p-8 space-y-6 border border-white/12">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-heading text-2xl text-white">Player Mode</h1>
                  <p className="text-xs text-zinc-400">
                    Saved locally in this browser only.
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                  prefs.enabled
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-zinc-500/40 bg-zinc-500/15 text-zinc-300'
                }`}
              >
                {prefs.enabled ? 'Stream ON' : 'Trailer Only'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4">
              <div>
                <p className="text-sm font-semibold text-white">Extended Player</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {prefs.enabled
                    ? 'Watch pages open the embedded player by default.'
                    : 'Watch pages show official previews and platform links only.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !prefs.enabled;
                  updateDisplayMode({ enabled: next });
                  showToast(next ? 'Extended player enabled.' : 'Standard preview mode restored.', 'success');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition shrink-0 ${
                  prefs.enabled
                    ? 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
                    : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                {prefs.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-4 rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
                Default Playback Preferences
              </div>

              <div className="space-y-2">
                <p className="text-xs text-zinc-400">Default Track</p>
                <div className="flex flex-wrap gap-2">
                  {(['sub', 'hsub', 'dub'] as EmbedTrack[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateDisplayMode({ defaultTrack: t })}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer border transition ${
                        prefs.defaultTrack === t
                          ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                          : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t === 'hsub' ? 'H-SUB' : t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-zinc-400">Default ID Source</p>
                <div className="flex flex-wrap gap-2">
                  {(['anilist', 'mal'] as EmbedSource[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateDisplayMode({ defaultSource: s })}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer border transition ${
                        prefs.defaultSource === s
                          ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                          : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  lockDisplayMode(true);
                  showToast('Settings locked. Mode stays active in this browser.', 'cyan');
                }}
                className="glass-btn py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                Lock (Keep ON)
              </button>
              <button
                type="button"
                onClick={() => {
                  lockDisplayMode(false);
                  showToast('Disabled and locked.', 'cyan');
                }}
                className="glass-btn py-2.5 text-xs font-semibold !border-rose-400/35 !text-rose-200 hover:!bg-rose-500/15 cursor-pointer"
              >
                <Power className="h-3.5 w-3.5" />
                Disable &amp; Lock
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
