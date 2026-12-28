import { motion } from 'framer-motion';
import {
  Layers,
  Minus,
  ThumbsDown,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import TiltCard from './TiltCard';

const MODE_BADGE = {
  live: { label: 'Live Scrape', classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  fallback_demo: { label: 'Demo Fallback', classes: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  direct: { label: 'Direct Input', classes: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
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
  const netColor = netPositive
    ? 'text-emerald-400'
    : netNegative
      ? 'text-rose-400'
      : 'text-amber-400';
  const NetIcon = netPositive ? TrendingUp : netNegative ? TrendingDown : Minus;

  return (
    <section
      aria-label="Sentiment KPI summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <motion.div custom={0} variants={itemVariant} initial="hidden" animate="show">
        <TiltCard className="echo-card h-full p-4 transition hover:border-cyan-400/35">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Analyzed
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold text-slate-50">
            <AnimatedNumber value={kpis.total_items} />
          </div>
          <div className="mt-3">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
            >
              {badge.label}
            </span>
          </div>
        </TiltCard>
      </motion.div>

      <motion.div custom={1} variants={itemVariant} initial="hidden" animate="show">
        <TiltCard className="echo-card h-full p-4 transition hover:border-emerald-500/35">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Positive Tone
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <ThumbsUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-emerald-400">
              <AnimatedNumber value={kpis.positive_pct} decimals={1} suffix="%" />
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              ({kpis.positive_count})
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.positive_pct)}%` }}
            />
          </div>
        </TiltCard>
      </motion.div>

      <motion.div custom={2} variants={itemVariant} initial="hidden" animate="show">
        <TiltCard className="echo-card h-full p-4 transition hover:border-amber-500/35">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Neutral Tone
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <Minus className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-amber-400">
              <AnimatedNumber value={kpis.neutral_pct} decimals={1} suffix="%" />
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              ({kpis.neutral_count})
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.neutral_pct)}%` }}
            />
          </div>
        </TiltCard>
      </motion.div>

      <motion.div custom={3} variants={itemVariant} initial="hidden" animate="show">
        <TiltCard className="echo-card h-full p-4 transition hover:border-rose-500/35">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Negative Tone
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <ThumbsDown className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-rose-400">
              <AnimatedNumber value={kpis.negative_pct} decimals={1} suffix="%" />
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              ({kpis.negative_count})
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.negative_pct)}%` }}
            />
          </div>
        </TiltCard>
      </motion.div>

      <motion.div custom={4} variants={itemVariant} initial="hidden" animate="show">
        <TiltCard className="echo-card h-full p-4 transition hover:border-indigo-400/35">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Net Score
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 ${netColor}`}
            >
              <NetIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className={`mt-3 font-mono text-3xl font-bold ${netColor}`}>
            <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>-100 to +100</span>
            <span className="font-mono tabular-nums text-slate-300">
              Avg {Number(kpis.avg_compound) > 0 ? '+' : ''}
              {Number(kpis.avg_compound).toFixed(2)}
            </span>
          </div>
        </TiltCard>
      </motion.div>
    </section>
  );
}
