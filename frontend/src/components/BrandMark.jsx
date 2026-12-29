export default function BrandMark({ size = 'md' }) {
  const dim = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-xl border border-[#06B6D4]/30 bg-[#050816] shadow-[0_0_24px_-6px_rgba(6,182,212,0.45)] ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5">
        <circle cx="16" cy="16" r="10.5" stroke="#06B6D4" strokeWidth="1.6" opacity="0.85" />
        <ellipse cx="16" cy="16" rx="10.5" ry="4.5" transform="rotate(-24 16 16)" stroke="#10B981" strokeWidth="1.6" opacity="0.9" />
        <circle cx="16" cy="16" r="2.6" fill="#10B981" />
      </svg>
    </div>
  );
}
