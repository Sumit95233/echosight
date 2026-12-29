import { motion } from 'framer-motion';
import { Layers, Minus, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AnimatedNumber from './AnimatedNumber';
import TiltCard from './TiltCard';

const itemVariant = {
  hidden: { opacity: 0, y: 12 },
  show: (idx) => ({
    opacity: 1,
    y: 0,
    transition: { delay: idx * 0.045, duration: 0.26, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function KpiCards({ kpis, scrapeMode }) {
  const { t } = useLanguage();
  if (!kpis) return null;

  const badgeMap = {
    live: { label: t.modeLive, cls: 'text-[#2DD4A0] border-[#2DD4A0]/35 bg-[#2DD4A0]/[0.12]' },
    fallback_demo: { label: t.modeDemo, cls: 'text-[#F5D799] border-[#E8B86D]/35 bg-[#E8B86D]/[0.12]' },
    direct: { label: t.modeDirect, cls: 'text-[#FAF6F0] border-[#FAF6F0]/20 bg-white/[0.06]' },
  };
  const badge = badgeMap[scrapeMode] || badgeMap.direct;
  const net = Number(kpis.net_sentiment_score ?? 0);
  const netPositive = net >= 10;
  const netNegative = net <= -10;
  const netColor = netPositive ? 'text-[#2DD4A0]' : netNegative ? 'text-[#F43F5E]' : 'text-[#F5D799]';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section aria-label={t.kpiHeader} className="space-y-3">
      <div className="solaris-eyebrow">{t.kpiHeader}</div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(245, 215, 153, 0.55)" innerSheen="rgba(232, 184, 109, 0.07)" className="h-full border-t-2 border-t-[#FAF6F0]/60 p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A8A095]">{t.kpiTotal}</span>
                <Layers className="h-4 w-4 text-[#F5D799]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-3xl font-bold text-[#FAF6F0]">
                <AnimatedNumber value={kpis.total_items} />
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}>{badge.label}</span>
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(45, 212, 160, 0.58)" innerSheen="rgba(45, 212, 160, 0.07)" className="h-full border-t-2 border-t-[#2DD4A0] p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#2DD4A0]">{t.kpiPos}</span>
                <ThumbsUp className="h-4 w-4 text-[#2DD4A0]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#2DD4A0]"><AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" /></span>
                <span className="font-mono text-xs tabular-nums text-[#A8A095]">({kpis.positive_count})</span>
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#2DD4A0] transition-all duration-500" style={{ width: `${Math.min(100, kpis.positive_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(232, 184, 109, 0.6)" innerSheen="rgba(232, 184, 109, 0.08)" className="h-full border-t-2 border-t-[#E8B86D] p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#F5D799]">{t.kpiNeu}</span>
                <Minus className="h-4 w-4 text-[#E8B86D]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#F5D799]"><AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" /></span>
                <span className="font-mono text-xs tabular-nums text-[#A8A095]">({kpis.neutral_count})</span>
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#E8B86D] transition-all duration-500" style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(244, 63, 94, 0.58)" innerSheen="rgba(244, 63, 94, 0.08)" className="h-full border-t-2 border-t-[#F43F5E] p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#FDA4AF]">{t.kpiNeg}</span>
                <ThumbsDown className="h-4 w-4 text-[#F43F5E]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#F43F5E]"><AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" /></span>
                <span className="font-mono text-xs tabular-nums text-[#A8A095]">({kpis.negative_count})</span>
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#F43F5E] transition-all duration-500" style={{ width: `${Math.min(100, kpis.negative_pct)}%` }} />
              </div>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard glowColor="rgba(200, 125, 50, 0.6)" innerSheen="rgba(200, 125, 50, 0.08)" className="h-full border-t-2 border-t-[#C87D32] p-4">
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A8A095]">{t.kpiScore}</span>
                <NetIcon className={`h-4 w-4 ${netColor}`} aria-hidden="true" />
              </div>
              <div className={`mt-2.5 text-3xl font-bold ${netColor}`}>
                <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
              </div>
              <div className="mt-3 font-mono text-[10px] text-[#A8A095]">{t.kpiScoreRange}</div>
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
