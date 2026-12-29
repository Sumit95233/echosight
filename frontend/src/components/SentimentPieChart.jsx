import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

const SENTIMENT_COLORS = { Positive: '#34d399', Neutral: '#fbbf24', Negative: '#fb7185' };
const EMOTION_META = [
  { key: 'Joy', color: '#34d399' },
  { key: 'Trust', color: '#a78bfa' },
  { key: 'Neutral', color: '#94a3b8' },
  { key: 'Frustration', color: '#fbbf24' },
  { key: 'Disappointment', color: '#fdba74' },
  { key: 'Anger', color: '#fb7185' },
];

function CustomTooltip({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="glass-tooltip p-3 text-xs">
      <div className="mb-1 font-semibold text-white">{t.moodMap[item.name] || item.name}</div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span>Count</span>
        <span className="font-mono font-bold tabular-nums text-white">{item.value}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span>Share</span>
        <span className="font-mono font-bold tabular-nums" style={{ color: SENTIMENT_COLORS[item.name] }}>{item.pct}%</span>
      </div>
    </div>
  );
}

export default function SentimentPieChart({ kpis, emotionBreakdown }) {
  const { t } = useLanguage();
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
    <article className="glass-panel flex h-full flex-col p-5 sm:p-6">
      <div className="mb-2">
        <div className="eyebrow-soft mb-1 text-[#c4b5fd]">{t.pieTag}</div>
        <h2 className="text-lg font-bold tracking-[-0.02em] text-white">{t.pieTitle}</h2>
        <p className="text-xs text-slate-400">{t.pieSub}</p>
      </div>

      <div className="relative h-[215px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={64} outerRadius={92} paddingAngle={4} stroke="#0a0c16" strokeWidth={2}>
              {chartData.map((entry) => <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />)}
            </Pie>
            <Tooltip content={<CustomTooltip t={t} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SENTIMENT_COLORS[dominant?.name] || '#94a3b8' }}>
            {t.moodMap[dominant?.name] || dominant?.name || '—'}
          </span>
          <span className="font-mono text-2xl font-bold tabular-nums text-white">{dominant?.pct ?? 0}%</span>
        </div>
      </div>

      <div className="mt-2 space-y-2 border-t border-white/[0.08] pt-3.5">
        <div className="eyebrow-soft">{t.emotionsHeader}</div>
        {EMOTION_META.map(({ key, color }) => {
          const count = Number(emotions[key] || 0);
          const pct = Math.round((count / total) * 100);
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200">{t.emotionMap[key] || key}</span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">{count} ({pct}%)</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
