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

const SOURCE_ICON = {
  product_url: Globe,
  social_query: Radar,
  raw_text: MessageSquareText,
  csv_upload: FileSpreadsheet,
};

export default function History({
  jobs,
  loading,
  error,
  onRefresh,
  onOpenJob,
  onExportCsv,
  exportingId,
  onDeleteJob,
}) {
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (job) =>
        job.source_label.toLowerCase().includes(q) ||
        job.source_type.toLowerCase().includes(q) ||
        (job.scrape_mode || '').toLowerCase().includes(q)
    );
  }, [jobs, query]);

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-50">
            Analysis History
          </h1>
          <p className="text-sm text-slate-400">
            Private to your account — reopen, export CSV, or delete saved runs
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-400/20 bg-[#0f172a] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          )}
          Refresh
        </button>
      </div>

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Filter history runs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by URL, topic, filename, or source..."
          className="echo-input w-full py-2.5 pl-10 pr-4 text-sm"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="echo-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-slate-100">No saved jobs yet</h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-400">
            Run an analysis on the Dashboard and EchoSight will automatically save it here.
          </p>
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
            const netColor =
              net >= 10
                ? 'text-emerald-400'
                : net <= -10
                  ? 'text-rose-400'
                  : 'text-amber-400';

            return (
              <motion.article
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.25 }}
                className="echo-card flex flex-wrap items-center justify-between gap-4 p-4 transition hover:border-slate-400/30 sm:p-5"
              >
                <div className="flex min-w-[240px] flex-1 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-cyan-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="break-all text-sm font-bold text-slate-100 sm:text-base">
                      {job.source_label}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="rounded-full border border-slate-500/25 bg-slate-800/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                        {job.source_type.replace('_', ' ')}
                      </span>
                      <span className="font-mono tabular-nums">{job.total_items} items</span>
                      <span className={`font-mono font-bold tabular-nums ${netColor}`}>
                        Score {net > 0 ? '+' : ''}
                        {net}
                      </span>
                      <span>
                        {job.created_at ? new Date(job.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1.5 sm:w-48">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      style={{ width: `${posPct}%` }}
                      className="bg-emerald-500"
                      title={`Positive ${posPct}%`}
                    />
                    <div
                      style={{ width: `${neuPct}%` }}
                      className="bg-amber-400"
                      title={`Neutral ${neuPct}%`}
                    />
                    <div
                      style={{ width: `${negPct}%` }}
                      className="bg-rose-500"
                      title={`Negative ${negPct}%`}
                    />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] tabular-nums">
                    <span className="text-emerald-400">{posPct}% Pos</span>
                    <span className="text-amber-400">{neuPct}% Neu</span>
                    <span className="text-rose-400">{negPct}% Neg</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenJob(job.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:brightness-110"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={exportingId === job.id}
                    onClick={() => onExportCsv(job.id, job.source_label)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/20 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 disabled:opacity-50"
                    title="Export CSV"
                  >
                    {exportingId === job.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    )}
                    CSV
                  </button>

                  {confirmId === job.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(job.id)}
                        className="rounded-xl border border-rose-500/50 bg-rose-500/20 px-2.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="rounded-xl border border-slate-500/30 px-2.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(job.id)}
                      aria-label={`Delete job ${job.id}`}
                      className="rounded-xl border border-transparent p-2 text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                    >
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
