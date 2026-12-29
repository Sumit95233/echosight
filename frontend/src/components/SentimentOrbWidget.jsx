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
    live: {
      label: t.modeLive,
      cls: 'border-[#34d399]/35 bg-[#34d399]/12 text-[#6ee7b7]',
    },
    fallback_demo: {
      label: t.modeDemo,
      cls: 'border-[#fbbf24]/35 bg-[#fbbf24]/12 text-[#fde68a]',
    },
    direct: {
      label: t.modeDirect,
      cls: 'border-[#a78bfa]/35 bg-[#a78bfa]/14 text-[#ddd6fe]',
    },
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
    net >= 8 ? 'text-[#6ee7b7]' : net <= -8 ? 'text-[#fda4af]' : 'text-[#fde68a]';
  const glowTint =
    net >= 8
      ? 'radial-gradient(circle at 75% 50%, rgba(52,211,153,0.16), transparent 58%)'
      : net <= -8
        ? 'radial-gradient(circle at 75% 50%, rgba(251,113,133,0.16), transparent 58%)'
        : 'radial-gradient(circle at 75% 50%, rgba(167,139,250,0.18), transparent 58%)';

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
      transition={{ duration: 0.4, ease: 'easeOut' }}
      style={{ backgroundImage: glowTint }}
      className="glass-panel relative overflow-hidden p-6 sm:p-7"
    >
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="eyebrow-soft text-[#ddd6fe]">{t.activeTag}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
            >
              <Radio className="h-3 w-3" aria-hidden="true" />
              {badge.label}
            </span>
          </div>

          <div>
            <p
              title={data.source_label}
              className="truncate text-sm font-medium text-slate-300 sm:text-[15px]"
            >
              {formatSourceLabel(data.source_label)}
            </p>
            <h2
              className={`mt-1 font-serif text-4xl font-normal italic leading-[1.06] tracking-[-0.01em] sm:text-5xl ${toneColor}`}
            >
              {verdict}
            </h2>
          </div>

          <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-white/[0.09] pt-4">
            <div>
              <div className="eyebrow-soft mb-1">{t.netScoreLabel}</div>
              <div className={`font-mono text-3xl font-bold leading-none tabular-nums ${toneColor}`}>
                <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
              </div>
            </div>
            <div>
              <div className="eyebrow-soft mb-1">{t.topEmotionLabel}</div>
              <div className="text-base font-semibold text-white">{dominantEmotion}</div>
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.07] px-4 py-2 text-xs font-semibold text-slate-100 backdrop-blur-md transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.12] hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
              )}
              {copied ? t.copiedCreds : t.copySummary}
            </button>
          </div>
        </div>

        {/* Borderless floating 3D liquid glass orb */}
        <div className="relative -my-2 h-48 w-full sm:h-52 lg:col-span-5">
          <Scene3D sentimentScore={net} variant="orb" className="h-full w-full" />
        </div>
      </div>
    </motion.section>
  );
}
