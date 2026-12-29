import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageSquareText,
  Radar,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import MagneticButton from '../components/MagneticButton';
import TiltCard from '../components/TiltCard';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';

const SOURCE_ICON = {
  product_url: Globe,
  social_query: Radar,
  raw_text: MessageSquareText,
  csv_upload: FileSpreadsheet,
};

const TYPE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'product_url', label: 'Product' },
  { id: 'social_query', label: 'Social' },
  { id: 'raw_text', label: 'Text' },
  { id: 'csv_upload', label: 'CSV' },
];

export default function History({ jobs, loading, error, onRefresh, onOpenJob, onExportCsv, exportingId, onDeleteJob, onGoHome }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [confirmId, setConfirmId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (typeFilter !== 'all' && job.source_type !== typeFilter) return false;
      if (!q) return true;
      return (
        job.source_label.toLowerCase().includes(q) ||
        job.source_type.toLowerCase().includes(q)
      );
    });
  }, [jobs, query, typeFilter]);

  const handleConfirmDelete = async (jobId) => {
    await onDeleteJob(jobId);
    setConfirmId(null);
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="cyber-eyebrow mb-1">{t.histTag}</div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">{t.histTitle}</h1>
          <p className="mt-1 text-sm text-slate-400">{t.histSub}</p>
        </div>
        <button type="button" onClick={onRefresh} disabled={loading} className="btn-cyber-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-xs">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#06B6D4]" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />}
          {t.histSync}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" aria-label={t.histSearch} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.histSearch} className="cyber-input h-9 w-full pl-9 pr-3 text-sm" />
        </div>
        <div className="inline-flex rounded-full border border-white/[0.08] bg-[#030712]/75 p-0.5">
          {TYPE_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                typeFilter === id
                  ? 'bg-gradient-to-r from-[#10B981] to-[#06B6D4] text-[#030712]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/12 px-4 py-3 text-sm text-rose-100">{error}</div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="cyber-glass flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#67E8F9]">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-white">{t.histEmptyTitle}</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-400">{t.histEmptySub}</p>
          <MagneticButton onClick={onGoHome} className="mt-5 inline-flex h-9 items-center gap-1.5 px-4 text-xs">
            {t.histGoHome}
          </MagneticButton>
        </section>
      ) : (
        <div className="space-y-3">
          {filtered.map((job, idx) => {
            const Icon = SOURCE_ICON[job.source_type] || Clock;
            const total = Math.max(1, job.total_items || 0);
            const posPct = Math.round((job.positive_count / total) * 100);
            const neuPct = Math.round((job.neutral_count / total) * 100);
            const negPct = Math.max(0, 100 - posPct - neuPct);
            const net = Number(job.net_sentiment_score ?? 0);
            const netColor = net >= 10 ? 'text-[#10B981]' : net <= -10 ? 'text-[#F43F5E]' : 'text-[#06B6D4]';

            return (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.24), duration: 0.22 }}
              >
                <TiltCard maxTilt={1.6} glowColor="rgba(6, 182, 212, 0.55)" innerSheen="rgba(6, 182, 212, 0.05)" className="p-4 sm:p-5">
                  <article className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-[240px] flex-1 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#06B6D4]/25 bg-[#06B6D4]/10 text-[#67E8F9]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h2 title={job.source_label} className="truncate font-display text-base font-bold text-white">{formatSourceLabel(job.source_label)}</h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                          <span>{job.total_items} items</span>
                          <span>·</span>
                          <span className={`font-semibold ${netColor}`}>Net {net > 0 ? '+' : ''}{net}</span>
                          <span>·</span>
                          <span>{job.created_at ? new Date(job.created_at).toLocaleString() : ''}</span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full space-y-1.5 sm:w-48">
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div style={{ width: `${posPct}%` }} className="bg-[#10B981]" />
                        <div style={{ width: `${neuPct}%` }} className="bg-[#06B6D4]" />
                        <div style={{ width: `${negPct}%` }} className="bg-[#F43F5E]" />
                      </div>
                      <div className="flex justify-between font-mono text-[10px] font-semibold tabular-nums">
                        <span className="text-[#10B981]">{posPct}% Pos</span>
                        <span className="text-[#06B6D4]">{neuPct}% Neu</span>
                        <span className="text-[#F43F5E]">{negPct}% Neg</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <MagneticButton onClick={() => onOpenJob(job.id)} className="inline-flex h-8 items-center gap-1 px-3.5 text-xs">
                        {t.openBtn} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </MagneticButton>
                      <button type="button" disabled={exportingId === job.id} onClick={() => onExportCsv(job.id, job.source_label)} className="btn-cyber-secondary inline-flex h-8 items-center gap-1.5 px-2.5 text-xs">
                        {exportingId === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#06B6D4]" aria-hidden="true" /> : <Download className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />}
                        CSV
                      </button>
                      {confirmId === job.id ? (
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => handleConfirmDelete(job.id)} className="h-8 rounded-lg border border-[#F43F5E]/50 bg-[#F43F5E]/20 px-2.5 text-xs font-semibold text-rose-100 hover:bg-[#F43F5E]/30">{t.confirmDel}</button>
                          <button type="button" onClick={() => setConfirmId(null)} className="btn-cyber-secondary h-8 px-2.5 text-xs">{t.cancelBtn}</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmId(job.id)} aria-label={`Delete job ${job.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#F43F5E]/15 hover:text-[#F43F5E]">
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.main>
  );
}
