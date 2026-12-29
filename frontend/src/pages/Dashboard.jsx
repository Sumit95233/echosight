import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, BarChart3, Sparkles } from 'lucide-react';
import BuyerVerdictCard from '../components/BuyerVerdictCard';
import KeywordChart from '../components/KeywordChart';
import KpiCards from '../components/KpiCards';
import ReviewsTable from '../components/ReviewsTable';
import ScannerBar from '../components/ScannerBar';
import ScrapeInput from '../components/ScrapeInput';
import SentimentOrbWidget from '../components/SentimentOrbWidget';
import SentimentPieChart from '../components/SentimentPieChart';
import SentimentTrendChart from '../components/SentimentTrendChart';
import { useLanguage } from '../context/LanguageContext';

function LoadingSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading analysis">
      <ScannerBar active />
      <div className="grid animate-pulse grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="solaris-glass h-28 p-4">
            <div className="h-3 w-20 rounded bg-white/[0.08]" />
            <div className="mt-4 h-7 w-16 rounded bg-white/[0.08]" />
            <div className="mt-4 h-1.5 w-full rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
      <div className="grid animate-pulse grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="solaris-glass h-[400px] lg:col-span-8" />
        <div className="solaris-glass h-[400px] lg:col-span-4" />
      </div>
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
  const resultsRef = useRef(null);
  const lastJobRef = useRef(data?.job_id || null);

  useEffect(() => {
    if (data?.job_id && lastJobRef.current && data.job_id !== lastJobRef.current) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (data?.job_id) lastJobRef.current = data.job_id;
  }, [data?.job_id]);

  const handleKeywordClick = (kw) => {
    setSelectedKeyword((prev) =>
      prev && kw && prev.toLowerCase() === kw.toLowerCase() ? '' : kw
    );
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/10 px-3 py-1">
            <Sparkles className="h-3 w-3 text-[#E8B86D]" aria-hidden="true" />
            <span className="solaris-eyebrow">{t.dashTag}</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAF6F0] sm:text-4xl">
            {t.dashTitle1}
          </h1>
          <p className="max-w-2xl text-sm text-[#D6CFC5]">{t.dashSub}</p>
        </div>

        {data?.kpis && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E8B86D]/20 bg-[#12100E]/75 px-4 py-2.5 font-mono text-xs backdrop-blur-xl">
            <span className="text-[#2DD4A0] tabular-nums">{data.kpis.positive_pct}% Pos</span>
            <span className="text-[#E8B86D]/35">|</span>
            <span className="text-[#F5D799] tabular-nums">{data.kpis.neutral_pct}% Neu</span>
            <span className="text-[#E8B86D]/35">|</span>
            <span className="text-[#F43F5E] tabular-nums">{data.kpis.negative_pct}% Neg</span>
          </div>
        )}
      </div>

      <ScrapeInput
        loading={loading}
        statusText={statusText}
        onAnalyzeProduct={(url, maxItems) => { setSelectedKeyword(''); onAnalyzeProduct(url, maxItems); }}
        onAnalyzeSocial={(query, platform, maxItems) => { setSelectedKeyword(''); onAnalyzeSocial(query, platform, maxItems); }}
        onAnalyzeText={(title, texts) => { setSelectedKeyword(''); onAnalyzeText(title, texts); }}
        onAnalyzeCsv={(file) => { setSelectedKeyword(''); onAnalyzeCsv(file); }}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-4 py-3 text-sm text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="solaris-glass flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E8B86D]/30 bg-[#E8B86D]/10 text-[#F5D799]">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#FAF6F0]">Ready for Signal Ingestion</h2>
          <p className="mt-1.5 max-w-md text-sm text-[#A8A095]">
            Select a preset or submit a product URL, social query, text batch, or CSV file above to generate sentiment insights, trend charts, and keyword drivers.
          </p>
        </section>
      )}

      {!loading && data && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-5">
          <SentimentOrbWidget data={data} onNotify={onNotify} />
          <BuyerVerdictCard recommendation={data.recommendation} sourceType={data.source_type} />
          <KpiCards kpis={data.kpis} scrapeMode={data.scrape_mode} requestedItems={data.requested_items} />

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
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
