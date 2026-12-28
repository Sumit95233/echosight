import { motion } from 'framer-motion';
import { Cpu, Radio } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import Scene3D from './Scene3D';

const MODE_META = {
  live: {
    label: 'Live Scrape',
    cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
  },
  fallback_demo: {
    label: 'Demo Fallback',
    cls: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  },
  direct: {
    label: 'Direct Input',
    cls: 'border-indigo-400/35 bg-indigo-500/10 text-indigo-200',
  },
};

export default function SentimentOrbWidget({ data }) {
  if (!data) return null;

  const net = Number(data.kpis?.net_sentiment_score ?? 0);
  const badge = MODE_META[data.scrape_mode] || MODE_META.direct;

  const emotions = data.emotion_breakdown || {};
  const dominantEmotion =
    Object.entries(emotions).sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] || 'Neutral';

  const toneText =
    net >= 25
      ? 'Strongly Positive'
      : net >= 8
        ? 'Leaning Positive'
        : net <= -25
          ? 'Strongly Negative'
          : net <= -8
            ? 'Leaning Negative'
            : 'Balanced / Neutral';

  const toneColor =
    net >= 8 ? 'text-emerald-400' : net <= -8 ? 'text-rose-400' : 'text-amber-400';

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="echo-glass-strong relative overflow-hidden p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${badge.cls}`}
            >
              <Radio className="h-3 w-3" aria-hidden="true" />
              {badge.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-400/20 bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              <Cpu className="h-3 w-3 text-cyan-400" aria-hidden="true" />
              55% TF-IDF · 45% VADER
            </span>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              Active Sentiment Report
            </p>
            <h2 className="mt-1 break-all text-lg font-extrabold tracking-tight text-slate-50 sm:text-xl">
              {data.source_label}
            </h2>
          </div>

          <div className="flex flex-wrap items-baseline gap-6 pt-1">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Net Signal
              </div>
              <div className={`font-mono text-3xl font-extrabold ${toneColor}`}>
                <AnimatedNumber
                  value={net}
                  decimals={1}
                  prefix={net > 0 ? '+' : ''}
                />
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Pulse Reading
              </div>
              <div className="text-base font-bold text-slate-100">{toneText}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Dominant Emotion
              </div>
              <div className="text-base font-bold text-cyan-300">{dominantEmotion}</div>
            </div>
          </div>

          <p className="font-mono text-[11px] text-slate-400">
            Job #{String(data.job_id).slice(0, 8)} ·{' '}
            {data.created_at ? new Date(data.created_at).toLocaleString() : 'Just now'}
          </p>
        </div>

        <div className="relative h-48 w-full sm:h-52 lg:col-span-5">
          <Scene3D sentimentScore={net} variant="orb" className="h-full w-full" />
        </div>
      </div>
    </motion.section>
  );
}
