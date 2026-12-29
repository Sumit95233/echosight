export default function ScannerBar({ active = false, className = '' }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className={`relative h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06] ${className}`}
    >
      <div className="scanner-beam absolute inset-y-0 w-2/5 bg-gradient-to-r from-transparent via-[#F5D799] to-[#C87D32] shadow-[0_0_16px_rgba(232,184,109,0.85)]" />
    </div>
  );
}
