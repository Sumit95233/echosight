import { useRef, useState } from 'react';
import { motion } from 'framer-motion';

export default function MagneticButton({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  strength = 0.22,
  variant = 'primary',
  ...rest
}) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    if (disabled) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-5, Math.min(5, dx)),
      y: Math.max(-4, Math.min(4, dy)),
    });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0 });
  const base = variant === 'secondary' ? 'btn-cyber-secondary' : 'btn-cyber-primary';

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{ x: offset.x, y: offset.y }}
      whileHover={disabled ? undefined : { y: offset.y - 1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      className={`${base} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
