import { motion } from 'framer-motion';
import {
  Activity,
  Clock,
  Download,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  onTabChange,
  apiOnline,
  modelMetrics,
  activeJobId,
  activeJobLabel,
  onExportCsv,
  exporting,
  onRetrain,
  retraining,
  user,
  onLogout,
}) {
  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '—';
  const initials = (user?.full_name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/15 bg-[#080c15]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-extrabold leading-tight tracking-tight text-slate-50">
              EchoSight
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Sentiment Intelligence
            </div>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-xl border border-slate-400/15 bg-[#0f172a]/90 p-1"
        >
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'history', label: 'History', icon: Clock },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative z-10 inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 shadow-md shadow-indigo-500/25"
                  />
                )}
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-400/15 bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === null
                  ? 'bg-amber-400'
                  : apiOnline
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                    : 'bg-rose-500'
              }`}
            />
            <span className="hidden sm:inline">
              {apiOnline === null ? 'Connecting' : apiOnline ? 'API Online' : 'API Offline'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRetrain}
            disabled={retraining || !apiOnline}
            title="Click to retrain & hot-reload hybrid ML classifier"
            className="hidden items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 md:inline-flex"
          >
            {retraining ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="font-mono tabular-nums">ML: {accuracyPct} Acc</span>
            {!retraining && <RefreshCw className="h-3 w-3 opacity-60" aria-hidden="true" />}
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/20 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:bg-slate-800 disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-2 rounded-full border border-slate-400/20 bg-[#0f172a] py-1 pl-1 pr-2">
              <div
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 text-[11px] font-extrabold text-white"
              >
                {initials || 'U'}
              </div>
              <div className="hidden leading-tight xl:block">
                <div className="max-w-[110px] truncate text-xs font-bold text-slate-100">
                  {user.full_name}
                </div>
                {user.role === 'demo' && (
                  <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                    Demo Sandbox
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center justify-center rounded-full p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
