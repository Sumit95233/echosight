import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const SENTIMENT_COLORS = {
  Positive: '#10b981',
  Neutral: '#f59e0b',
  Negative: '#f43f5e',
};

const EMOTION_META = [
  { key: 'Joy', color: '#10b981' },
  { key: 'Trust', color: '#06b6d4' },
  { key: 'Neutral', color: '#94a3b8' },
  { key: 'Frustration', color: '#f59e0b' },
  { key: 'Disappointment', color: '#fb7185' },
  { key: 'Anger', color: '#f43f5e' },
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="glass-tooltip p-3 text-xs">
      <div className="mb-1 font-semibold text-slate-100">{item.name}</div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span>Count</span>
        <span className="font-mono font-bold tabular-nums text-slate-50">{item.value}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span>Share</span>
        <span
          className="font-mono font-bold tabular-nums"
          style={{ color: SENTIMENT_COLORS[item.name] }}
        >
          {item.pct}%
        </span>
      </div>
    </div>
  );
}

export default function SentimentPieChart({ kpis, emotionBreakdown }) {
  if (!kpis) return null;

  const slices = [
    { name: 'Positive', value: kpis.positive_count, pct: kpis.positive_pct },
    { name: 'Neutral', value: kpis.neutral_count, pct: kpis.neutral_pct },
    { name: 'Negative', value: kpis.negative_count, pct: kpis.negative_pct },
  ];
  const chartData = slices.filter((s) => s.value > 0);
  const dominant = [...slices].sort((a, b) => b.value - a.value)[0];
  const total = Math.max(1, kpis.total_items || 0);
  const emotions = emotionBreakdown || {};

  return (
    <article className="echo-card flex h-full flex-col p-5">
      <div className="mb-2">
        <h2 className="text-base font-bold text-slate-50">Sentiment Split</h2>
        <p className="text-xs text-slate-400">Polarity ratio &amp; granular emotion tags</p>
      </div>

      <div className="relative h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={95}
              paddingAngle={4}
              stroke="#090d16"
              strokeWidth={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: SENTIMENT_COLORS[dominant?.name] || '#94a3b8' }}
          >
            {dominant?.name || '—'}
          </span>
          <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-50">
            {dominant?.pct ?? 0}%
          </span>
        </div>
      </div>

      <div className="mt-2 space-y-2 border-t border-slate-400/10 pt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Emotion Breakdown
        </div>
        {EMOTION_META.map(({ key, color }) => {
          const count = Number(emotions[key] || 0);
          const pct = Math.round((count / total) * 100);
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{key}</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {count} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
