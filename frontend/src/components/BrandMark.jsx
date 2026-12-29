export default function BrandMark({ size = 'md' }) {
  const dim = size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#111113] text-[#FAFAFA] ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path
          d="M3 13h3.5l2.2-6 4 11 2.6-7 1.7 2H21"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
