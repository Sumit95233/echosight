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
      <div className="echo-card h-56" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="echo-card h-32 p-4">
            <div className="h-3 w-24 rounded bg-slate-700/60" />
            <div className="mt-5 h-8 w-20 rounded bg-slate-700/70" />
            <div className="mt-5 h-2 w-full rounded bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="echo-card h-[390px] lg:col-span-8" />
        <div className="echo-card h-[390px] lg:col-span-4" />
      </div>
      <div className="echo-card h-64" />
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
      className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
          Decode emotional tone across{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
            reviews &amp; social chatter
          </span>
        </h1>
        <p className="text-sm text-slate-400">
          Hybrid NLTK VADER (45%) + scikit-learn TF-IDF Logistic Regression (55%) with
          live 3D polarity telemetry and SQLite session storage.
        </p>
      </div>

      <ScrapeInput
        loading={loading}
        statusText={statusText}
        onAnalyzeProduct={(url, maxItems) => {
          setSelectedKeyword('');
          onAnalyzeProduct(url, maxItems);
        }}
        onAnalyzeSocial={(query, platform, maxItems) => {
          setSelectedKeyword('');
          onAnalyzeSocial(query, platform, maxItems);
        }}
        onAnalyzeText={(title, texts) => {
          setSelectedKeyword('');
          onAnalyzeText(title, texts);
        }}
        onAnalyzeCsv={(file) => {
          setSelectedKeyword('');
          onAnalyzeCsv(file);
        }}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="echo-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/25 to-cyan-500/25 text-cyan-300 ring-1 ring-indigo-400/35">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-100">Ready for your first analysis</h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Paste a product URL, track a Reddit or X hashtag, upload a CSV, or click a
            quick-try preset above to launch a full EchoSight sentiment report.
          </p>
        </section>
      )}

      {!loading && data && (
        <div className="space-y-5">
          {/* Interactive 3D Sentiment Orb Hero */}
          <SentimentOrbWidget data={data} />

          {/* Row 1: 5 Tilt KPI Cards */}
          <KpiCards kpis={data.kpis} scrapeMode={data.scrape_mode} />

          {/* Row 2: 12-Col Charts (8 cols Trend + 4 cols Donut/Emotion) */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <SentimentTrendChart trends={data.trends} />
            </div>
            <div className="lg:col-span-4">
              <SentimentPieChart
                kpis={data.kpis}
                emotionBreakdown={data.emotion_breakdown}
              />
            </div>
          </section>

          {/* Row 3: Keyword Drivers */}
          <KeywordChart
            sourceLabel={data.source_label}
            positiveKeywords={data.top_positive_keywords}
            negativeKeywords={data.top_negative_keywords}
            activeKeyword={selectedKeyword}
            onKeywordClick={handleKeywordClick}
          />

          {/* Row 4: Interactive Reviews Table */}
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
