export default function BrandMark({ size = 'md' }) {
  const dim = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const iconDim = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-[10px] border border-[#E8B86D]/35 bg-gradient-to-br from-[#1C1712] to-[#0E0C0A] shadow-[inset_0_1px_0_rgba(245,215,153,0.28),0_8px_22px_-10px_rgba(232,184,109,0.5)] ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 28 28" fill="none" className={iconDim}>
        <defs>
          <linearGradient id="es-brand-bar" x1="4" y1="6" x2="24" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF5DB" />
            <stop offset="0.52" stopColor="#E8B86D" />
            <stop offset="1" stopColor="#C88A3E" />
          </linearGradient>
        </defs>
        <rect x="4" y="11.5" width="2.8" height="5" rx="1.4" fill="url(#es-brand-bar)" opacity="0.65" />
        <rect x="9.1" y="7" width="2.8" height="14" rx="1.4" fill="url(#es-brand-bar)" opacity="0.92" />
        <rect x="14.2" y="4.5" width="2.8" height="19" rx="1.4" fill="url(#es-brand-bar)" />
        <rect x="19.3" y="9" width="2.8" height="10" rx="1.4" fill="url(#es-brand-bar)" opacity="0.82" />
        <circle cx="24" cy="14" r="1.4" fill="#2DD4A0" />
      </svg>
    </div>
  );
}
