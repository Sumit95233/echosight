import { motion } from 'framer-motion';
import { Clock, Download, LayoutDashboard, Loader2, LogOut, RefreshCw, Scale } from 'lucide-react';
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
    <header className="sticky top-0 z-40 border-b border-[#E8B86D]/[0.14] bg-[#0B0A09]/[0.82] backdrop-blur-2xl">
      <div className="hairline-gold h-[2px] w-full" aria-hidden="true" />
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-8">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className="flex shrink-0 items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <BrandMark size="sm" />
            <div className="hidden sm:block">
              <div className="font-display text-sm font-bold leading-tight tracking-tight text-[#FAF6F0]">
                EchoSight
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#E8B86D]">
                Solaris Edition
              </div>
            </div>
          </button>

          {/* Sleek executive gold underline navigation */}
          <nav aria-label="Primary navigation" className="flex h-14 items-center gap-1 sm:gap-2">
            {[
              { id: 'dashboard', label: t.navHome, icon: LayoutDashboard },
              { id: 'compare', label: t.navCompare, icon: Scale },
              { id: 'history', label: t.navSaved, icon: Clock },
            ].map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative flex h-full shrink-0 items-center gap-1 px-2 text-[11px] font-semibold transition sm:gap-1.5 sm:px-3.5 sm:text-[13px] ${
                    active ? 'text-[#F5D799]' : 'text-[#A8A095] hover:text-[#FAF6F0]'
                  }`}
                >
                  <Icon className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="solaris-nav-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#C87D32] via-[#F5D799] to-[#C87D32] "
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#FAF6F0]/[0.09] bg-[#12100E] px-2.5 py-1 font-mono text-[10px] font-medium text-[#A8A095] md:inline-flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                apiOnline === null
                  ? 'bg-[#E8B86D]'
                  : apiOnline
                    ? 'bg-[#2DD4A0]'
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
            className="hidden items-center gap-1.5 rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F5D799] transition hover:border-[#E8B86D]/60 hover:bg-[#E8B86D]/[0.18] disabled:cursor-not-allowed disabled:opacity-45 lg:inline-flex"
          >
            {retraining ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3 w-3" aria-hidden="true" />}
            <span className="tabular-nums">ML {accuracyPct}</span>
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              aria-label={t.exportBtn}
              className="btn-titanium inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-xs sm:px-3"
            >
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E8B86D]" aria-hidden="true" /> : <Download className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />}
              <span className="hidden sm:inline">{t.exportBtn}</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/[0.1] bg-[#12100E] py-1 pl-1 pr-1.5">
              <div
                title={user.email}
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8B86D]/40 bg-[#E8B86D]/15 font-mono text-[10px] font-bold text-[#F5D799]"
              >
                {initials || 'U'}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title={t.logout}
                aria-label={t.logout}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#A8A095] transition hover:bg-[#F43F5E]/15 hover:text-[#F43F5E]"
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
