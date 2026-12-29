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
import TiltCard from './TiltCard';

function CustomTooltip({ active, payload, label, view, t }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const labels = { positive: t.filterPos, neutral: t.filterNeu, negative: t.filterNeg };
  return (
    <div className="solaris-tooltip p-3 text-xs">
      <div className="mb-1.5 font-mono font-semibold text-[#FAF6F0]">{label}</div>
      {view === 'volume' ? (
        <div className="space-y-1">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-5">
              <span className="inline-flex items-center gap-1.5 text-[#D6CFC5]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {labels[entry.dataKey] || entry.name}
              </span>
              <span className="font-mono font-bold tabular-nums text-[#FAF6F0]">{entry.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-5">
            <span className="text-[#D6CFC5]">Avg Compound</span>
            <span className="font-mono font-bold tabular-nums text-[#F5D799]">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-[#A8A095]">
            <span>{t.kpiTotal}</span>
            <span className="font-mono font-bold tabular-nums text-[#FAF6F0]">{row?.total ?? 0}</span>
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
    <TiltCard maxTilt={1.8} glowColor="rgba(232, 184, 109, 0.5)" innerSheen="rgba(232, 184, 109, 0.05)" className="h-full p-5">
      <article className="flex h-full flex-col">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="solaris-eyebrow mb-1">{t.trendTag}</div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.trendTitle}</h2>
            <p className="text-xs text-[#A8A095]">{view === 'volume' ? t.trendSubVol : t.trendSubScore}</p>
          </div>

          <div className="inline-flex rounded-full border border-white/[0.09] bg-[#0B0A09]/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setView('volume')}
              className={`rounded-full px-3.5 py-1 font-semibold transition ${
                view === 'volume' ? 'bg-gradient-to-r from-[#F5D799] to-[#C88A3E] text-[#0B0A09]' : 'text-[#D6CFC5] hover:text-[#FAF6F0]'
              }`}
            >
              {t.btnVolume}
            </button>
            <button
              type="button"
              onClick={() => setView('score')}
              className={`rounded-full px-3.5 py-1 font-semibold transition ${
                view === 'score' ? 'bg-gradient-to-r from-[#C87D32] to-[#92400E] text-[#FAF6F0]' : 'text-[#D6CFC5] hover:text-[#FAF6F0]'
              }`}
            >
              {t.btnScore}
            </button>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-14 text-sm text-[#A8A095]">
            No time-series data available.
          </div>
        ) : (
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {view === 'volume' ? (
                <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="solarisPosGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2DD4A0" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#2DD4A0" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="solarisNeuGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E8B86D" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#E8B86D" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="solarisNegGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis allowDecimals={false} tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip view="volume" t={t} />} />
                  <Area type="monotone" dataKey="positive" name="Positive" stroke="#2DD4A0" strokeWidth={2.4} fill="url(#solarisPosGrad)" />
                  <Area type="monotone" dataKey="neutral" name="Neutral" stroke="#E8B86D" strokeWidth={2} fill="url(#solarisNeuGrad)" />
                  <Area type="monotone" dataKey="negative" name="Negative" stroke="#F43F5E" strokeWidth={2.4} fill="url(#solarisNegGrad)" />
                </AreaChart>
              ) : (
                <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis domain={[-1, 1]} tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 4" />
                  <Tooltip content={<CustomTooltip view="score" t={t} />} />
                  <Line type="monotone" dataKey="avg_score" name="Compound" stroke="#E8B86D" strokeWidth={2.6} dot={{ r: 4, fill: '#2DD4A0', stroke: '#0B0A09', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#E8B86D', strokeWidth: 2 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </article>
    </TiltCard>
  );
}
