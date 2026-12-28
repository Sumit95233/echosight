import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({ value, decimals = 0, prefix = '', suffix = '' }) {
  const numeric = Number(value) || 0;
  const [display, setDisplay] = useState(numeric);
  const prevRef = useRef(numeric);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(numeric);
      prevRef.current = numeric;
      return undefined;
    }

    const startVal = prevRef.current;
    const delta = numeric - startVal;
    const duration = 520;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + delta * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = numeric;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numeric]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString();

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
