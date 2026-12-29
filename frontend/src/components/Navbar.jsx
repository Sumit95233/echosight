import { motion } from 'framer-motion';
import {
  Clock,
  Download,
  Globe,
  Home,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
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
  const { lang, toggleLang, t } = useLanguage();
  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '—';
  const initials = (user?.full_name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07080d]/55 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90"
        >
          <BrandMark size="md" />
          <div>
            <div className="text-[15px] font-bold leading-tight tracking-[-0.02em] text-white">
              EchoSight
            </div>
            <div className="text-[10px] font-medium tracking-[0.04em] text-slate-400">
              {t.brandSub}
            </div>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-full border border-white/[0.11] bg-white/[0.045] p-1 backdrop-blur-xl"
        >
          {[
            { id: 'dashboard', label: t.navHome, icon: Home },
            { id: 'history', label: t.navSaved, icon: Clock },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-[13px] ${
                  active ? 'text-[#090b12]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-b from-white to-[#e6ebf5] shadow-[0_6px_20px_-6px_rgba(255,255,255,0.45)]"
                  />
                )}
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language between English and Hinglish"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md transition hover:border-[#c4b5fd]/50 hover:bg-white/[0.09] hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
            {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === null
                  ? 'bg-[#fbbf24]'
                  : apiOnline
                    ? 'live-pulse bg-[#34d399] shadow-[0_0_10px_rgba(52,211,153,0.85)]'
                    : 'bg-[#fb7185]'
              }`}
            />
            <span className="hidden sm:inline">
              {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
            </span>
          </div>

          <button
            type="button"
            onClick={onRetrain}
            disabled={retraining || !apiOnline}
            title={t.retrainTitle}
            className="hidden items-center gap-1.5 rounded-full border border-[#a78bfa]/30 bg-[#a78bfa]/[0.1] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#ddd6fe] transition hover:border-[#c4b5fd]/55 hover:bg-[#a78bfa]/20 disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
          >
            {retraining ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3 w-3 text-[#f9a8d4]" aria-hidden="true" />
            )}
            <span className="tabular-nums">AI {accuracyPct}</span>
            {!retraining && <RefreshCw className="h-3 w-3 opacity-65" aria-hidden="true" />}
          </button>

          {activeJobId && (
            <button
              type="button"
              onClick={() => onExportCsv(activeJobId, activeJobLabel)}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-[#5eead4]/50 hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5eead4]" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[#5eead4]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{t.exportBtn}</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-1.5 rounded-full border border-white/[0.11] bg-white/[0.045] py-1 pl-1 pr-1.5 backdrop-blur-md">
              <div
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#a78bfa]/35 via-[#f472b6]/30 to-[#5eead4]/25 text-[11px] font-bold text-white ring-1 ring-white/20"
              >
                {initials || 'U'}
              </div>
              <div className="hidden leading-tight xl:block">
                <div className="max-w-[110px] truncate text-xs font-semibold text-white">
                  {user.full_name}
                </div>
                {user.role === 'demo' && (
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-[#5eead4]">
                    {t.demoBadge}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title={t.logout}
                aria-label={t.logout}
                className="inline-flex items-center justify-center rounded-full p-1.5 text-slate-400 transition hover:bg-[#fb7185]/15 hover:text-[#fb7185]"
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
