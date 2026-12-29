import { useEffect, useState } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

export default function AnimatedNumber({ value, decimals = 0, prefix = '', suffix = '' }) {
  const target = Number(value) || 0;
  const mv = useMotionValue(target);
  const spring = useSpring(mv, { stiffness: 110, damping: 20, mass: 0.7 });
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      mv.jump(target);
      setDisplay(target);
      return;
    }
    mv.set(target);
  }, [target, mv]);

  useEffect(() => {
    const unsub = spring.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [spring]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();

  return (
    <span className="font-mono tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
