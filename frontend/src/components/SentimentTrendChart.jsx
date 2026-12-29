import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';

const SERIES_META = [
  { key: 'positive', label: 'Positive', color: '#2DD4A0' },
  { key: 'neutral', label: 'Neutral', color: '#E8B86D' },
  { key: 'negative', label: 'Negative', color: '#F43F5E' },
];

function TrendTooltip({ active, payload, label, view }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  const total = Number(row.total ?? (Number(row.positive || 0) + Number(row.neutral || 0) + Number(row.negative || 0)));
  const avg = Number(row.avg_score ?? 0);

  return (
    <div className="solaris-tooltip min-w-[180px] p-3 text-xs">
      <div className="mb-2 flex items-center justify-between gap-4 border-b border-[#E8B86D]/15 pb-1.5">
        <span className="font-mono font-semibold text-[#FAF6F0]">{label}</span>
        <span className="font-mono text-[10px] text-[#A8A095]">{total} total</span>
      </div>

      {view === 'score' ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-5">
            <span className="text-[#D6CFC5]">Avg Compound</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                avg >= 0.05 ? 'text-[#2DD4A0]' : avg <= -0.05 ? 'text-[#F43F5E]' : 'text-[#F5D799]'
              }`}
            >
              {avg > 0 ? '+' : ''}
              {avg.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-[#A8A095]">
            <span>Breakdown</span>
            <span className="font-mono text-[11px] tabular-nums">
              <span className="text-[#2DD4A0]">{row.positive ?? 0}</span> /{' '}
              <span className="text-[#F5D799]">{row.neutral ?? 0}</span> /{' '}
              <span className="text-[#F43F5E]">{row.negative ?? 0}</span>
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {SERIES_META.map(({ key, label: name, color }) => {
            const val = Number(row[key] ?? 0);
            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
            return (
              <div key={key} className="flex items-center justify-between gap-5">
                <span className="inline-flex items-center gap-2 text-[#D6CFC5]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  {name}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#FAF6F0]">
                  {val} <span className="text-[10px] font-normal text-[#A8A095]">({pct}%)</span>
                </span>
              </div>
            );
          })}
          <div className="mt-1 flex items-center justify-between border-t border-white/[0.08] pt-1.5 font-mono text-[10px]">
            <span className="text-[#A8A095]">Compound</span>
            <span className={avg >= 0.05 ? 'text-[#2DD4A0]' : avg <= -0.05 ? 'text-[#F43F5E]' : 'text-[#F5D799]'}>
              {avg > 0 ? '+' : ''}{avg.toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SentimentTrendChart({ trends }) {
  const { t } = useLanguage();
  const [view, setView] = useState('stacked'); // 'stacked' | 'lines' | 'score'
  const [visible, setVisible] = useState({ positive: true, neutral: true, negative: true });

  const data = useMemo(() => (Array.isArray(trends) ? trends : []), [trends]);

  const stats = useMemo(() => {
    if (!data.length) return { peakDate: '—', peakVal: 0, avgDay: '0.0', totals: { positive: 0, neutral: 0, negative: 0 } };
    let peak = data[0];
    let sum = 0;
    const totals = { positive: 0, neutral: 0, negative: 0 };
    for (const d of data) {
      const tot = Number(d.total ?? (Number(d.positive || 0) + Number(d.neutral || 0) + Number(d.negative || 0)));
      sum += tot;
      if (tot >= Number(peak.total ?? 0)) peak = d;
      totals.positive += Number(d.positive || 0);
      totals.neutral += Number(d.neutral || 0);
      totals.negative += Number(d.negative || 0);
    }
    return {
      peakDate: String(peak.date || '—').slice(5),
      peakVal: Number(peak.total ?? 0),
      avgDay: (sum / data.length).toFixed(1),
      totals,
    };
  }, [data]);

  const toggleSeries = (key) => {
    setVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.positive && !next.neutral && !next.negative) return prev;
      return next;
    });
  };

  return (
    <article className="solaris-glass flex h-full flex-col p-5 sm:p-6">
      {/* Header + Mode Switcher */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="solaris-eyebrow mb-1">{t.trendTag}</div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.trendTitle}</h2>
          <p className="text-xs text-[#A8A095]">
            {view === 'stacked'
              ? 'Stacked daily volume for instant polarity comparison'
              : view === 'lines'
                ? 'Individual daily curves with exact data points'
                : t.trendSubScore}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#FAF6F0]/10 bg-[#0B0A09] p-0.5 text-xs">
          {[
            { id: 'stacked', label: 'Bars' },
            { id: 'lines', label: 'Lines' },
            { id: 'score', label: 'Score' },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-md px-3 py-1 font-semibold transition ${
                view === id
                  ? 'bg-[#E8B86D] text-[#0B0A09]'
                  : 'text-[#A8A095] hover:text-[#FAF6F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Legend Pills + Compact Summary Stats */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.07] py-2.5">
        {view !== 'score' ? (
          <div className="flex flex-wrap items-center gap-2">
            {SERIES_META.map(({ key, label, color }) => {
              const active = visible[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSeries(key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-white/[0.14] bg-white/[0.04] text-[#FAF6F0]'
                      : 'border-white/[0.05] bg-transparent text-[#A8A095]/55 opacity-60 hover:opacity-90'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  <span>{label}</span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#A8A095]">
                    {stats.totals[key]}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3 text-xs text-[#A8A095]">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#2DD4A0]" /> Positive Zone (&gt; 0)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F43F5E]" /> Negative Zone (&lt; 0)</span>
          </div>
        )}

        <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[#A8A095]">
          <span>
            Peak <strong className="font-semibold text-[#FAF6F0]">{stats.peakDate}</strong> ({stats.peakVal})
          </span>
          <span>
            Avg <strong className="font-semibold text-[#F5D799]">{stats.avgDay}/d</strong>
          </span>
        </div>
      </div>

      {/* Main Chart Surface */}
      {data.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-16 text-sm text-[#A8A095]">
          No time-series data available.
        </div>
      ) : (
        <div className="h-[340px] w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'stacked' ? (
              <BarChart data={data} margin={{ top: 10, right: 20, left: -18, bottom: 4 }} barCategoryGap="24%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                  tickFormatter={(v) => String(v).slice(5)}
                  dy={6}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip cursor={{ fill: 'rgba(232,184,109,0.06)' }} content={<TrendTooltip view="stacked" />} />
                {visible.positive && (
                  <Bar
                    dataKey="positive"
                    stackId="vol"
                    fill="#2DD4A0"
                    radius={!visible.neutral && !visible.negative ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={38}
                  />
                )}
                {visible.neutral && (
                  <Bar
                    dataKey="neutral"
                    stackId="vol"
                    fill="#E8B86D"
                    radius={!visible.negative ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={38}
                  />
                )}
                {visible.negative && (
                  <Bar
                    dataKey="negative"
                    stackId="vol"
                    fill="#F43F5E"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={38}
                  />
                )}
              </BarChart>
            ) : view === 'lines' ? (
              <AreaChart data={data} margin={{ top: 10, right: 20, left: -18, bottom: 4 }}>
                <defs>
                  <linearGradient id="cleanPosFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2DD4A0" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2DD4A0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cleanNeuFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E8B86D" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#E8B86D" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cleanNegFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                  tickFormatter={(v) => String(v).slice(5)}
                  dy={6}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TrendTooltip view="lines" />} />
                {visible.positive && (
                  <Area
                    type="linear"
                    dataKey="positive"
                    stroke="#2DD4A0"
                    strokeWidth={2.2}
                    fill="url(#cleanPosFill)"
                    dot={{ r: 3.5, fill: '#2DD4A0', stroke: '#0B0A09', strokeWidth: 1.5 }}
                    activeDot={{ r: 5.5, fill: '#2DD4A0', stroke: '#FAF6F0', strokeWidth: 2 }}
                  />
                )}
                {visible.neutral && (
                  <Area
                    type="linear"
                    dataKey="neutral"
                    stroke="#E8B86D"
                    strokeWidth={2}
                    fill="url(#cleanNeuFill)"
                    dot={{ r: 3, fill: '#E8B86D', stroke: '#0B0A09', strokeWidth: 1.5 }}
                    activeDot={{ r: 5, fill: '#E8B86D', stroke: '#FAF6F0', strokeWidth: 2 }}
                  />
                )}
                {visible.negative && (
                  <Area
                    type="linear"
                    dataKey="negative"
                    stroke="#F43F5E"
                    strokeWidth={2.2}
                    fill="url(#cleanNegFill)"
                    dot={{ r: 3.5, fill: '#F43F5E', stroke: '#0B0A09', strokeWidth: 1.5 }}
                    activeDot={{ r: 5.5, fill: '#F43F5E', stroke: '#FAF6F0', strokeWidth: 2 }}
                  />
                )}
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 10, right: 20, left: -12, bottom: 4 }}>
                <ReferenceArea y1={0} y2={1} fill="#2DD4A0" fillOpacity={0.045} />
                <ReferenceArea y1={-1} y2={0} fill="#F43F5E" fillOpacity={0.045} />
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                  tickFormatter={(v) => String(v).slice(5)}
                  dy={6}
                />
                <YAxis
                  domain={[-1, 1]}
                  ticks={[-1, -0.5, 0, 0.5, 1]}
                  tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke="rgba(232,184,109,0.45)" strokeDasharray="4 4" />
                <Tooltip content={<TrendTooltip view="score" />} />
                <Line
                  type="monotone"
                  dataKey="avg_score"
                  stroke="#F5D799"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#F5D799', stroke: '#0B0A09', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#2DD4A0', stroke: '#FAF6F0', strokeWidth: 2 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
