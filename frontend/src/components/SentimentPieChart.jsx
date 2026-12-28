import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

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
      <div className="tooltip-title">{item.name}</div>
      <div className="tooltip-row">
        <span>Reviews</span>
        <strong className="tabular" style={{ color: '#f8fafc' }}>
          {item.value}
        </strong>
      </div>
      <div className="tooltip-row">
        <span>Share</span>
        <strong className="tabular" style={{ color: COLORS[item.sentiment] }}>
          {item.percentage}%
        </strong>
      </div>
    </div>
  );
}

export default function SentimentPieChart({ distribution, total }) {
  const safeDist = Array.isArray(distribution) ? distribution : [];
  const chartData = safeDist.filter((item) => item.value > 0);

  return (
    <article className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Sentiment Distribution</h2>
          <p className="panel-subtitle">Share of positive, neutral &amp; negative voices</p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state" style={{ padding: '40px 16px' }}>
          <p style={{ margin: 0 }}>No sentiment data available yet.</p>
        </div>
      ) : (
        <>
          <div className="chart-box" style={{ height: 224 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={92}
                  paddingAngle={3}
                  stroke="rgba(7,11,20,0.85)"
                  strokeWidth={2}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.sentiment} fill={COLORS[entry.sentiment] || '#64748b'} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <div className="donut-total tabular">{total ?? 0}</div>
              <div className="donut-label">Reviews</div>
            </div>
          </div>

          <div className="legend-list">
            {safeDist.map((item) => (
              <div key={item.sentiment} className="legend-item">
                <div className="legend-row">
                  <span
                    className="legend-swatch"
                    style={{ background: COLORS[item.sentiment] }}
                  />
                  <span>{item.name}</span>
                </div>
                <div className="legend-num tabular">
                  {item.value}{' '}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 500 }}>
                    ({item.percentage}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </article>
  );
}
