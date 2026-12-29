import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  Download,
  FileSpreadsheet,
  Globe,
  Home,
  Loader2,
  MessageSquareText,
  Radar,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow-soft mb-1 text-[#c4b5fd]">{t.histTag}</div>
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">{t.histTitle}</h1>
          <p className="mt-1 text-sm text-slate-400">{t.histSub}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.06] px-4 py-2 text-xs font-semibold text-slate-100 backdrop-blur-md transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.1] disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c4b5fd]" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />}
          {t.histSync}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" aria-label={t.histSearch} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.histSearch} className="glass-input w-full py-2.5 pl-10 pr-4 text-sm" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                typeFilter === id
                  ? 'border-white bg-gradient-to-b from-white to-[#e6ebf5] text-[#090b12] shadow-[0_6px_18px_-6px_rgba(255,255,255,0.4)]'
                  : 'border-white/[0.1] bg-white/[0.04] text-slate-300 hover:border-white/[0.22] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-4 py-3 text-sm text-rose-100">{error}</div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="glass-panel flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c4b5fd]/35 bg-[#a78bfa]/15 text-[#ddd6fe]">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-white">{t.histEmptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-400">{t.histEmptySub}</p>
          <button type="button" onClick={onGoHome} className="btn-pearl mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm">
            <Home className="h-4 w-4" aria-hidden="true" />
            {t.histGoHome}
          </button>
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
            const netColor = net >= 10 ? 'text-[#6ee7b7]' : net <= -10 ? 'text-[#fda4af]' : 'text-[#fde68a]';

            return (
              <motion.article
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.25 }}
                className="glass-panel flex flex-wrap items-center justify-between gap-4 border-l-2 border-l-transparent p-4 transition hover:border-l-[#c4b5fd] hover:border-white/[0.2] sm:p-5"
              >
                <div className="flex min-w-[240px] flex-1 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c4b5fd]/30 bg-[#a78bfa]/14 text-[#ddd6fe]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 title={job.source_label} className="truncate text-base font-semibold text-white">{formatSourceLabel(job.source_label)}</h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                      <span className="tabular-nums">{job.total_items} reviews</span>
                      <span className={`font-bold tabular-nums ${netColor}`}>Score {net > 0 ? '+' : ''}{net}</span>
                      <span>{job.created_at ? new Date(job.created_at).toLocaleString() : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1.5 sm:w-48">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div style={{ width: `${posPct}%` }} className="bg-gradient-to-r from-[#10b981] to-[#5eead4]" />
                    <div style={{ width: `${neuPct}%` }} className="bg-[#fbbf24]" />
                    <div style={{ width: `${negPct}%` }} className="bg-[#fb7185]" />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] font-semibold tabular-nums">
                    <span className="text-[#6ee7b7]">{posPct}% {t.filterPos}</span>
                    <span className="text-[#fde68a]">{neuPct}% {t.filterNeu}</span>
                    <span className="text-[#fda4af]">{negPct}% {t.filterNeg}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => onOpenJob(job.id)} className="btn-pearl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs">
                    {t.openBtn} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={exportingId === job.id} onClick={() => onExportCsv(job.id, job.source_label)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#5eead4]/55 hover:text-white disabled:opacity-50">
                    {exportingId === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5eead4]" aria-hidden="true" /> : <Download className="h-3.5 w-3.5 text-[#5eead4]" aria-hidden="true" />}
                    CSV
                  </button>
                  {confirmId === job.id ? (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => handleConfirmDelete(job.id)} className="rounded-xl border border-[#fb7185]/50 bg-[#fb7185]/20 px-2.5 py-2 text-xs font-semibold text-rose-100 hover:bg-[#fb7185]/30">{t.confirmDel}</button>
                      <button type="button" onClick={() => setConfirmId(null)} className="rounded-xl border border-white/[0.14] px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white">{t.cancelBtn}</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(job.id)} aria-label={`Delete job ${job.id}`} className="rounded-xl border border-transparent p-2 text-slate-400 transition hover:border-[#fb7185]/35 hover:bg-[#fb7185]/12 hover:text-[#fb7185]">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </motion.main>
  );
}
