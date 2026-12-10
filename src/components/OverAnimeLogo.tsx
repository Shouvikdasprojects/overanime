import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const OverAnimeLogo: React.FC<LogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className={`${iconDim} shrink-0 drop-shadow-[0_0_12px_rgba(56,189,248,0.4)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="oaRing" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="13"
          fill="rgba(12, 14, 22, 0.85)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.5"
        />
        <circle
          cx="24"
          cy="24"
          r="13.5"
          stroke="url(#oaRing)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="68 18"
        />
        <path
          d="M20.5 17.5L31.5 24L20.5 30.5V17.5Z"
          fill="#ffffff"
        />
      </svg>
      {showWordmark && (
        <span className={`font-heading tracking-[0.06em] uppercase text-white ${textSize}`}>
          Over<span className="text-sky-300 font-normal">Anime</span>
        </span>
      )}
    </span>
  );
};
