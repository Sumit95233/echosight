import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: { icon: CheckCircle2, iconColor: 'text-[#10B981]' },
  error: { icon: AlertCircle, iconColor: 'text-[#F43F5E]' },
  warn: { icon: AlertCircle, iconColor: 'text-[#F59E0B]' },
  info: { icon: Info, iconColor: 'text-[#A1A1AA]' },
};

export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => onDismiss?.(), 4000);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  const meta = notice ? STYLES[notice.type] || STYLES.info : null;
  const Icon = meta?.icon || Info;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id || notice.text}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            role={notice.type === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex items-center gap-2.5 rounded-lg border border-white/[0.12] bg-[#111113] px-3.5 py-2.5 text-[13px] font-medium text-[#FAFAFA] shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
          >
            <Icon className={`h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{notice.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#A1A1AA] transition hover:bg-white/[0.08] hover:text-[#FAFAFA]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
