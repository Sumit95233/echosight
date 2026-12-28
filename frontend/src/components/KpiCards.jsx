import {
  Activity,
  BarChart3,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

export default function KpiCards({ kpis }) {
  if (!kpis) return null;

  const score = Number(kpis.sentiment_score ?? 0);
  const scoreColor = score >= 15 ? 'var(--pos)' : score <= -15 ? 'var(--neg)' : 'var(--neu)';
  const scorePrefix = score > 0 ? '+' : '';

  const cards = [
    {
      label: 'Total Analyzed',
      value: kpis.total_reviews.toLocaleString(),
      hint: `${kpis.neutral_count} neutral (${kpis.neutral_pct}%)`,
      color: 'var(--cyan)',
      bg: 'rgba(56, 189, 248, 0.14)',
      icon: BarChart3,
    },
    {
      label: 'Net Sentiment',
      value: `${scorePrefix}${score}`,
      hint: 'Index from -100 to +100',
      color: scoreColor,
      bg: 'rgba(99, 102, 241, 0.14)',
      icon: Activity,
    },
    {
      label: 'Positive Share',
      value: `${kpis.positive_pct}%`,
      hint: `${kpis.positive_count} positive reviews`,
      color: 'var(--pos)',
      bg: 'var(--pos-soft)',
      icon: ThumbsUp,
    },
    {
      label: 'Negative Share',
      value: `${kpis.negative_pct}%`,
      hint: `${kpis.negative_count} negative reviews`,
      color: 'var(--neg)',
      bg: 'var(--neg-soft)',
      icon: ThumbsDown,
    },
    {
      label: 'Avg Confidence',
      value: `${(Number(kpis.avg_confidence ?? 0) * 100).toFixed(1)}%`,
      hint: 'TF-IDF + Logistic Reg.',
      color: '#a5b4fc',
      bg: 'var(--accent-soft)',
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="kpi-grid" aria-label="Sentiment key metrics">
      {cards.map(({ label, value, hint, color, bg, icon: Icon }) => (
        <article key={label} className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{label}</span>
            <span className="kpi-icon" style={{ background: bg, color }}>
              <Icon size={16} />
            </span>
          </div>
          <div className="kpi-value tabular" style={{ color }}>
            {value}
          </div>
          <div className="kpi-hint">{hint}</div>
        </article>
      ))}
    </section>
  );
}
