import { motion } from 'framer-motion';
import { Layers, Minus, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import TiltCard from './TiltCard';

const MODE_BADGE = {
  live: { label: 'LIVE FEED', classes: 'bg-[#22f295]/15 text-[#22f295] border-[#22f295]/35' },
  fallback_demo: { label: 'DEMO STREAM', classes: 'bg-[#fbbf24]/15 text-[#fbbf24] border-[#fbbf24]/35' },
  direct: { label: 'DIRECT', classes: 'bg-[#c6ff00]/15 text-[#c6ff00] border-[#c6ff00]/35' },
};

const itemVariant = {
  hidden: { opacity: 0, y: 14 },
  show: (idx) => ({
    opacity: 1,
    y: 0,
    transition: { delay: idx * 0.05, duration: 0.32, ease: 'easeOut' },
  }),
};

export default function KpiCards({ kpis, scrapeMode }) {
  if (!kpis) return null;

  const badge = MODE_BADGE[scrapeMode] || MODE_BADGE.direct;
  const net = Number(kpis.net_sentiment_score ?? 0);
  const netPositive = net >= 10;
  const netNegative = net <= -10;
  const netColor = netPositive ? 'text-[#22f295]' : netNegative ? 'text-[#ff3b6b]' : 'text-[#fbbf24]';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section aria-label="Key sentiment metrics" className="space-y-3">
      <div className="eyebrow text-[#c6ff00]">03 // Key Metrics</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="signal-card h-full p-4 transition hover:border-[#c6ff00]/45">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Volume</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#c6ff00]">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-[#fafaf9]">
              <AnimatedNumber value={kpis.total_items} />
            </div>
            <div className="mt-3">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${badge.classes}`}>
                {badge.label}
              </span>
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="signal-card h-full p-4 transition hover:border-[#22f295]/45">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Positive</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22f295]/25 bg-[#22f295]/10 text-[#22f295]">
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[#22f295]">
                <AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">({kpis.positive_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full bg-[#22f295] shadow-[0_0_12px_rgba(34,242,149,0.65)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.positive_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="signal-card h-full p-4 transition hover:border-[#fbbf24]/45">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Neutral</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#fbbf24]/25 bg-[#fbbf24]/10 text-[#fbbf24]">
                <Minus className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[#fbbf24]">
                <AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">({kpis.neutral_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full bg-[#fbbf24] shadow-[0_0_12px_rgba(251,191,36,0.55)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="signal-card h-full p-4 transition hover:border-[#ff3b6b]/45">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Negative</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ff3b6b]/25 bg-[#ff3b6b]/10 text-[#ff3b6b]">
                <ThumbsDown className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[#ff3b6b]">
                <AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">({kpis.negative_count})</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full bg-[#ff3b6b] shadow-[0_0_12px_rgba(255,59,107,0.6)] transition-all duration-500" style={{ width: `${Math.min(100, kpis.negative_pct)}%` }} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show">
          <TiltCard className="signal-card h-full p-4 transition hover:border-[#ff5722]/45">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Net Index</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] ${netColor}`}>
                <NetIcon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className={`mt-3 font-mono text-3xl font-bold ${netColor}`}>
              <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-zinc-400">
              <span>[-100, +100]</span>
              <span className="tabular-nums text-zinc-200">
                AVG {Number(kpis.avg_compound) > 0 ? '+' : ''}{Number(kpis.avg_compound).toFixed(2)}
              </span>
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
