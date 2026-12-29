import { motion } from 'framer-motion';
import { Clock, Download, LayoutDashboard, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import BrandMark from './BrandMark';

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
  const { t } = useLanguage();
  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '—';
  const initials = (user?.full_name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#030712]/72 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex shrink-0 items-center gap-2.5 text-left transition hover:opacity-90"
        >
          <BrandMark size="sm" />
          <div className="hidden sm:block">
            <div className="font-display text-sm font-bold leading-tight tracking-tight text-white">
              EchoSight
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#67E8F9]">
              {t.brandSub}
            </div>
          </div>
        </button>

        {/* Sliding layoutId glowing pill indicator */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 backdrop-blur-md"
        >
          {[
            { id: 'dashboard', label: t.navHome, icon: LayoutDashboard },
            { id: 'history', label: t.navSaved, icon: Clock },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-4 ${
                  active ? 'text-[#030712]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-glow-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#10B981] to-[#06B6D4] shadow-[0_0_20px_-2px_rgba(6,182,212,0.75)]"
                  />
                )}
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] font-medium text-slate-300 md:inline-flex">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === null
                  ? 'bg-[#F59E0B]'
                  : apiOnline
                    ? 'status-pulse bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                    : 'bg-[#F43F5E]'
              }`}
            />
            <span>{apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}</span>
          </div>

          <button
            type="button"
            onClick={onRetrain}
            disabled={retraining || !apiOnline}
            title={t.retrainTitle}
            className="hidden items-center gap-1.5 rounded-full border border-[#06B6D4]/25 bg-[#06B6D4]/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#67E8F9] transition hover:border-[#06B6D4]/55 hover:bg-[#06B6D4]/20 disabled:cursor-not-allowed disabled:opacity-45 lg:inline-flex"
          >
            {retraining ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
            )}
            <span className="tabular-nums">ML {accuracyPct}</span>
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              className="btn-cyber-secondary inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-xs sm:px-3"
              aria-label={t.exportBtn}
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#06B6D4]" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{t.exportBtn}</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] py-1 pl-1 pr-1.5">
              <div
                title={user.email}
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#06B6D4]/35 bg-[#06B6D4]/15 font-mono text-[10px] font-bold text-[#67E8F9]"
              >
                {initials || 'U'}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title={t.logout}
                aria-label={t.logout}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-[#F43F5E]/15 hover:text-[#F43F5E]"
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
