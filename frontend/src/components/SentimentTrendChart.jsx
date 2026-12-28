import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-title mono">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="tooltip-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              className="legend-swatch"
              style={{ background: entry.color }}
            />
            {entry.name}
          </span>
          <strong className="tabular" style={{ color: '#f8fafc' }}>
            {entry.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function SentimentTrendChart({ data }) {
  const safeData = Array.isArray(data) ? data : [];

  return (
    <article className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Sentiment Trend Over Time</h2>
          <p className="panel-subtitle">Daily volume split by predicted polarity</p>
        </div>
      </div>

      {safeData.length === 0 ? (
        <div className="empty-state" style={{ padding: '40px 16px' }}>
          <p style={{ margin: 0 }}>No timeline data available for this run.</p>
        </div>
      ) : (
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={safeData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="gradPos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradNeu" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradNeg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis
                dataKey="date"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                tickLine={false}
                tickFormatter={(val) => String(val).slice(5)}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="positive"
                name="Positive"
                stroke="#10b981"
                strokeWidth={2.2}
                fill="url(#gradPos)"
              />
              <Area
                type="monotone"
                dataKey="neutral"
                name="Neutral"
                stroke="#f59e0b"
                strokeWidth={2}
                fill="url(#gradNeu)"
              />
              <Area
                type="monotone"
                dataKey="negative"
                name="Negative"
                stroke="#f43f5e"
                strokeWidth={2.2}
                fill="url(#gradNeg)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
