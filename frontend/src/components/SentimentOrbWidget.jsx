import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Radio } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';
import SentimentGlobe3D from './SentimentGlobe3D';
import TiltCard from './TiltCard';

export default function SentimentOrbWidget({ data, onNotify }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const k = data.kpis || {};
  const net = Number(k.net_sentiment_score ?? 0);
  const avgCompound = Number(k.avg_compound ?? 0);
  const badgeMap = {
    live: { label: t.modeLive, cls: 'text-[#2DD4A0] border-[#2DD4A0]/35 bg-[#2DD4A0]/12' },
    fallback_demo: { label: t.modeDemo, cls: 'text-[#F5D799] border-[#E8B86D]/35 bg-[#E8B86D]/12' },
    direct: { label: t.modeDirect, cls: 'text-[#FAF6F0] border-[#FAF6F0]/20 bg-white/[0.06]' },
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

  const toneColor =
    net >= 8 ? 'text-[#2DD4A0]' : net <= -8 ? 'text-[#F43F5E]' : 'text-[#F5D799]';
  const glowColor =
    net >= 8 ? 'rgba(45, 212, 160, 0.5)' : net <= -8 ? 'rgba(244, 63, 94, 0.5)' : 'rgba(232, 184, 109, 0.55)';

  const handleCopySummary = async () => {
    const summary = [
      `EchoSight Report: ${formatSourceLabel(data.source_label)}`,
      `Signal: ${verdict} (Net Sentiment Score: ${net > 0 ? '+' : ''}${net})`,
      `Total: ${k.total_items} | Positive: ${k.positive_pct}% (${k.positive_count}) | Neutral: ${k.neutral_pct}% (${k.neutral_count}) | Negative: ${k.negative_pct}% (${k.negative_count})`,
      `Dominant Emotion: ${dominantEmotion} | Avg Compound: ${avgCompound.toFixed(2)}`,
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <TiltCard maxTilt={2} glowColor={glowColor} innerSheen="rgba(232, 184, 109, 0.05)" className="p-5 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="solaris-eyebrow">{t.activeTag}</span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}>
                <Radio className="h-3 w-3" aria-hidden="true" />
                {badge.label}
              </span>
            </div>

            <div>
              <p title={data.source_label} className="truncate text-sm font-medium text-[#A8A095]">
                {formatSourceLabel(data.source_label)}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-4">
                <h2 className={`font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${toneColor}`}>
                  {verdict}
                </h2>
                <span className={`font-mono text-2xl font-bold sm:text-3xl ${toneColor}`}>
                  <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[#E8B86D]/15 pt-4">
              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#A8A095]">{t.avgCompoundLabel}</div>
                <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#FAF6F0]">
                  {avgCompound > 0 ? '+' : ''}{avgCompound.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#A8A095]">{t.topEmotionLabel}</div>
                <div className="mt-0.5 text-base font-semibold text-[#F5D799]">{dominantEmotion}</div>
              </div>
              <button
                type="button"
                onClick={handleCopySummary}
                className="btn-titanium inline-flex h-8 items-center gap-1.5 px-3 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#2DD4A0]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />}
                {copied ? t.copiedCreds : t.copySummary}
              </button>
            </div>
          </div>

          <div className="relative h-52 w-full sm:h-56 lg:col-span-5">
            <SentimentGlobe3D
              positiveRatio={Math.max(1, Number(k.positive_count || 0))}
              neutralRatio={Math.max(1, Number(k.neutral_count || 0))}
              negativeRatio={Math.max(1, Number(k.negative_count || 0))}
              compact
              className="h-full w-full"
            />
          </div>
        </div>
      </TiltCard>
    </motion.section>
  );
}
