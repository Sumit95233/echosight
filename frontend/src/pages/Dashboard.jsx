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
      <div className="glass-panel h-52" />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="glass-panel h-32 p-4">
            <div className="h-3 w-20 rounded bg-white/10" />
            <div className="mt-5 h-8 w-20 rounded bg-white/10" />
            <div className="mt-5 h-1.5 w-full rounded bg-white/5" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-panel h-[400px] lg:col-span-8" />
        <div className="glass-panel h-[400px] lg:col-span-4" />
      </div>
      <div className="glass-panel h-64" />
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
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 backdrop-blur-md">
          <Sparkles className="h-3 w-3 text-[#f9a8d4]" aria-hidden="true" />
          <span className="eyebrow-soft text-[#e2e8f0]">{t.dashTag}</span>
        </div>
        <h1 className="text-3xl font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-4xl lg:text-[3rem]">
          {t.dashTitle1}{' '}
          <span className="aurora-serif-text text-[1.15em] font-normal tracking-[-0.01em]">
            {t.dashTitle2}
          </span>
        </h1>
        <p className="max-w-2xl text-sm text-slate-300 sm:text-[15px]">{t.dashSub}</p>
      </div>

      {showGuide && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-white/[0.045] px-4 py-3 text-xs font-medium text-slate-200 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="font-semibold text-[#ddd6fe]">{t.guideStep1}</span>
            <span className="hidden text-slate-500 sm:inline" aria-hidden="true">→</span>
            <span className="font-semibold text-white">{t.guideStep2}</span>
            <span className="hidden text-slate-500 sm:inline" aria-hidden="true">→</span>
            <span className="font-semibold text-[#6ee7b7]">{t.guideStep3}</span>
          </div>
          <button
            type="button"
            onClick={dismissGuide}
            className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-slate-100 transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.12]"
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
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-4 py-3 text-sm text-rose-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#fb7185]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="glass-panel flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c4b5fd]/35 bg-[#a78bfa]/15 text-[#ddd6fe]">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-white">Ready to check your first topic!</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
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
