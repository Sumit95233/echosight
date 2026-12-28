import { Activity, Clock, Download, LayoutDashboard, Sparkles } from 'lucide-react';
import { getExportCsvUrl } from '../services/api';

export default function Navbar({
  activeTab,
  onTabChange,
  apiOnline,
  modelMetrics,
  activeJobId,
}) {
  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '—';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/15 bg-[#090d16]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold leading-tight tracking-tight text-slate-50">
              EchoSight
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Sentiment Intelligence
            </div>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-xl border border-slate-400/15 bg-[#111827] p-1"
        >
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onTabChange('history')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
            }`}
          >
            <Clock className="h-4 w-4" />
            History
          </button>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-400/15 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === null
                  ? 'bg-amber-400'
                  : apiOnline
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                    : 'bg-rose-500'
              }`}
            />
            <span>
              {apiOnline === null ? 'Connecting' : apiOnline ? 'API Online' : 'API Offline'}
            </span>
          </div>

          <div
            className="hidden items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 sm:inline-flex"
            title={modelMetrics?.model_type || 'Hybrid NLTK VADER + TF-IDF LogisticRegression'}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="font-mono tabular-nums">ML Model: {accuracyPct} Acc</span>
          </div>

          {activeJobId && (
            <a
              href={getExportCsvUrl(activeJobId)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/20 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-cyan-400" />
              Export CSV
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
