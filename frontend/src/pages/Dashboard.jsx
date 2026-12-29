import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, BarChart3 } from 'lucide-react';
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
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading analysis">
      <div className="saas-card h-24" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="saas-card h-28 p-4">
            <div className="h-3 w-20 rounded bg-white/[0.08]" />
            <div className="mt-4 h-7 w-16 rounded bg-white/[0.08]" />
            <div className="mt-4 h-1 w-full rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="saas-card h-[400px] lg:col-span-8" />
        <div className="saas-card h-[400px] lg:col-span-4" />
      </div>
      <div className="saas-card h-64" />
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="mx-auto w-full max-w-[1360px] flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">
          {t.dashTitle1}
        </h1>
        <p className="max-w-2xl text-sm text-[#A1A1AA]">{t.dashSub}</p>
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
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="saas-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#09090B] text-[#A1A1AA]">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA]">No active report</h2>
          <p className="mt-1 max-w-md text-sm text-[#A1A1AA]">
            Run a product URL, social query, text batch, or CSV upload above to generate analytics.
          </p>
        </section>
      )}

      {!loading && data && (
        <div ref={resultsRef} className="scroll-mt-16 space-y-5">
          <SentimentOrbWidget data={data} onNotify={onNotify} />
          <KpiCards kpis={data.kpis} scrapeMode={data.scrape_mode} />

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
