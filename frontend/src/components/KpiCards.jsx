import { motion } from 'framer-motion';
import { Layers, Minus, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AnimatedNumber from './AnimatedNumber';

const itemVariant = {
  hidden: { opacity: 0, y: 6 },
  show: (idx) => ({ opacity: 1, y: 0, transition: { delay: idx * 0.03, duration: 0.16, ease: 'easeOut' } }),
};

export default function KpiCards({ kpis, scrapeMode }) {
  const { t } = useLanguage();
  if (!kpis) return null;

  const badgeMap = {
    live: { label: t.modeLive, cls: 'text-[#10B981] border-[#10B981]/25 bg-[#10B981]/10' },
    fallback_demo: { label: t.modeDemo, cls: 'text-[#F59E0B] border-[#F59E0B]/25 bg-[#F59E0B]/10' },
    direct: { label: t.modeDirect, cls: 'text-[#A1A1AA] border-white/[0.12] bg-white/[0.04]' },
  };
  const badge = badgeMap[scrapeMode] || badgeMap.direct;
  const net = Number(kpis.net_sentiment_score ?? 0);
  const netPositive = net >= 10;
  const netNegative = net <= -10;
  const netColor = netPositive ? 'text-[#10B981]' : netNegative ? 'text-[#F43F5E]' : 'text-[#F59E0B]';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section aria-label={t.kpiHeader} className="space-y-2.5">
      <div className="saas-label">{t.kpiHeader}</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show" className="saas-card-interactive flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#A1A1AA]">{t.kpiTotal}</span>
            <Layers className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
            <AnimatedNumber value={kpis.total_items} />
          </div>
          <div className="mt-3">
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
        </motion.div>

        <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show" className="saas-card-interactive flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#A1A1AA]">{t.kpiPos}</span>
            <ThumbsUp className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
              <AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" />
            </span>
            <span className="text-xs tabular-nums text-[#A1A1AA]">({kpis.positive_count})</span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-[#10B981] transition-all duration-300" style={{ width: `${Math.min(100, kpis.positive_pct)}%` }} />
          </div>
        </motion.div>

        <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show" className="saas-card-interactive flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#A1A1AA]">{t.kpiNeu}</span>
            <Minus className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
              <AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" />
            </span>
            <span className="text-xs tabular-nums text-[#A1A1AA]">({kpis.neutral_count})</span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-[#F59E0B] transition-all duration-300" style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }} />
          </div>
        </motion.div>

        <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show" className="saas-card-interactive flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#A1A1AA]">{t.kpiNeg}</span>
            <ThumbsDown className="h-4 w-4 text-[#F43F5E]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
              <AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" />
            </span>
            <span className="text-xs tabular-nums text-[#A1A1AA]">({kpis.negative_count})</span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-[#F43F5E] transition-all duration-300" style={{ width: `${Math.min(100, kpis.negative_pct)}%` }} />
          </div>
        </motion.div>

        <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show" className="saas-card-interactive flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#A1A1AA]">{t.kpiScore}</span>
            <NetIcon className={`h-4 w-4 ${netColor}`} aria-hidden="true" />
          </div>
          <div className={`mt-2.5 text-2xl font-semibold tracking-tight tabular-nums ${netColor}`}>
            <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
          </div>
          <div className="mt-3 text-[11px] tabular-nums text-[#A1A1AA]">{t.kpiScoreRange}</div>
        </motion.div>
      </div>
    </section>
  );
}
