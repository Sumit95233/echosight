import { AlertCircle, Database, Radio, Sparkles } from 'lucide-react';
import KeywordChart from '../components/KeywordChart';
import KpiCards from '../components/KpiCards';
import ReviewsTable from '../components/ReviewsTable';
import ScrapeInput from '../components/ScrapeInput';
import SentimentPieChart from '../components/SentimentPieChart';
import SentimentTrendChart from '../components/SentimentTrendChart';

const ORIGIN_LABELS = {
  live: 'Live Scraped',
  sample: 'Sample Dataset',
  fallback_demo: 'Demo Fallback',
  manual: 'Manual Input',
};

export default function Dashboard({
  analysis,
  loading,
  error,
  onAnalyze,
  onLoadSample,
}) {
  return (
    <main className="page-container">
      <div className="hero-header">
        <h1>Turn raw reviews into clear sentiment signals</h1>
        <p>
          Analyze live Reddit &amp; Hacker News discussions, public product pages, pasted
          feedback, or the bundled dataset with TF-IDF + Logistic Regression.
        </p>
      </div>

      <ScrapeInput
        onAnalyze={onAnalyze}
        onLoadSample={onLoadSample}
        loading={loading}
      />

      {error && (
        <div className="notice-banner error" role="alert">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} />
            {error}
          </span>
        </div>
      )}

      {!analysis && !loading && (
        <section className="panel full-width-panel">
          <div className="empty-state">
            <div className="empty-icon">
              <Sparkles size={22} />
            </div>
            <h3>Ready to analyze sentiment</h3>
            <p>
              Search any product or brand above, paste customer feedback, or explore the
              dashboard instantly using the pre-labeled EchoSight sample dataset.
            </p>
            <button type="button" className="btn-primary" onClick={onLoadSample}>
              <Database size={16} />
              Load Sample Dataset
            </button>
          </div>
        </section>
      )}

      {analysis && (
        <>
          <div
            className={`notice-banner ${
              analysis.data_origin === 'fallback_demo' ? 'warn' : 'info'
            }`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className={`origin-badge ${analysis.data_origin}`}>
                <Radio size={11} />
                {ORIGIN_LABELS[analysis.data_origin] || analysis.data_origin}
              </span>
              <strong style={{ color: 'var(--text)' }}>{analysis.target}</strong>
              {analysis.notice && <span>— {analysis.notice}</span>}
            </div>
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Run #{analysis.id ?? '—'} ·{' '}
              {analysis.created_at ? new Date(analysis.created_at).toLocaleString() : 'Now'}
            </span>
          </div>

          <KpiCards kpis={analysis.kpis} />

          <section className="charts-grid" aria-label="Sentiment charts">
            <SentimentTrendChart data={analysis.trend} />
            <SentimentPieChart
              distribution={analysis.distribution}
              total={analysis.kpis?.total_reviews}
            />
          </section>

          <KeywordChart keywords={analysis.top_keywords} />

          <ReviewsTable reviews={analysis.reviews} />
        </>
      )}
    </main>
  );
}
