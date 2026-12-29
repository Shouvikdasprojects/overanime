import React, { useEffect, useState } from 'react';
import { Check, HardDrive, LogIn, LogOut, UserPlus, X } from 'lucide-react';
import { AVATAR_COLORS, useAuth } from '../lib/auth';
import { showToast } from '../lib/toast';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const { user, users, signIn, signUp, quickLogin, signOut } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>(users.length > 0 ? 'login' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      setPassword('');
    } else if (!user) {
      setMode(users.length > 0 ? 'login' : 'signup');
    }
  }, [open, user, users.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUp({ name, email, password, avatarColor });
        if (!res.ok) {
          setError(res.error);
        } else {
          showToast(`Welcome, ${res.user.name}! Saved locally in your browser.`, 'success');
          onClose();
        }
      } else {
        const res = await signIn({ email, password });
        if (!res.ok) {
          setError(res.error);
        } else {
          showToast(`Signed in as ${res.user.name}!`, 'success');
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    const prevName = user?.name;
    signOut();
    showToast(prevName ? `Signed out of ${prevName}. Your data remains saved.` : 'Signed out.');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local Browser Account"
      onClick={onClose}
      className="search-scrim-in fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="search-panel-in w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0a0a10] shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-sky-400" />
            <h2 className="font-heading text-2xl text-white">
              {user ? 'Your Local Profile' : mode === 'signup' ? 'Create Local Account' : 'Sign In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="h-8 w-8 rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div
                  className="h-14 w-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-lg"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-white text-base truncate">{user.name}</p>
                  <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                  <p className="text-[11px] text-sky-300 mt-1">
                    Stored 100% in this browser&apos;s localStorage
                  </p>
                </div>
              </div>

              {users.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Switch Saved Account
                  </p>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {users
                      .filter((u) => u.id !== user.id)
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            quickLogin(u.id);
                            showToast(`Switched to ${u.name}`, 'success');
                            onClose();
                          }}
                          className="w-full flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:bg-white/10 cursor-pointer"
                        >
                          <span
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                            style={{ backgroundColor: u.avatarColor }}
                          >
                            {u.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-medium text-white truncate">
                              {u.name}
                            </span>
                            <span className="block text-[10px] text-zinc-400 truncate">
                              {u.email}
                            </span>
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full glass-btn py-3 text-sm font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out (Keep Saved Data)
              </button>
            </div>
          ) : (
            <>
              {/* Info Banner */}
              <p className="rounded-2xl border border-sky-400/20 bg-sky-400/10 px-3.5 py-2.5 text-xs text-sky-200 leading-relaxed">
                Login &amp; logout work <strong>100% locally in your browser</strong>. Your
                watchlist, progress, favorites, and history stay saved even after signing out or
                reloading.
              </p>

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold cursor-pointer transition ${
                    mode === 'login' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold cursor-pointer transition ${
                    mode === 'signup' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Shouvik"
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    required
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Avatar Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {AVATAR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAvatarColor(c)}
                          aria-label={`Select color ${c}`}
                          className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: c,
                            boxShadow: avatarColor === c ? `0 0 0 2px #fff` : 'none',
                          }}
                        >
                          {avatarColor === c && <Check className="h-3.5 w-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {error && (
                  <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full glass-btn glass-btn--bright py-3 text-sm font-semibold cursor-pointer disabled:opacity-50 mt-2"
                >
                  {mode === 'signup' ? (
                    <>
                      <UserPlus className="h-4 w-4" />
                      {submitting ? 'Creating...' : 'Create & Sign In'}
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      {submitting ? 'Signing in...' : 'Sign In'}
                    </>
                  )}
                </button>
              </form>

              {users.length > 0 && mode === 'login' && (
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                    Saved Profiles in This Browser
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          quickLogin(u.id);
                          showToast(`Welcome back, ${u.name}!`, 'success');
                          onClose();
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-white hover:bg-white/15 cursor-pointer"
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: u.avatarColor }}
                        />
                        {u.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
