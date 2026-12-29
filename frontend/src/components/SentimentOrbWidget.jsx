import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';

export default function SentimentOrbWidget({ data, onNotify }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const net = Number(data.kpis?.net_sentiment_score ?? 0);
  const avgCompound = Number(data.kpis?.avg_compound ?? 0);
  const badgeMap = {
    live: { label: t.modeLive, dot: 'bg-[#10B981]', cls: 'text-[#10B981] border-[#10B981]/25 bg-[#10B981]/10' },
    fallback_demo: { label: t.modeDemo, dot: 'bg-[#F59E0B]', cls: 'text-[#F59E0B] border-[#F59E0B]/25 bg-[#F59E0B]/10' },
    direct: { label: t.modeDirect, dot: 'bg-[#A1A1AA]', cls: 'text-[#FAFAFA] border-white/[0.12] bg-white/[0.04]' },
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
    net >= 8 ? 'text-[#10B981]' : net <= -8 ? 'text-[#F43F5E]' : 'text-[#F59E0B]';

  const handleCopySummary = async () => {
    const k = data.kpis || {};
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="saas-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="saas-label">{t.activeTag}</span>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>
        </div>
        <h2
          title={data.source_label}
          className="truncate text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl"
        >
          {formatSourceLabel(data.source_label)}
        </h2>
        <p className="text-[13px] text-[#A1A1AA]">
          {t.verdictLabel}: <span className={`font-medium ${toneColor}`}>{verdict}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/[0.08] pt-4 lg:border-t-0 lg:pt-0">
        <div>
          <div className="text-[11px] font-medium text-[#A1A1AA]">{t.netScoreLabel}</div>
          <div className={`text-2xl font-semibold tracking-tight tabular-nums ${toneColor}`}>
            <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#A1A1AA]">{t.avgCompoundLabel}</div>
          <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
            {avgCompound > 0 ? '+' : ''}
            {avgCompound.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#A1A1AA]">{t.topEmotionLabel}</div>
          <div className="text-sm font-medium text-[#FAFAFA]">{dominantEmotion}</div>
        </div>
        <button
          type="button"
          onClick={handleCopySummary}
          className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />}
          {copied ? t.copiedCreds : t.copySummary}
        </button>
      </div>
    </motion.section>
  );
}
