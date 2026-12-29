import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[#2DD4A0]/40 bg-[#0C1411]/[0.92] text-emerald-50 shadow-[0_14px_38px_-12px_rgba(45,212,160,0.35)]',
    iconColor: 'text-[#2DD4A0]',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-[#F43F5E]/45 bg-[#1B0C10]/[0.94] text-rose-50 shadow-[0_14px_38px_-12px_rgba(244,63,94,0.38)]',
    iconColor: 'text-[#F43F5E]',
  },
  warn: {
    icon: AlertCircle,
    classes: 'border-[#E8B86D]/45 bg-[#18130C]/[0.94] text-amber-50 shadow-[0_14px_38px_-12px_rgba(232,184,109,0.35)]',
    iconColor: 'text-[#E8B86D]',
  },
  info: {
    icon: Info,
    classes: 'border-[#E8B86D]/35 bg-[#14110D]/[0.94] text-[#FAF6F0] shadow-[0_14px_38px_-12px_rgba(0,0,0,0.65)]',
    iconColor: 'text-[#F5D799]',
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
              className="rounded-md p-0.5 text-[#A8A095] transition hover:bg-white/10 hover:text-[#FAF6F0]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
