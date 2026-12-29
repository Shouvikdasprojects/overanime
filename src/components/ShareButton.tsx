import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { showToast } from '../lib/toast';

interface ShareButtonProps {
  title: string;
  text?: string;
  url?: string;
  image?: string;
  compact?: boolean;
  className?: string;
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  title,
  text,
  url,
  image,
  compact = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const shareText = text ? `${title} — ${text}` : title;

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy link.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text: shareText, url: shareUrl });
        return;
      } catch {
        // user cancelled or unsupported — fall through to menu
      }
    }
    setOpen((v) => !v);
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${shareText}\n`);

  const platforms = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
      cls: 'hover:border-emerald-400/50 hover:text-emerald-200',
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      cls: 'hover:border-sky-400/50 hover:text-sky-200',
    },
    {
      name: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      cls: 'hover:border-white/40 hover:text-white',
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      cls: 'hover:border-blue-400/50 hover:text-blue-200',
    },
  ];

  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={handleNativeShare}
        aria-label={`Share ${title}`}
        title={`Share ${title}`}
        className={`glass-btn cursor-pointer ${
          compact ? 'h-10 w-10 p-0' : 'px-4 py-2.5 text-xs sm:text-sm font-medium'
        }`}
      >
        <Share2 className="h-4 w-4 text-sky-300" />
        {!compact && <span>Share</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Share options"
          className="search-panel-in fixed sm:absolute right-3 sm:right-0 bottom-20 sm:bottom-auto sm:top-full sm:mt-2 z-[70] w-[calc(100vw-1.5rem)] max-w-xs rounded-3xl border border-white/15 bg-[#0a0a12]/95 backdrop-blur-2xl p-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)] space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {image && (
                <img
                  src={image}
                  alt={title}
                  className="h-11 w-9 rounded-lg object-cover shrink-0 border border-white/15"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
                  Share Link
                </p>
                <p className="text-xs font-semibold text-white truncate">{title}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close share menu"
              className="h-7 w-7 rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`w-full glass-btn py-2.5 text-xs font-semibold cursor-pointer ${
              copied ? '!border-emerald-400/60 !bg-emerald-500/20 !text-emerald-200' : 'glass-btn--bright'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            {platforms.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={`rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-center text-xs font-medium text-zinc-200 transition ${p.cls}`}
              >
                {p.name}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
