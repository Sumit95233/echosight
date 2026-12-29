export default function ScannerBar({ active = false, className = '' }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className={`relative h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06] ${className}`}
    >
      <div className="scanner-beam absolute inset-y-0 w-2/5 bg-gradient-to-r from-transparent via-[#06B6D4] to-[#10B981] shadow-[0_0_16px_rgba(6,182,212,0.85)]" />
    </div>
  );
}
