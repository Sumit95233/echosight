import { useRef, useState } from 'react';

export default function TiltCard({
  children,
  className = '',
  maxTilt = 6,
  glowColor = 'rgba(6, 182, 212, 0.55)',
  innerSheen = 'rgba(6, 182, 212, 0.10)',
}) {
  const ref = useRef(null);
  const [transform, setTransform] = useState(
    'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)'
  );
  const [spot, setSpot] = useState({ x: 50, y: 50, opacity: 0 });
  const [transition, setTransition] = useState('transform 280ms cubic-bezier(0.22, 1, 0.36, 1)');

  const handleMove = (e) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;

    setTransition('transform 80ms ease-out');
    setTransform(
      `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(4px)`
    );
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, opacity: 1 });
  };

  const handleLeave = () => {
    setTransition('transform 300ms cubic-bezier(0.22, 1, 0.36, 1)');
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)');
    setSpot((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ transform, transition, transformStyle: 'preserve-3d' }}
      className={`cyber-glass relative overflow-hidden ${className}`}
    >
      {/* Dynamic cursor-tracking spotlight 1px border ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: spot.opacity,
          padding: '1px',
          background: `radial-gradient(240px circle at ${spot.x}px ${spot.y}px, ${glowColor}, transparent 65%)`,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />
      {/* Soft inner spotlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: spot.opacity,
          background: `radial-gradient(260px circle at ${spot.x}px ${spot.y}px, ${innerSheen}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
