import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

const SENTIMENT_COLORS = { Positive: '#2DD4A0', Neutral: '#E8B86D', Negative: '#F43F5E' };
const EMOTION_META = [
  { key: 'Joy', color: '#2DD4A0' },
  { key: 'Trust', color: '#34D399' },
  { key: 'Neutral', color: '#E8B86D' },
  { key: 'Frustration', color: '#D97706' },
  { key: 'Disappointment', color: '#FB7185' },
  { key: 'Anger', color: '#F43F5E' },
];

function renderActiveShape(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, cornerRadius } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={cornerRadius}
      />
    </g>
  );
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="solaris-tooltip min-w-[140px] p-2.5 text-xs">
      <div className="mb-1 flex items-center gap-2 font-semibold text-[#FAF6F0]">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SENTIMENT_COLORS[item.name] }} />
        {item.name}
      </div>
      <div className="flex items-center justify-between gap-4 text-[#A8A095]">
        <span>Records</span>
        <span className="font-mono font-bold tabular-nums text-[#FAF6F0]">{item.value}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[#A8A095]">
        <span>Share</span>
        <span className="font-mono font-bold tabular-nums" style={{ color: SENTIMENT_COLORS[item.name] }}>
          {item.pct}%
        </span>
      </div>
    </div>
  );
}

export default function SentimentPieChart({ kpis, emotionBreakdown }) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(null);

  if (!kpis) return null;

  const slices = [
    { name: 'Positive', value: Number(kpis.positive_count || 0), pct: Number(kpis.positive_pct || 0) },
    { name: 'Neutral', value: Number(kpis.neutral_count || 0), pct: Number(kpis.neutral_pct || 0) },
    { name: 'Negative', value: Number(kpis.negative_count || 0), pct: Number(kpis.negative_pct || 0) },
  ];
  const chartData = slices.filter((s) => s.value > 0);
  const dominant = [...slices].sort((a, b) => b.value - a.value)[0];
  const focused = activeIndex != null && chartData[activeIndex] ? chartData[activeIndex] : dominant;
  const total = Math.max(1, Number(kpis.total_items || 0));
  const emotions = emotionBreakdown || {};

  return (
    <article className="solaris-glass flex h-full flex-col p-5 sm:p-6">
      <div className="mb-1">
        <div className="solaris-eyebrow mb-1">{t.pieTag}</div>
        <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.pieTitle}</h2>
        <p className="text-xs text-[#A8A095]">Hover a slice or row to inspect exact counts</p>
      </div>

      {/* Crisp Interactive Donut Chart with Rounded Ends */}
      <div className="relative h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={92}
              paddingAngle={4}
              cornerRadius={6}
              stroke="#12100E"
              strokeWidth={2}
              activeIndex={activeIndex != null ? activeIndex : undefined}
              activeShape={renderActiveShape}
              onMouseEnter={(_, idx) => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} className="cursor-pointer outline-none" />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Subtle Inner Track Ring + Dynamic Live Center Metric */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex h-[126px] w-[126px] flex-col items-center justify-center rounded-full border border-dashed border-white/[0.08]">
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: SENTIMENT_COLORS[focused?.name] || '#A8A095' }}
            >
              {focused?.name || '—'}
            </span>
            <span className="mt-0.5 font-mono text-[1.7rem] font-bold leading-none tabular-nums text-[#FAF6F0]">
              {focused?.pct ?? 0}%
            </span>
            <span className="mt-1 font-mono text-[10px] tabular-nums text-[#A8A095]">
              {focused?.value ?? 0} of {total}
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Interactive Legend Breakdown Rows */}
      <div className="space-y-1.5 border-y border-white/[0.07] py-3">
        {slices.map((s) => {
          const chartIdx = chartData.findIndex((c) => c.name === s.name);
          const isActive = activeIndex === chartIdx && chartIdx >= 0;
          return (
            <button
              key={s.name}
              type="button"
              onMouseEnter={() => chartIdx >= 0 && setActiveIndex(chartIdx)}
              onMouseLeave={() => setActiveIndex(null)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.04]'
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium text-[#FAF6F0]">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: SENTIMENT_COLORS[s.name] }} />
                {s.name}
              </span>
              <span className="flex items-center gap-4 font-mono tabular-nums">
                <span className="text-[#A8A095]">{s.value}</span>
                <span className="w-12 text-right font-semibold" style={{ color: SENTIMENT_COLORS[s.name] }}>
                  {s.pct.toFixed(1)}%
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact 2-Column Emotion Vectors Grid — ALL 6 always visible with zero clipping! */}
      <div className="mt-3.5 space-y-2">
        <div className="solaris-eyebrow text-[#A8A095]">{t.emotionsHeader}</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {EMOTION_META.map(({ key, color }) => {
            const count = Number(emotions[key] || 0);
            const pct = Math.round((count / total) * 100);
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="truncate text-[#D6CFC5]">{t.emotionMap[key] || key}</span>
                  <span className="font-mono text-[10px] tabular-nums text-[#A8A095]">{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
