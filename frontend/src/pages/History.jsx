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
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow mb-1 text-[#c6ff00]">// {t.histTag}</div>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[#fafaf9]">{t.histTitle}</h1>
          <p className="mt-1 text-sm text-zinc-400">{t.histSub}</p>
        </div>
        <button type="button" onClick={onRefresh} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0d0d11] px-4 py-2 text-xs font-bold text-zinc-200 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00] disabled:opacity-50">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c6ff00]" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5 text-[#c6ff00]" aria-hidden="true" />}
          {t.histSync}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
          <input type="search" aria-label={t.histSearch} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.histSearch} className="signal-input w-full py-2.5 pl-10 pr-4 text-sm" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => setTypeFilter(id)} className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${typeFilter === id ? 'border-[#c6ff00] bg-[#c6ff00] text-[#09090b]' : 'border-white/10 bg-[#0d0d11] text-zinc-300 hover:border-white/25 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-4 py-3 text-sm text-[#ffd1dc]">{error}</div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="signal-hero reticle flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c6ff00]/35 bg-[#c6ff00]/10 text-[#c6ff00]">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#fafaf9]">{t.histEmptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm text-zinc-400">{t.histEmptySub}</p>
          <button type="button" onClick={onGoHome} className="btn-volt mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm">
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
            const netColor = net >= 10 ? 'text-[#22f295]' : net <= -10 ? 'text-[#ff3b6b]' : 'text-[#fbbf24]';

            return (
              <motion.article
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.25 }}
                className="signal-card flex flex-wrap items-center justify-between gap-4 border-l-2 border-l-transparent p-4 transition hover:border-l-[#c6ff00] hover:border-white/20 sm:p-5"
              >
                <div className="flex min-w-[240px] flex-1 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c6ff00]/30 bg-[#c6ff00]/10 text-[#c6ff00]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 title={job.source_label} className="truncate font-display text-base font-bold text-[#fafaf9]">{formatSourceLabel(job.source_label)}</h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                      <span className="tabular-nums">{job.total_items} reviews</span>
                      <span className={`font-bold tabular-nums ${netColor}`}>Score {net > 0 ? '+' : ''}{net}</span>
                      <span>{job.created_at ? new Date(job.created_at).toLocaleString() : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1.5 sm:w-48">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div style={{ width: `${posPct}%` }} className="bg-[#22f295]" />
                    <div style={{ width: `${neuPct}%` }} className="bg-[#fbbf24]" />
                    <div style={{ width: `${negPct}%` }} className="bg-[#ff3b6b]" />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] font-semibold tabular-nums">
                    <span className="text-[#22f295]">{posPct}% {t.filterPos}</span>
                    <span className="text-[#fbbf24]">{neuPct}% {t.filterNeu}</span>
                    <span className="text-[#ff3b6b]">{negPct}% {t.filterNeg}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => onOpenJob(job.id)} className="btn-volt inline-flex items-center gap-1.5 px-3.5 py-2 text-xs">
                    {t.openBtn} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={exportingId === job.id} onClick={() => onExportCsv(job.id, job.source_label)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#060608] px-3 py-2 text-xs font-bold text-zinc-200 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00] disabled:opacity-50">
                    {exportingId === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c6ff00]" aria-hidden="true" /> : <Download className="h-3.5 w-3.5 text-[#c6ff00]" aria-hidden="true" />}
                    CSV
                  </button>
                  {confirmId === job.id ? (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => handleConfirmDelete(job.id)} className="rounded-xl border border-[#ff3b6b]/55 bg-[#ff3b6b]/20 px-2.5 py-2 text-xs font-bold text-[#ffd1dc] hover:bg-[#ff3b6b]/30">{t.confirmDel}</button>
                      <button type="button" onClick={() => setConfirmId(null)} className="rounded-xl border border-white/15 px-2.5 py-2 text-xs font-medium text-zinc-300 hover:text-white">{t.cancelBtn}</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(job.id)} aria-label={`Delete job ${job.id}`} className="rounded-xl border border-transparent p-2 text-zinc-400 transition hover:border-[#ff3b6b]/35 hover:bg-[#ff3b6b]/10 hover:text-[#ff3b6b]">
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
