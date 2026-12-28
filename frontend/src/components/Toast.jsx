import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-500/40 bg-emerald-950/85 text-emerald-100',
    iconColor: 'text-emerald-400',
  },
  error: {
    icon: AlertTriangle,
    classes: 'border-rose-500/40 bg-rose-950/85 text-rose-100',
    iconColor: 'text-rose-400',
  },
  warn: {
    icon: AlertTriangle,
    classes: 'border-amber-500/40 bg-amber-950/85 text-amber-100',
    iconColor: 'text-amber-400',
  },
  info: {
    icon: Info,
    classes: 'border-cyan-500/40 bg-slate-900/90 text-slate-100',
    iconColor: 'text-cyan-400',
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
            transition={{ duration: 0.22, ease: 'easeOut' }}
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-xl sm:text-sm ${meta.classes}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{notice.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
