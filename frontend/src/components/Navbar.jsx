import { motion } from 'framer-motion';
import {
  Activity,
  Clock,
  Download,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Zap,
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
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060608]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c6ff00]/45 bg-[#c6ff00] text-[#09090b] shadow-[0_0_24px_rgba(198,255,0,0.28)]">
            <Activity className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <div>
            <div className="font-display text-base font-extrabold leading-tight tracking-tight text-[#fafaf9]">
              ECHOSIGHT
            </div>
            <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-[#c6ff00]">
              Signal Lab // v2
            </div>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0d0d11]/95 p-1"
        >
          {[
            { id: 'dashboard', label: 'Command', icon: LayoutDashboard },
            { id: 'history', label: 'Archive', icon: Clock },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition sm:text-sm ${
                  active ? 'text-[#09090b]' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[#c6ff00] shadow-[0_0_20px_rgba(198,255,0,0.35)]"
                  />
                )}
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0d0d11] px-3 py-1.5 font-mono text-[11px] font-semibold text-zinc-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === null
                  ? 'bg-[#fbbf24]'
                  : apiOnline
                    ? 'beacon-dot bg-[#22f295] shadow-[0_0_10px_rgba(34,242,149,0.9)]'
                    : 'bg-[#ff3b6b]'
              }`}
            />
            <span className="hidden sm:inline">
              {apiOnline === null ? 'SYNCING' : apiOnline ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRetrain}
            disabled={retraining || !apiOnline}
            title="Click to retrain & hot-reload hybrid ML classifier"
            className="hidden items-center gap-1.5 rounded-full border border-[#c6ff00]/30 bg-[#c6ff00]/[0.08] px-3 py-1.5 font-mono text-[11px] font-bold text-[#c6ff00] transition hover:border-[#c6ff00]/60 hover:bg-[#c6ff00]/15 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex"
          >
            {retraining ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Zap className="h-3 w-3" aria-hidden="true" />
            )}
            <span className="tabular-nums">ACC {accuracyPct}</span>
            {!retraining && <RefreshCw className="h-3 w-3 opacity-60" aria-hidden="true" />}
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#131319] px-3.5 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00] disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c6ff00]" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[#c6ff00]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Export</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#0d0d11] py-1 pl-1 pr-2">
              <div
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#c6ff00]/40 bg-[#1a1a22] font-mono text-[11px] font-bold text-[#c6ff00]"
              >
                {initials || 'U'}
              </div>
              <div className="hidden leading-tight xl:block">
                <div className="max-w-[110px] truncate text-xs font-bold text-zinc-100">
                  {user.full_name}
                </div>
                {user.role === 'demo' && (
                  <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#22f295]">
                    Sandbox
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center justify-center rounded-full p-1.5 text-zinc-400 transition hover:bg-[#ff3b6b]/15 hover:text-[#ff3b6b]"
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
