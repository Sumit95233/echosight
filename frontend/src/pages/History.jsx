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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="mx-auto w-full max-w-[1360px] flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">{t.histTitle}</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">{t.histSub}</p>
        </div>
        <button type="button" onClick={onRefresh} disabled={loading} className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          {t.histSync}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" aria-hidden="true" />
          <input type="search" aria-label={t.histSearch} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.histSearch} className="saas-input h-9 w-full pl-9 pr-3 text-sm" />
        </div>
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111113] p-0.5">
          {TYPE_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                typeFilter === id
                  ? 'bg-[#27272A] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="saas-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#09090B] text-[#A1A1AA]">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-[#FAFAFA]">{t.histEmptyTitle}</h2>
          <p className="mt-1 max-w-sm text-sm text-[#A1A1AA]">{t.histEmptySub}</p>
          <button type="button" onClick={onGoHome} className="btn-primary mt-5 inline-flex h-9 items-center gap-1.5 px-4 text-xs">
            {t.histGoHome}
          </button>
        </section>
      ) : (
        <div className="saas-card divide-y divide-white/[0.08] overflow-hidden">
          {filtered.map((job, idx) => {
            const Icon = SOURCE_ICON[job.source_type] || Clock;
            const total = Math.max(1, job.total_items || 0);
            const posPct = Math.round((job.positive_count / total) * 100);
            const neuPct = Math.round((job.neutral_count / total) * 100);
            const negPct = Math.max(0, 100 - posPct - neuPct);
            const net = Number(job.net_sentiment_score ?? 0);
            const netColor = net >= 10 ? 'text-[#10B981]' : net <= -10 ? 'text-[#F43F5E]' : 'text-[#F59E0B]';

            return (
              <motion.article
                key={job.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(idx * 0.025, 0.15), duration: 0.16 }}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex min-w-[240px] flex-1 items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#09090B] text-[#A1A1AA]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 title={job.source_label} className="truncate text-sm font-medium text-[#FAFAFA]">{formatSourceLabel(job.source_label)}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs tabular-nums text-[#A1A1AA]">
                      <span>{job.total_items} items</span>
                      <span>·</span>
                      <span className={`font-medium ${netColor}`}>Net {net > 0 ? '+' : ''}{net}</span>
                      <span>·</span>
                      <span>{job.created_at ? new Date(job.created_at).toLocaleString() : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1.5 sm:w-48">
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div style={{ width: `${posPct}%` }} className="bg-[#10B981]" />
                    <div style={{ width: `${neuPct}%` }} className="bg-[#F59E0B]" />
                    <div style={{ width: `${negPct}%` }} className="bg-[#F43F5E]" />
                  </div>
                  <div className="flex justify-between text-[11px] tabular-nums">
                    <span className="text-[#10B981]">{posPct}% Pos</span>
                    <span className="text-[#F59E0B]">{neuPct}% Neu</span>
                    <span className="text-[#F43F5E]">{negPct}% Neg</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => onOpenJob(job.id)} className="btn-primary inline-flex h-8 items-center gap-1 px-3 text-xs">
                    {t.openBtn} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={exportingId === job.id} onClick={() => onExportCsv(job.id, job.source_label)} className="btn-secondary inline-flex h-8 items-center gap-1.5 px-2.5 text-xs">
                    {exportingId === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
                    CSV
                  </button>
                  {confirmId === job.id ? (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => handleConfirmDelete(job.id)} className="h-8 rounded-md border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2.5 text-xs font-medium text-rose-200 hover:bg-[#F43F5E]/25">{t.confirmDel}</button>
                      <button type="button" onClick={() => setConfirmId(null)} className="btn-secondary h-8 px-2.5 text-xs">{t.cancelBtn}</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(job.id)} aria-label={`Delete job ${job.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition hover:bg-[#F43F5E]/10 hover:text-[#F43F5E]">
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
