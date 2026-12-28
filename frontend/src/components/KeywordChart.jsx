import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = {
  positive: '#10b981',
  neutral: '#f59e0b',
  negative: '#f43f5e',
};

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-title mono">{item.keyword}</div>
      <div className="tooltip-row">
        <span>Mentions</span>
        <strong className="tabular" style={{ color: '#f8fafc' }}>
          {item.count}
        </strong>
      </div>
      <div className="tooltip-row">
        <span>Dominant Tone</span>
        <strong style={{ color: COLORS[item.sentiment], textTransform: 'capitalize' }}>
          {item.sentiment}
        </strong>
      </div>
    </div>
  );
}

export default function KeywordChart({ keywords }) {
  const safeKeywords = Array.isArray(keywords) ? keywords.slice(0, 10) : [];

  return (
    <article className="panel full-width-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Top Mentioned Keywords</h2>
          <p className="panel-subtitle">
            Most frequent terms colored by their dominant predicted sentiment
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          {Object.entries(COLORS).map(([label, color]) => (
            <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span className="legend-swatch" style={{ background: color }} />
              <span style={{ textTransform: 'capitalize' }}>{label}</span>
            </span>
          ))}
        </div>
      </div>

      {safeKeywords.length === 0 ? (
        <div className="empty-state" style={{ padding: '36px 16px' }}>
          <p style={{ margin: 0 }}>Not enough text to extract recurring keywords.</p>
        </div>
      ) : (
        <div className="chart-box" style={{ height: Math.max(240, safeKeywords.length * 32) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={safeKeywords}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="rgba(148,163,184,0.12)"
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="keyword"
                width={108}
                tick={{ fill: '#e2e8f0', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                {safeKeywords.map((entry) => (
                  <Cell key={entry.keyword} fill={COLORS[entry.sentiment] || '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
