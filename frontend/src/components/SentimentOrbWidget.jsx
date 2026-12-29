import { motion } from 'framer-motion';
import { Cpu, Radio } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import Scene3D from './Scene3D';

const MODE_META = {
  live: {
    label: 'LIVE FEED',
    cls: 'border-[#22f295]/40 bg-[#22f295]/10 text-[#22f295]',
  },
  fallback_demo: {
    label: 'DEMO STREAM',
    cls: 'border-[#fbbf24]/40 bg-[#fbbf24]/10 text-[#fbbf24]',
  },
  direct: {
    label: 'DIRECT PAYLOAD',
    cls: 'border-[#c6ff00]/40 bg-[#c6ff00]/10 text-[#c6ff00]',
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
      ? 'BULLISH / POSITIVE'
      : net >= 8
        ? 'LEANING POSITIVE'
        : net <= -25
          ? 'CRITICAL / NEGATIVE'
          : net <= -8
            ? 'LEANING NEGATIVE'
            : 'EQUILIBRIUM';

  const toneColor =
    net >= 8 ? 'text-[#22f295]' : net <= -8 ? 'text-[#ff3b6b]' : 'text-[#fbbf24]';

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="signal-hero reticle overflow-hidden p-5 sm:p-7"
    >
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-[#c6ff00]">02 // Active Pulse</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${badge.cls}`}
            >
              <Radio className="h-3 w-3" aria-hidden="true" />
              {badge.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-300">
              <Cpu className="h-3 w-3 text-[#c6ff00]" aria-hidden="true" />
              55% TF-IDF · 45% VADER
            </span>
          </div>

          <div>
            <h2 className="break-all font-display text-xl font-extrabold tracking-tight text-[#fafaf9] sm:text-2xl">
              {data.source_label}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-4 sm:flex sm:flex-wrap sm:items-end sm:gap-9">
            <div>
              <div className="eyebrow mb-1">Net Signal</div>
              <div className={`font-mono text-4xl font-bold leading-none ${toneColor}`}>
                <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
              </div>
            </div>
            <div>
              <div className="eyebrow mb-1">Polarity State</div>
              <div className="font-mono text-sm font-bold tracking-wide text-[#fafaf9]">
                {toneText}
              </div>
            </div>
            <div>
              <div className="eyebrow mb-1">Primary Emotion</div>
              <div className="font-mono text-sm font-bold uppercase tracking-wide text-[#c6ff00]">
                {dominantEmotion}
              </div>
            </div>
          </div>

          <p className="font-mono text-[11px] text-zinc-500">
            ID:{String(data.job_id).slice(0, 8).toUpperCase()} ·{' '}
            {data.created_at ? new Date(data.created_at).toLocaleString() : 'JUST NOW'}
          </p>
        </div>

        <div className="relative h-52 w-full sm:h-56 lg:col-span-5">
          <Scene3D sentimentScore={net} variant="orb" className="h-full w-full" />
        </div>
      </div>
    </motion.section>
  );
}
