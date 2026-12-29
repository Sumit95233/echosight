import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Sparkles, X } from 'lucide-react';
import KeywordChart from '../components/KeywordChart';
import KpiCards from '../components/KpiCards';
import ReviewsTable from '../components/ReviewsTable';
import ScrapeInput from '../components/ScrapeInput';
import SentimentOrbWidget from '../components/SentimentOrbWidget';
import SentimentPieChart from '../components/SentimentPieChart';
import SentimentTrendChart from '../components/SentimentTrendChart';
import { useLanguage } from '../context/LanguageContext';

function LoadingSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading report">
      <div className="signal-card h-52" />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="signal-card h-32 p-4">
            <div className="h-3 w-20 rounded bg-white/10" />
            <div className="mt-5 h-8 w-20 rounded bg-white/10" />
            <div className="mt-5 h-1.5 w-full rounded bg-white/5" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="signal-card h-[400px] lg:col-span-8" />
        <div className="signal-card h-[400px] lg:col-span-4" />
      </div>
      <div className="signal-card h-64" />
    </div>
  );
}

export default function Dashboard({
  data,
  loading,
  statusText,
  error,
  onNotify,
  onAnalyzeProduct,
  onAnalyzeSocial,
  onAnalyzeText,
  onAnalyzeCsv,
}) {
  const { t } = useLanguage();
  const [selectedKeyword, setSelectedKeyword] = useState('');
  const [showGuide, setShowGuide] = useState(() => {
    try { return window.localStorage.getItem('echosight_hide_guide') !== '1'; } catch { return true; }
  });
  const resultsRef = useRef(null);
  const lastJobRef = useRef(data?.job_id || null);

  useEffect(() => {
    if (data?.job_id && lastJobRef.current && data.job_id !== lastJobRef.current) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (data?.job_id) lastJobRef.current = data.job_id;
  }, [data?.job_id]);

  const dismissGuide = () => {
    setShowGuide(false);
    try { window.localStorage.setItem('echosight_hide_guide', '1'); } catch {}
  };

  const handleKeywordClick = (kw) => {
    setSelectedKeyword((prev) =>
      prev && kw && prev.toLowerCase() === kw.toLowerCase() ? '' : kw
    );
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="space-y-2">
        <div className="eyebrow text-[#c6ff00]">// {t.dashTag}</div>
        <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#fafaf9] sm:text-4xl lg:text-[2.6rem]">
          {t.dashTitle1}{' '}
          <span className="volt-glow-text volt-underline">{t.dashTitle2}</span>
        </h1>
        <p className="max-w-2xl text-sm text-zinc-300">{t.dashSub}</p>
      </div>

      {showGuide && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c6ff00]/25 bg-[#c6ff00]/[0.06] px-4 py-3 text-xs font-semibold text-zinc-100">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span className="text-[#c6ff00]">{t.guideStep1}</span>
            <span className="text-zinc-500">→</span>
            <span className="text-zinc-100">{t.guideStep2}</span>
            <span className="text-zinc-500">→</span>
            <span className="text-[#22f295]">{t.guideStep3}</span>
          </div>
          <button
            type="button"
            onClick={dismissGuide}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] font-bold text-zinc-200 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00]"
          >
            {t.guideHide}
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      <ScrapeInput
        loading={loading}
        statusText={statusText}
        onAnalyzeProduct={(url, maxItems) => { setSelectedKeyword(''); onAnalyzeProduct(url, maxItems); }}
        onAnalyzeSocial={(query, platform, maxItems) => { setSelectedKeyword(''); onAnalyzeSocial(query, platform, maxItems); }}
        onAnalyzeText={(title, texts) => { setSelectedKeyword(''); onAnalyzeText(title, texts); }}
        onAnalyzeCsv={(file) => { setSelectedKeyword(''); onAnalyzeCsv(file); }}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-4 py-3 text-sm text-[#ffd1dc]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff3b6b]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="signal-hero reticle flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c6ff00]/40 bg-[#c6ff00]/10 text-[#c6ff00]">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#fafaf9]">Ready to check your first topic!</h2>
          <p className="mt-1.5 max-w-md text-sm text-zinc-400">
            Click any one-click example above (like iPhone 16 Pro or #AIJobs) to see instant charts and results.
          </p>
        </section>
      )}

      {!loading && data && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-5">
          <SentimentOrbWidget data={data} onNotify={onNotify} />
          <KpiCards kpis={data.kpis} scrapeMode={data.scrape_mode} />

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <SentimentTrendChart trends={data.trends} />
            </div>
            <div className="lg:col-span-4">
              <SentimentPieChart kpis={data.kpis} emotionBreakdown={data.emotion_breakdown} />
            </div>
          </section>

          <KeywordChart
            sourceLabel={data.source_label}
            positiveKeywords={data.top_positive_keywords}
            negativeKeywords={data.top_negative_keywords}
            activeKeyword={selectedKeyword}
            onKeywordClick={handleKeywordClick}
          />

          <ReviewsTable
            items={data.items}
            externalKeyword={selectedKeyword}
            onClearKeyword={() => setSelectedKeyword('')}
          />
        </div>
      )}
    </motion.main>
  );
}
