import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CustomTooltip({ active, payload, label, view }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="glass-tooltip p-3 text-xs">
      <div className="mb-1.5 font-mono font-semibold text-slate-100">{label}</div>
      {view === 'volume' ? (
        <div className="space-y-1">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-5">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-50">
                {entry.value}
              </span>
            </div>
          ))}
          <div className="mt-1.5 flex items-center justify-between gap-5 border-t border-slate-500/25 pt-1 text-slate-400">
            <span>Avg Compound</span>
            <span className="font-mono font-semibold text-cyan-300">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(3)}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-5">
            <span className="text-slate-300">Avg Compound</span>
            <span className="font-mono font-bold tabular-nums text-cyan-300">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(3)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-slate-400">
            <span>Total Items</span>
            <span className="font-mono font-semibold text-slate-100">{row?.total ?? 0}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SentimentTrendChart({ trends }) {
  const [view, setView] = useState('volume');
  const data = Array.isArray(trends) ? trends : [];

  return (
    <article className="echo-card flex h-full flex-col p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-50">Sentiment Trend</h2>
          <p className="text-xs text-slate-400">
            {view === 'volume'
              ? 'Daily review & post volume across polarity classes'
              : 'Average VADER compound trajectory (-1.0 to +1.0)'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-400/15 bg-[#090d16] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView('volume')}
            className={`rounded-md px-3 py-1 font-semibold transition ${
              view === 'volume'
                ? 'bg-indigo-500 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Volume View
          </button>
          <button
            type="button"
            onClick={() => setView('score')}
            className={`rounded-md px-3 py-1 font-semibold transition ${
              view === 'score'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Score View
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-14 text-sm text-slate-400">
          No chronological trend data for this run.
        </div>
      ) : (
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'volume' ? (
              <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="echoPosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="echoNeuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="echoNegGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.36} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                  tickFormatter={(v) => String(v).slice(5)}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip view="volume" />} />
                <Area
                  type="monotone"
                  dataKey="positive"
                  name="Positive"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  fill="url(#echoPosGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="neutral"
                  name="Neutral"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#echoNeuGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="negative"
                  name="Negative"
                  stroke="#f43f5e"
                  strokeWidth={2.2}
                  fill="url(#echoNegGrad)"
                />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                  tickFormatter={(v) => String(v).slice(5)}
                />
                <YAxis
                  domain={[-1, 1]}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke="rgba(148,163,184,0.45)" strokeDasharray="4 4" />
                <Tooltip content={<CustomTooltip view="score" />} />
                <Line
                  type="monotone"
                  dataKey="avg_score"
                  name="Avg Compound"
                  stroke="#06b6d4"
                  strokeWidth={2.6}
                  dot={{ r: 4, fill: '#06b6d4', stroke: '#090d16', strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
