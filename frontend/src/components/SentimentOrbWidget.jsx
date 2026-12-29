import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Radio } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';
import Scene3D from './Scene3D';

export default function SentimentOrbWidget({ data, onNotify }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const net = Number(data.kpis?.net_sentiment_score ?? 0);
  const badgeMap = {
    live: { label: t.modeLive, cls: 'border-[#22f295]/40 bg-[#22f295]/10 text-[#22f295]' },
    fallback_demo: { label: t.modeDemo, cls: 'border-[#fbbf24]/40 bg-[#fbbf24]/10 text-[#fbbf24]' },
    direct: { label: t.modeDirect, cls: 'border-[#c6ff00]/40 bg-[#c6ff00]/10 text-[#c6ff00]' },
  };
  const badge = badgeMap[data.scrape_mode] || badgeMap.direct;

  const emotions = data.emotion_breakdown || {};
  const rawEmotion =
    Object.entries(emotions).sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] || 'Neutral';
  const dominantEmotion = t.emotionMap[rawEmotion] || rawEmotion;

  const verdict =
    net >= 25
      ? t.verdictBullish
      : net >= 8
        ? t.verdictLeaningPos
        : net <= -25
          ? t.verdictCritical
          : net <= -8
            ? t.verdictLeaningNeg
            : t.verdictNeutral;

  const toneColor = net >= 8 ? 'text-[#22f295]' : net <= -8 ? 'text-[#ff3b6b]' : 'text-[#fbbf24]';

  const handleCopySummary = async () => {
    const k = data.kpis || {};
    const summary = [
      `EchoSight Report: ${formatSourceLabel(data.source_label)}`,
      `Overall Mood: ${verdict} (Score: ${net > 0 ? '+' : ''}${net})`,
      `Total Checked: ${k.total_items} | Happy: ${k.positive_pct}% (${k.positive_count}) | Okay: ${k.neutral_pct}% (${k.neutral_count}) | Unhappy: ${k.negative_pct}% (${k.negative_count})`,
      `Main Feeling: ${dominantEmotion}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      onNotify?.({ type: 'success', text: t.summaryCopied });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted browsers.
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: 'easeOut' }}
      className="signal-hero reticle overflow-hidden p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-[#c6ff00]">{t.activeTag}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${badge.cls}`}>
              <Radio className="h-3 w-3" aria-hidden="true" />
              {badge.label}
            </span>
          </div>

          <div>
            <p title={data.source_label} className="truncate text-sm font-semibold text-zinc-300">{formatSourceLabel(data.source_label)}</p>
            <h2 className={`mt-1 font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl ${toneColor}`}>
              {verdict}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-3.5 sm:flex sm:flex-wrap sm:items-end sm:gap-8">
            <div>
              <div className="eyebrow mb-1">{t.netScoreLabel}</div>
              <div className={`font-mono text-3xl font-bold leading-none ${toneColor}`}>
                <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
              </div>
            </div>
            <div>
              <div className="eyebrow mb-1">{t.topEmotionLabel}</div>
              <div className="text-base font-bold text-[#c6ff00]">{dominantEmotion}</div>
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-bold text-zinc-100 transition hover:border-[#c6ff00]/60 hover:text-[#c6ff00]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#22f295]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 text-[#c6ff00]" aria-hidden="true" />}
              {copied ? t.copiedCreds : t.copySummary}
            </button>
          </div>
        </div>

        <div className="relative h-44 w-full sm:h-48 lg:col-span-5">
          <Scene3D sentimentScore={net} variant="orb" className="h-full w-full" />
        </div>
      </div>
    </motion.section>
  );
}
