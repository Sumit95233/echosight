import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Sparkles } from 'lucide-react';
import KeywordChart from '../components/KeywordChart';
import KpiCards from '../components/KpiCards';
import ReviewsTable from '../components/ReviewsTable';
import ScrapeInput from '../components/ScrapeInput';
import SentimentOrbWidget from '../components/SentimentOrbWidget';
import SentimentPieChart from '../components/SentimentPieChart';
import SentimentTrendChart from '../components/SentimentTrendChart';

function LoadingSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading sentiment report">
      <div className="signal-card h-56" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="signal-card h-32 p-4">
            <div className="h-3 w-20 rounded bg-white/10" />
            <div className="mt-5 h-8 w-20 rounded bg-white/10" />
            <div className="mt-5 h-1.5 w-full rounded bg-white/5" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="signal-card h-[410px] lg:col-span-8" />
        <div className="signal-card h-[410px] lg:col-span-4" />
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
  onAnalyzeProduct,
  onAnalyzeSocial,
  onAnalyzeText,
  onAnalyzeCsv,
}) {
  const [selectedKeyword, setSelectedKeyword] = useState('');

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
      className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-7 sm:px-6"
    >
      <div className="space-y-2">
        <div className="eyebrow text-[#c6ff00]">// HYBRID SENTIMENT RADAR · V2.0</div>
        <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#fafaf9] sm:text-4xl lg:text-[2.75rem]">
          Read the pulse.{' '}
          <span className="volt-glow-text volt-underline">Own the signal.</span>
        </h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          Decode reviews, social streams, and raw feedback with a hybrid NLTK VADER + TF-IDF
          Logistic Regression engine inside a real-time 3D telemetry console.
        </p>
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
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-4 py-3 text-sm text-[#ffd1dc]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff3b6b]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="signal-hero reticle flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#c6ff00]/40 bg-[#c6ff00]/10 text-[#c6ff00]">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#fafaf9]">Awaiting first transmission</h2>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Select a preset above, paste a product URL, track a hashtag, or drop a CSV to generate a full polarity report.
          </p>
        </section>
      )}

      {!loading && data && (
        <div className="space-y-6">
          <SentimentOrbWidget data={data} />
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
