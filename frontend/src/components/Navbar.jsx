import { motion } from 'framer-motion';
import { Download, Loader2, LogOut, RefreshCw } from 'lucide-react';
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
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-5">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className="flex items-center gap-2.5 text-left transition hover:opacity-85"
          >
            <BrandMark size="sm" />
            <span className="hidden text-sm font-semibold tracking-tight text-[#FAFAFA] sm:inline">
              EchoSight
            </span>
          </button>

          <nav aria-label="Primary navigation" className="flex h-14 items-center gap-1">
            {[
              { id: 'dashboard', label: t.navHome },
              { id: 'history', label: t.navSaved },
            ].map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative flex h-full items-center px-2.5 text-[13px] font-medium transition sm:px-3 ${
                    active ? 'text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#FAFAFA]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="hidden items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111113] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] sm:inline-flex"
            aria-label={apiOnline ? t.apiLive : t.apiOffline}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                apiOnline === null
                  ? 'bg-[#F59E0B]'
                  : apiOnline
                    ? 'bg-[#10B981]'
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
            className="hidden items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111113] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] transition hover:border-white/[0.18] hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
          >
            {retraining ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
            )}
            <span className="tabular-nums">Model {accuracyPct}</span>
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              className="btn-secondary inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-xs sm:px-3"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{t.exportBtn}</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-1.5 pl-1">
              <div
                title={user.email}
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.12] bg-[#18181B] text-[11px] font-medium text-[#FAFAFA]"
              >
                {initials || 'U'}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title={t.logout}
                aria-label={t.logout}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A1A1AA] transition hover:bg-white/[0.06] hover:text-[#FAFAFA]"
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
