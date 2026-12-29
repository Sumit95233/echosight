import { useId } from 'react';

export default function BrandMark({ size = 'md' }) {
  const uid = useId().replace(/:/g, '');
  const rimId = `es-rim-${uid}`;
  const orbId = `es-orb-${uid}`;
  const waveId = `es-wave-${uid}`;
  const dim = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-xl shadow-[0_8px_24px_-8px_rgba(167,139,250,0.45)] ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
        <rect width="64" height="64" rx="18" fill="#0d101f" />
        <rect x="1.5" y="1.5" width="61" height="61" rx="16.5" stroke={`url(#${rimId})`} strokeWidth="2" opacity="0.82" />
        <circle cx="32" cy="32" r="18" stroke={`url(#${orbId})`} strokeWidth="2.8" opacity="0.92" />
        <path
          d="M18 32c3.5-8 6.5-8 10 0s6.5 8 10 0 5.5-5 8 0"
          stroke={`url(#${waveId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id={rimId} x1="0" y1="0" x2="64" y2="64">
            <stop stopColor="#c4b5fd" />
            <stop offset="0.5" stopColor="#f9a8d4" />
            <stop offset="1" stopColor="#5eead4" />
          </linearGradient>
          <linearGradient id={orbId} x1="14" y1="14" x2="50" y2="50">
            <stop stopColor="#a78bfa" />
            <stop offset="0.5" stopColor="#fb7185" />
            <stop offset="1" stopColor="#34d399" />
          </linearGradient>
          <linearGradient id={waveId} x1="18" y1="32" x2="46" y2="32">
            <stop stopColor="#f8fafc" />
            <stop offset="0.5" stopColor="#fbcfe8" />
            <stop offset="1" stopColor="#99f6e4" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
