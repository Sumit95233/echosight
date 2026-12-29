export default function MagneticButton({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  variant = 'primary',
  ...rest
}) {
  const base = variant === 'secondary' ? 'btn-titanium' : 'btn-gold';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} active:scale-[0.985] ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
