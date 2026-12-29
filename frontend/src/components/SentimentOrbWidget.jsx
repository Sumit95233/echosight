import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Radio } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';
import SentimentGlobe3D from './SentimentGlobe3D';

export default function SentimentOrbWidget({ data, onNotify }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const k = data.kpis || {};
  const net = Number(k.net_sentiment_score ?? 0);
  const avgCompound = Number(k.avg_compound ?? 0);
  const badgeMap = {
    live: { label: t.modeLive, cls: 'text-[#2DD4A0] border-[#2DD4A0]/35 bg-[#2DD4A0]/[0.12]' },
    fallback_demo: { label: t.modeDemo, cls: 'text-[#F5D799] border-[#E8B86D]/35 bg-[#E8B86D]/[0.12]' },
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

  const miniEq = [
    { h: Math.max(24, Number(k.positive_pct || 40)), c: '#2DD4A0', d: 0 },
    { h: Math.max(32, Number(k.positive_pct || 40) * 0.8 + 18), c: '#2DD4A0', d: 0.16 },
    { h: Math.max(22, Number(k.neutral_pct || 25) + 18), c: '#E8B86D', d: 0.3 },
    { h: Math.max(28, Number(k.neutral_pct || 25) + 32), c: '#F5D799', d: 0.12 },
    { h: Math.max(20, Number(k.negative_pct || 20) + 16), c: '#F43F5E', d: 0.24 },
  ];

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
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="gold-beam-frame shadow-[0_24px_64px_-24px_rgba(0,0,0,0.9)]"
    >
      <div className="relative z-10 overflow-hidden rounded-[1.14rem] bg-[#110E0B]">
        {/* Full-bleed live 3D GLSL liquid-gold acoustic wave reactive to report ratio */}
        <div className="pointer-events-none absolute inset-0 z-0 opacity-85">
          <SentimentGlobe3D
            positiveRatio={Math.max(1, Number(k.positive_count || 0))}
            neutralRatio={Math.max(1, Number(k.neutral_count || 0))}
            negativeRatio={Math.max(1, Number(k.negative_count || 0))}
            compact
            className="h-full w-full"
          />
        </div>

        {/* Smooth horizontal scrim for razor-sharp left text contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#0B0A09]/95 via-[#0B0A09]/[0.76] to-transparent"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-7 lg:flex-row lg:items-end">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="solaris-eyebrow">{t.activeTag}</span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}>
                <Radio className="h-3 w-3" aria-hidden="true" />
                {badge.label}
              </span>
            </div>

            <div>
              <p title={data.source_label} className="truncate text-sm font-medium text-[#D6CFC5]">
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

            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-1">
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
                className="btn-titanium inline-flex h-8 items-center gap-1.5 px-3 text-xs backdrop-blur-md"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#2DD4A0]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />}
                {copied ? t.copiedCreds : t.copySummary}
              </button>
            </div>
          </div>

          {/* Right live acoustic polarity equalizer readout */}
          <div className="flex shrink-0 items-end gap-2 self-start rounded-xl border border-[#E8B86D]/20 bg-[#0B0A09]/70 px-4 py-3 backdrop-blur-md lg:self-auto">
            <div className="flex h-10 items-end gap-1.5" aria-hidden="true">
              {miniEq.map((b, i) => (
                <span
                  key={i}
                  className="eq-bar w-2 rounded-full"
                  style={{ height: `${Math.min(100, b.h)}%`, backgroundColor: b.c, animationDelay: `${b.d}s` }}
                />
              ))}
            </div>
            <div className="pl-2 font-mono text-[10px] leading-tight text-[#A8A095]">
              <div className="font-semibold text-[#F5D799]">3D Wave</div>
              <div>Live Ratio</div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
