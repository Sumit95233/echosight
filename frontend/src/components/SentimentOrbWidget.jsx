import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Info, Radio } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatSourceLabel } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';

export default function SentimentOrbWidget({ data, onNotify }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const k = data.kpis || {};
  const net = Number(k.net_sentiment_score ?? 0);
  const avgCompound = Number(k.avg_compound ?? 0);
  const posPct = Number(k.positive_pct ?? 0);
  const neuPct = Number(k.neutral_pct ?? 0);
  const negPct = Number(k.negative_pct ?? 0);
  const actualCount = Number(k.total_items ?? 0);
  const requestedCount = data.requested_items != null ? Number(data.requested_items) : null;
  const hasShortfall = requestedCount != null && requestedCount > actualCount;
  const noticeText =
    data.notice ||
    (hasShortfall
      ? `Requested ${requestedCount} items, found ${actualCount} available. Analyzed all ${actualCount}.`
      : null);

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

  const handleCopySummary = async () => {
    const rec = data.recommendation;
    const summaryLines = [
      `EchoSight Report: ${formatSourceLabel(data.source_label)}`,
      `Signal: ${verdict} (Net Sentiment Score: ${net > 0 ? '+' : ''}${net})`,
      `Total: ${k.total_items} | Positive: ${posPct}% (${k.positive_count}) | Neutral: ${neuPct}% (${k.neutral_count}) | Negative: ${negPct}% (${k.negative_count})`,
      `Dominant Emotion: ${dominantEmotion} | Avg Compound: ${avgCompound.toFixed(2)}`,
    ];
    if (rec) {
      summaryLines.push(`Opinion: ${rec.action_label} · ${rec.verdict} (${rec.decision_score}/100) — ${rec.headline}`);
      if (rec.advantages?.length) summaryLines.push(`Pros: ${rec.advantages.map((a) => a.title).join(', ')}`);
      if (rec.disadvantages?.length) summaryLines.push(`Cons: ${rec.disadvantages.map((c) => c.title).join(', ')}`);
    }
    const summary = summaryLines.join('\n');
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
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="solaris-glass p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="solaris-eyebrow">{t.activeTag}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}>
              <Radio className="h-3 w-3" aria-hidden="true" />
              {badge.label}
            </span>
          </div>

          <p title={data.source_label} className="truncate text-sm font-medium text-[#D6CFC5]">
            {formatSourceLabel(data.source_label)}
          </p>

          <div className="flex flex-wrap items-baseline gap-3.5">
            <h2 className={`font-display text-2xl font-extrabold tracking-tight sm:text-3xl ${toneColor}`}>
              {verdict}
            </h2>
            <span className={`font-mono text-2xl font-bold ${toneColor}`}>
              <AnimatedNumber value={net} decimals={1} prefix={net > 0 ? '+' : ''} />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/[0.08] pt-4 lg:border-t-0 lg:pt-0">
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

      {/* Crisp full-width proportional sentiment ratio strip */}
      <div className="mt-5 space-y-1.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div style={{ width: `${posPct}%` }} className="bg-[#2DD4A0] transition-all duration-300" />
          <div style={{ width: `${neuPct}%` }} className="bg-[#E8B86D] transition-all duration-300" />
          <div style={{ width: `${negPct}%` }} className="bg-[#F43F5E] transition-all duration-300" />
        </div>
        <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] tabular-nums">
          <span className="text-[#2DD4A0]">Positive {posPct.toFixed(1)}% ({k.positive_count})</span>
          <span className="text-[#F5D799]">Neutral {neuPct.toFixed(1)}% ({k.neutral_count})</span>
          <span className="text-[#F43F5E]">Negative {negPct.toFixed(1)}% ({k.negative_count})</span>
        </div>
      </div>

      {noticeText && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E8B86D]/30 bg-[#E8B86D]/[0.08] px-3 py-2 text-xs text-[#F5D799]"
        >
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#E8B86D]" aria-hidden="true" />
            <span>{noticeText}</span>
          </div>
          {hasShortfall && (
            <span className="rounded-md border border-[#E8B86D]/35 bg-[#090807]/60 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#F5D799]">
              {actualCount} / {requestedCount}
            </span>
          )}
        </div>
      )}
    </motion.section>
  );
}
