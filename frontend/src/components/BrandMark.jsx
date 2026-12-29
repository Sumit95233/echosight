export default function BrandMark({ size = 'md' }) {
  const dim = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-xl border border-[#E8B86D]/35 bg-[#12100E] shadow-[0_0_24px_-8px_rgba(232,184,109,0.5)] ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5">
        <circle cx="16" cy="16" r="10.5" stroke="#E8B86D" strokeWidth="1.6" opacity="0.9" />
        <ellipse cx="16" cy="16" rx="10.5" ry="4.2" transform="rotate(-28 16 16)" stroke="#F5D799" strokeWidth="1.5" opacity="0.85" />
        <circle cx="16" cy="16" r="2.7" fill="#F5D799" />
      </svg>
    </div>
  );
}
