import { motion } from 'framer-motion';
import { Layers, Minus, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AnimatedNumber from './AnimatedNumber';
import TiltCard from './TiltCard';

const itemVariant = {
  hidden: { opacity: 0, y: 14 },
  show: (idx) => ({
    opacity: 1,
    y: 0,
    transition: { delay: idx * 0.05, duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function KpiCards({ kpis, scrapeMode }) {
  const { t } = useLanguage();
  if (!kpis) return null;

  const badgeMap = {
    live: { label: t.modeLive, cls: 'text-[#10B981] border-[#10B981]/35 bg-[#10B981]/12' },
    fallback_demo: { label: t.modeDemo, cls: 'text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/12' },
    direct: { label: t.modeDirect, cls: 'text-[#67E8F9] border-[#06B6D4]/35 bg-[#06B6D4]/12' },
  };
  const badge = badgeMap[scrapeMode] || badgeMap.direct;
  const net = Number(kpis.net_sentiment_score ?? 0);
  const netPositive = net >= 10;
  const netNegative = net <= -10;
  const netColor = netPositive ? 'text-[#10B981]' : netNegative ? 'text-[#F43F5E]' : 'text-[#06B6D4]';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section aria-label={t.kpiHeader} className="space-y-3">
      <div className="cyber-eyebrow">{t.kpiHeader}</div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(6, 182, 212, 0.55)" innerSheen="rgba(6, 182, 212, 0.08)" className="h-full p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">{t.kpiTotal}</span>
                <Layers className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-3xl font-bold text-white">
                <AnimatedNumber value={kpis.total_items} />
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(16, 185, 129, 0.6)" innerSheen="rgba(16, 185, 129, 0.09)" className="h-full p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#6EE7B7]">{t.kpiPos}</span>
                <ThumbsUp className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#10B981]">
                  <AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" />
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.positive_count})</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#34D399] shadow-[0_0_12px_rgba(16,185,129,0.65)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.positive_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(6, 182, 212, 0.6)" innerSheen="rgba(6, 182, 212, 0.09)" className="h-full p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#67E8F9]">{t.kpiNeu}</span>
                <Minus className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#06B6D4]">
                  <AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" />
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.neutral_count})</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] to-[#67E8F9] shadow-[0_0_12px_rgba(6,182,212,0.65)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(244, 63, 94, 0.6)" innerSheen="rgba(244, 63, 94, 0.09)" className="h-full p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#FDA4AF]">{t.kpiNeg}</span>
                <ThumbsDown className="h-4 w-4 text-[#F43F5E]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#F43F5E]">
                  <AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" />
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.negative_count})</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#E11D48] to-[#FB7185] shadow-[0_0_12px_rgba(244,63,94,0.65)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.negative_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(245, 158, 11, 0.55)" innerSheen="rgba(6, 182, 212, 0.07)" className="h-full p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">{t.kpiScore}</span>
                <NetIcon className={`h-4 w-4 ${netColor}`} aria-hidden="true" />
              </div>
              <div className={`mt-2.5 text-3xl font-bold ${netColor}`}>
                <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
              </div>
              <div className="mt-3 font-mono text-[10px] text-slate-400">{t.kpiScoreRange}</div>
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
