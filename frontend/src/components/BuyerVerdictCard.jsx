import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Quote,
  Scale,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const TONE_STYLES = {
  positive: {
    border: 'border-[#2DD4A0]/35',
    badgeBg: 'bg-[#2DD4A0]/[0.14] border-[#2DD4A0]/45 text-[#2DD4A0]',
    scoreText: 'text-[#2DD4A0]',
    bar: 'bg-[#2DD4A0]',
    accentStrip: 'border-l-[#2DD4A0]',
    icon: CheckCircle2,
  },
  neutral: {
    border: 'border-[#E8B86D]/35',
    badgeBg: 'bg-[#E8B86D]/[0.14] border-[#E8B86D]/45 text-[#F5D799]',
    scoreText: 'text-[#F5D799]',
    bar: 'bg-[#E8B86D]',
    accentStrip: 'border-l-[#E8B86D]',
    icon: Scale,
  },
  negative: {
    border: 'border-[#F43F5E]/40',
    badgeBg: 'bg-[#F43F5E]/[0.14] border-[#F43F5E]/45 text-[#FDA4AF]',
    scoreText: 'text-[#F43F5E]',
    bar: 'bg-[#F43F5E]',
    accentStrip: 'border-l-[#F43F5E]',
    icon: XCircle,
  },
};

export default function BuyerVerdictCard({ recommendation, sourceType = 'product_url' }) {
  const { t } = useLanguage();
  if (!recommendation) return null;

  const isProduct = sourceType === 'product_url';
  const style = TONE_STYLES[recommendation.tone] || TONE_STYLES.neutral;
  const VerdictIcon = style.icon;
  const score = Math.max(0, Math.min(100, Number(recommendation.decision_score ?? 50)));
  const pros = Array.isArray(recommendation.advantages) ? recommendation.advantages : [];
  const cons = Array.isArray(recommendation.disadvantages) ? recommendation.disadvantages : [];
  const bestFor = Array.isArray(recommendation.best_for) ? recommendation.best_for : [];
  const skipIf = Array.isArray(recommendation.skip_if) ? recommendation.skip_if : [];
  const tips = Array.isArray(recommendation.buyer_tips) ? recommendation.buyer_tips : [];

  return (
    <section
      id="buyer-verdict"
      aria-label={isProduct ? t.buyerTitle : t.topicTitle}
      className={`solaris-glass overflow-hidden border ${style.border} p-5 sm:p-6`}
    >
      {/* Top verdict header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-start">
        <div className="min-w-0 max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="solaris-eyebrow">{t.buyerTag}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${style.badgeBg}`}
            >
              <VerdictIcon className="h-3 w-3" aria-hidden="true" />
              {recommendation.action_label} · {recommendation.verdict}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#C7BFB4]">
              <ShieldCheck className="h-3 w-3 text-[#E8B86D]" aria-hidden="true" />
              {recommendation.reliability}
            </span>
            {recommendation.avg_rating != null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/[0.1] px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#F5D799]">
                <Star className="h-3 w-3 fill-[#E8B86D] text-[#E8B86D]" aria-hidden="true" />
                {recommendation.avg_rating.toFixed(1)} / 5
              </span>
            )}
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight text-[#FAF6F0] sm:text-[1.45rem]">
            {recommendation.headline}
          </h2>
          <p className="text-sm leading-relaxed text-[#C7BFB4]">{recommendation.summary}</p>
        </div>

        {/* Decision Score meter */}
        <div className="w-full shrink-0 rounded-xl border border-white/[0.08] bg-[#0A0908]/80 p-3.5 lg:w-52">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#A8A095]">
            <span>{isProduct ? 'Buy Score' : 'Signal Score'}</span>
            <span>/ 100</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className={`font-mono text-3xl font-bold leading-none tabular-nums ${style.scoreText}`}>
              {score}
            </span>
            <span className="text-xs font-medium text-[#A8A095]">{recommendation.verdict}</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${score}%` }} />
          </div>
        </div>
      </div>

      {/* Advantages vs Disadvantages */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Advantages */}
        <div className="rounded-xl border border-[#2DD4A0]/20 bg-[#0B120F]/55 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2DD4A0]/[0.14] text-[#2DD4A0]">
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-sm font-bold text-[#FAF6F0]">{t.prosTitle}</h3>
            </div>
            <span className="font-mono text-[10px] tabular-nums text-[#2DD4A0]">
              {pros.length} key {pros.length === 1 ? 'strength' : 'strengths'}
            </span>
          </div>

          {pros.length === 0 ? (
            <p className="text-xs text-[#A8A095]">No strong recurring advantages stood out in this batch.</p>
          ) : (
            <ul className="space-y-2.5">
              {pros.map((item) => (
                <li
                  key={item.title}
                  className="rounded-lg border border-white/[0.06] border-l-2 border-l-[#2DD4A0] bg-[#0B0A09]/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FAF6F0]">{item.title}</span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#2DD4A0]">
                      {item.mentions} · {item.share_pct}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#B5ADA2]">{item.detail}</p>
                  {item.quote && (
                    <div className="mt-2 flex items-start gap-1.5 rounded bg-white/[0.03] px-2.5 py-1.5 text-[11px] italic text-[#9FE7CE]/90">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#2DD4A0]/70" aria-hidden="true" />
                      <span className="line-clamp-2">&ldquo;{item.quote}&rdquo;</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Disadvantages */}
        <div className="rounded-xl border border-[#F43F5E]/20 bg-[#140B0E]/55 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F43F5E]/[0.14] text-[#F43F5E]">
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-sm font-bold text-[#FAF6F0]">{t.consTitle}</h3>
            </div>
            <span className="font-mono text-[10px] tabular-nums text-[#FDA4AF]">
              {cons.length} key {cons.length === 1 ? 'concern' : 'concerns'}
            </span>
          </div>

          {cons.length === 0 ? (
            <p className="text-xs text-[#A8A095]">No major recurring complaints were detected in this batch.</p>
          ) : (
            <ul className="space-y-2.5">
              {cons.map((item) => (
                <li
                  key={item.title}
                  className="rounded-lg border border-white/[0.06] border-l-2 border-l-[#F43F5E] bg-[#0B0A09]/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FAF6F0]">{item.title}</span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#FDA4AF]">
                      {item.mentions} · {item.share_pct}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#B5ADA2]">{item.detail}</p>
                  {item.quote && (
                    <div className="mt-2 flex items-start gap-1.5 rounded bg-white/[0.03] px-2.5 py-1.5 text-[11px] italic text-[#FECDD3]/90">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#F43F5E]/70" aria-hidden="true" />
                      <span className="line-clamp-2">&ldquo;{item.quote}&rdquo;</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Who should buy vs Skip if */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-white/[0.07] bg-[#0B0A09]/65 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2DD4A0]">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t.bestForTitle}
          </div>
          <ul className="space-y-1.5">
            {bestFor.map((line, i) => (
              <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#D6CFC5]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2DD4A0]" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0B0A09]/65 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FDA4AF]">
            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
            {t.skipIfTitle}
          </div>
          <ul className="space-y-1.5">
            {skipIf.map((line, i) => (
              <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#D6CFC5]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F43F5E]" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Actionable buyer tips */}
      {tips.length > 0 && (
        <div className="mt-3 rounded-xl border border-[#E8B86D]/25 bg-[#E8B86D]/[0.06] px-4 py-3">
          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F5D799]">
            <Lightbulb className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />
            {t.tipsTitle}
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#E7DEC8]">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#E8B86D]" aria-hidden="true" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
