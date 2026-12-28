import { useState } from 'react';
import {
  AlertTriangle,
  Radio,
  Sparkles,
} from 'lucide-react';
import KeywordChart from '../components/KeywordChart';
import KpiCards from '../components/KpiCards';
import ReviewsTable from '../components/ReviewsTable';
import ScrapeInput from '../components/ScrapeInput';
import SentimentPieChart from '../components/SentimentPieChart';
import SentimentTrendChart from '../components/SentimentTrendChart';

const MODE_META = {
  live: {
    label: 'Live Scrape',
    cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
  },
  fallback_demo: {
    label: 'Demo Fallback',
    cls: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  },
  direct: {
    label: 'Direct Input',
    cls: 'border-indigo-400/35 bg-indigo-500/10 text-indigo-200',
  },
};

function LoadingSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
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

  const modeBadge = data ? MODE_META[data.scrape_mode] || MODE_META.direct : null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
          Decode emotional tone across{' '}
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            reviews &amp; social chatter
          </span>
        </h1>
        <p className="text-sm text-slate-400">
          Hybrid NLTK VADER (45%) + scikit-learn TF-IDF Logistic Regression (55%) with
          SQLite history tracking.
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
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading && <LoadingSkeleton />}

      {!loading && !data && (
        <section className="echo-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/25 to-cyan-500/25 text-cyan-300 ring-1 ring-indigo-400/35">
            <Sparkles className="h-7 w-7" />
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
          {/* Active Report Strip */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${modeBadge.cls}`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
                <Radio className="h-3.5 w-3.5" />
                {modeBadge.label}
              </span>
              <span className="font-semibold text-slate-100 break-all">
                {data.source_label}
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-85">
              Job {data.job_id.slice(0, 8)} ·{' '}
              {data.created_at ? new Date(data.created_at).toLocaleString() : 'Just now'}
            </span>
          </div>

          {/* Row 1: KPI Cards */}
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
    </main>
  );
}
