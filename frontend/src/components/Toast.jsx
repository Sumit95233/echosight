import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[#10B981]/40 bg-[#051412]/90 text-emerald-50 shadow-[0_14px_38px_-12px_rgba(16,185,129,0.45)]',
    iconColor: 'text-[#10B981]',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-[#F43F5E]/45 bg-[#180710]/92 text-rose-50 shadow-[0_14px_38px_-12px_rgba(244,63,94,0.45)]',
    iconColor: 'text-[#F43F5E]',
  },
  warn: {
    icon: AlertCircle,
    classes: 'border-[#F59E0B]/40 bg-[#171105]/92 text-amber-50 shadow-[0_14px_38px_-12px_rgba(245,158,11,0.4)]',
    iconColor: 'text-[#F59E0B]',
  },
  info: {
    icon: Info,
    classes: 'border-[#06B6D4]/40 bg-[#05101a]/92 text-cyan-50 shadow-[0_14px_38px_-12px_rgba(6,182,212,0.4)]',
    iconColor: 'text-[#06B6D4]',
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
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium backdrop-blur-xl sm:text-sm ${meta.classes}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{notice.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
