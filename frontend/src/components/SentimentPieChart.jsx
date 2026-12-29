import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

const SENTIMENT_COLORS = { Positive: '#10B981', Neutral: '#F59E0B', Negative: '#F43F5E' };
const EMOTION_META = [
  { key: 'Joy', color: '#10B981' },
  { key: 'Trust', color: '#10B981' },
  { key: 'Neutral', color: '#A1A1AA' },
  { key: 'Frustration', color: '#F59E0B' },
  { key: 'Disappointment', color: '#F43F5E' },
  { key: 'Anger', color: '#F43F5E' },
];

function CustomTooltip({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="saas-tooltip p-3 text-xs">
      <div className="mb-1 font-medium text-[#FAFAFA]">{t.moodMap[item.name] || item.name}</div>
      <div className="flex items-center justify-between gap-4 text-[#A1A1AA]">
        <span>Count</span>
        <span className="font-medium tabular-nums text-[#FAFAFA]">{item.value}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[#A1A1AA]">
        <span>Share</span>
        <span className="font-medium tabular-nums" style={{ color: SENTIMENT_COLORS[item.name] }}>{item.pct}%</span>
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
    <article className="saas-card flex h-full flex-col p-5">
      <div className="mb-2">
        <div className="saas-label mb-1">{t.pieTag}</div>
        <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA]">{t.pieTitle}</h2>
        <p className="text-xs text-[#A1A1AA]">{t.pieSub}</p>
      </div>

      <div className="relative h-[215px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={66} outerRadius={88} paddingAngle={3} stroke="#111113" strokeWidth={2}>
              {chartData.map((entry) => <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />)}
            </Pie>
            <Tooltip content={<CustomTooltip t={t} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
            {t.moodMap[dominant?.name] || dominant?.name || '—'}
          </span>
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">{dominant?.pct ?? 0}%</span>
        </div>
      </div>

      <div className="mt-2 space-y-2 border-t border-white/[0.08] pt-3.5">
        <div className="saas-label">{t.emotionsHeader}</div>
        {EMOTION_META.map(({ key, color }) => {
          const count = Number(emotions[key] || 0);
          const pct = Math.round((count / total) * 100);
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#FAFAFA]">{t.emotionMap[key] || key}</span>
                <span className="tabular-nums text-[#A1A1AA]">{count} ({pct}%)</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
