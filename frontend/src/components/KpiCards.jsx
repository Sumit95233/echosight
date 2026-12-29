import { motion } from 'framer-motion';
import { Layers, Minus, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AnimatedNumber from './AnimatedNumber';
import TiltCard from './TiltCard';

const itemVariant = {
  hidden: { opacity: 0, y: 12 },
  show: (idx) => ({ opacity: 1, y: 0, transition: { delay: idx * 0.045, duration: 0.3, ease: 'easeOut' } }),
};

export default function KpiCards({ kpis, scrapeMode }) {
  const { t } = useLanguage();
  if (!kpis) return null;

  const badgeMap = {
    live: { label: t.modeLive, classes: 'bg-[#34d399]/14 text-[#6ee7b7] border-[#34d399]/35' },
    fallback_demo: { label: t.modeDemo, classes: 'bg-[#fbbf24]/14 text-[#fde68a] border-[#fbbf24]/35' },
    direct: { label: t.modeDirect, classes: 'bg-[#a78bfa]/16 text-[#ddd6fe] border-[#a78bfa]/35' },
  };
  const badge = badgeMap[scrapeMode] || badgeMap.direct;
  const net = Number(kpis.net_sentiment_score ?? 0);
  const netPositive = net >= 10;
  const netNegative = net <= -10;
  const netColor = netPositive ? 'text-[#6ee7b7]' : netNegative ? 'text-[#fda4af]' : 'text-[#fde68a]';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section aria-label={t.kpiHeader} className="space-y-3">
      <div className="eyebrow-soft text-[#ddd6fe]">{t.kpiHeader}</div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="glass-panel h-full p-4 transition hover:border-white/[0.22]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">{t.kpiTotal}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.06] text-[#c4b5fd]">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2.5 font-mono text-3xl font-bold tabular-nums text-white">
              <AnimatedNumber value={kpis.total_items} />
            </div>
            <div className="mt-3">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.classes}`}>
                {badge.label}
              </span>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="glass-panel h-full p-4 transition hover:border-[#34d399]/35">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#6ee7b7]">{t.kpiPos}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#34d399]/25 bg-[#34d399]/12 text-[#34d399]">
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-[#6ee7b7]">
                <AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.positive_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#5eead4] shadow-[0_0_12px_rgba(52,211,153,0.45)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.positive_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="glass-panel h-full p-4 transition hover:border-[#fbbf24]/35">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#fde68a]">{t.kpiNeu}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#fbbf24]/25 bg-[#fbbf24]/12 text-[#fbbf24]">
                <Minus className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-[#fde68a]">
                <AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.neutral_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#fde68a] shadow-[0_0_12px_rgba(251,191,36,0.4)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="glass-panel h-full p-4 transition hover:border-[#fb7185]/35">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#fda4af]">{t.kpiNeg}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#fb7185]/25 bg-[#fb7185]/12 text-[#fb7185]">
                <ThumbsDown className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-[#fda4af]">
                <AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">({kpis.negative_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#e11d48] to-[#fda4af] shadow-[0_0_12px_rgba(251,113,133,0.45)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.negative_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="glass-panel h-full p-4 transition hover:border-[#a78bfa]/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">{t.kpiScore}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.06] ${netColor}`}>
                <NetIcon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className={`mt-2.5 font-mono text-3xl font-bold tabular-nums ${netColor}`}>
              <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
            </div>
            <div className="mt-3 text-[11px] font-medium text-slate-400">{t.kpiScoreRange}</div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
