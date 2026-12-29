import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[#34d399]/35 bg-[#0c1418]/90 text-emerald-50 shadow-[0_18px_40px_-14px_rgba(16,185,129,0.35)]',
    iconColor: 'text-[#34d399]',
  },
  error: {
    icon: AlertTriangle,
    classes: 'border-[#fb7185]/40 bg-[#1a0f18]/92 text-rose-50 shadow-[0_18px_40px_-14px_rgba(244,63,94,0.35)]',
    iconColor: 'text-[#fb7185]',
  },
  warn: {
    icon: AlertTriangle,
    classes: 'border-[#fbbf24]/38 bg-[#18140d]/92 text-amber-50 shadow-[0_18px_40px_-14px_rgba(245,158,11,0.3)]',
    iconColor: 'text-[#fbbf24]',
  },
  info: {
    icon: Info,
    classes: 'border-[#a78bfa]/40 bg-[#11101d]/92 text-slate-50 shadow-[0_18px_40px_-14px_rgba(139,92,246,0.35)]',
    iconColor: 'text-[#c4b5fd]',
  },
};

export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => onDismiss?.(), 4200);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  const meta = notice ? STYLES[notice.type] || STYLES.info : null;
  const Icon = meta?.icon || Info;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id || notice.text}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium backdrop-blur-2xl sm:text-sm ${meta.classes}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{notice.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="rounded-lg p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
