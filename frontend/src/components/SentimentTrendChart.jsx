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
import { useLanguage } from '../context/LanguageContext';

function CustomTooltip({ active, payload, label, view, t }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const labels = { positive: t.filterPos, neutral: t.filterNeu, negative: t.filterNeg };
  return (
    <div className="saas-tooltip p-3 text-xs">
      <div className="mb-1.5 font-medium tabular-nums text-[#FAFAFA]">{label}</div>
      {view === 'volume' ? (
        <div className="space-y-1">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-5">
              <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {labels[entry.dataKey] || entry.name}
              </span>
              <span className="font-medium tabular-nums text-[#FAFAFA]">{entry.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-5">
            <span className="text-[#A1A1AA]">Avg Compound</span>
            <span className="font-medium tabular-nums text-[#FAFAFA]">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-[#A1A1AA]">
            <span>{t.kpiTotal}</span>
            <span className="font-medium tabular-nums text-[#FAFAFA]">{row?.total ?? 0}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SentimentTrendChart({ trends }) {
  const { t } = useLanguage();
  const [view, setView] = useState('volume');
  const data = Array.isArray(trends) ? trends : [];

  return (
    <article className="saas-card flex h-full flex-col p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="saas-label mb-1">{t.trendTag}</div>
          <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA]">{t.trendTitle}</h2>
          <p className="text-xs text-[#A1A1AA]">{view === 'volume' ? t.trendSubVol : t.trendSubScore}</p>
        </div>

        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#09090B] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView('volume')}
            className={`rounded-md px-3 py-1 font-medium transition ${
              view === 'volume' ? 'bg-[#18181B] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {t.btnVolume}
          </button>
          <button
            type="button"
            onClick={() => setView('score')}
            className={`rounded-md px-3 py-1 font-medium transition ${
              view === 'score' ? 'bg-[#18181B] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {t.btnScore}
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-14 text-sm text-[#A1A1AA]">
          No time-series data available.
        </div>
      ) : (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'volume' ? (
              <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="saasPosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="saasNeuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="saasNegGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip view="volume" t={t} />} />
                <Area type="monotone" dataKey="positive" name="Positive" stroke="#10B981" strokeWidth={2} fill="url(#saasPosGrad)" />
                <Area type="monotone" dataKey="neutral" name="Neutral" stroke="#F59E0B" strokeWidth={1.75} fill="url(#saasNeuGrad)" />
                <Area type="monotone" dataKey="negative" name="Negative" stroke="#F43F5E" strokeWidth={2} fill="url(#saasNegGrad)" />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis domain={[-1, 1]} tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" />
                <Tooltip content={<CustomTooltip view="score" t={t} />} />
                <Line type="monotone" dataKey="avg_score" name="Compound" stroke="#FAFAFA" strokeWidth={2} dot={{ r: 3.5, fill: '#FAFAFA', stroke: '#09090B', strokeWidth: 2 }} activeDot={{ r: 5, fill: '#10B981', stroke: '#FAFAFA', strokeWidth: 2 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
