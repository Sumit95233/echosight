import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import TiltCard from './TiltCard';

const SENTIMENT_COLORS = { Positive: '#2DD4A0', Neutral: '#E8B86D', Negative: '#F43F5E' };
const EMOTION_META = [
  { key: 'Joy', color: '#2DD4A0' },
  { key: 'Trust', color: '#34D399' },
  { key: 'Neutral', color: '#E8B86D' },
  { key: 'Frustration', color: '#D97706' },
  { key: 'Disappointment', color: '#FB7185' },
  { key: 'Anger', color: '#F43F5E' },
];

function CustomTooltip({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="solaris-tooltip p-3 text-xs">
      <div className="mb-1 font-semibold text-[#FAF6F0]">{t.moodMap[item.name] || item.name}</div>
      <div className="flex items-center justify-between gap-4 text-[#D6CFC5]">
        <span>Count</span>
        <span className="font-mono font-bold tabular-nums text-[#FAF6F0]">{item.value}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[#D6CFC5]">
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
    <TiltCard maxTilt={2.2} glowColor="rgba(45, 212, 160, 0.5)" innerSheen="rgba(45, 212, 160, 0.05)" className="h-full p-5">
      <article className="flex h-full flex-col">
        <div className="mb-2">
          <div className="solaris-eyebrow mb-1">{t.pieTag}</div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.pieTitle}</h2>
          <p className="text-xs text-[#A8A095]">{t.pieSub}</p>
        </div>

        <div className="relative h-[215px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={64} outerRadius={90} paddingAngle={4} stroke="#12100E" strokeWidth={2}>
                {chartData.map((entry) => <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip t={t} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: SENTIMENT_COLORS[dominant?.name] || '#A8A095' }}>
              {t.moodMap[dominant?.name] || dominant?.name || '—'}
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#FAF6F0]">{dominant?.pct ?? 0}%</span>
          </div>
        </div>

        <div className="mt-2 space-y-2 border-t border-white/[0.08] pt-3.5">
          <div className="solaris-eyebrow text-[#A8A095]">{t.emotionsHeader}</div>
          {EMOTION_META.map(({ key, color }) => {
            const count = Number(emotions[key] || 0);
            const pct = Math.round((count / total) * 100);
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200">{t.emotionMap[key] || key}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#A8A095]">{count} ({pct}%)</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </TiltCard>
  );
}
