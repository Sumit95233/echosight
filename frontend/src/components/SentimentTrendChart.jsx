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
    <div className="cyber-tooltip p-3 text-xs">
      <div className="mb-1.5 font-mono font-semibold text-white">{label}</div>
      {view === 'volume' ? (
        <div className="space-y-1">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-5">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {labels[entry.dataKey] || entry.name}
              </span>
              <span className="font-mono font-bold tabular-nums text-white">{entry.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-5">
            <span className="text-slate-300">Avg Compound</span>
            <span className="font-mono font-bold tabular-nums text-[#67E8F9]">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-slate-400">
            <span>{t.kpiTotal}</span>
            <span className="font-mono font-bold tabular-nums text-white">{row?.total ?? 0}</span>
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
    <TiltCard maxTilt={1.8} glowColor="rgba(6, 182, 212, 0.5)" innerSheen="rgba(6, 182, 212, 0.05)" className="h-full p-5">
      <article className="flex h-full flex-col">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="cyber-eyebrow mb-1">{t.trendTag}</div>
            <h2 className="font-display text-lg font-bold tracking-tight text-white">{t.trendTitle}</h2>
            <p className="text-xs text-slate-400">{view === 'volume' ? t.trendSubVol : t.trendSubScore}</p>
          </div>

          <div className="inline-flex rounded-full border border-white/[0.09] bg-[#030712]/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setView('volume')}
              className={`rounded-full px-3.5 py-1 font-semibold transition ${
                view === 'volume' ? 'bg-gradient-to-r from-[#10B981] to-[#06B6D4] text-[#030712]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.btnVolume}
            </button>
            <button
              type="button"
              onClick={() => setView('score')}
              className={`rounded-full px-3.5 py-1 font-semibold transition ${
                view === 'score' ? 'bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.btnScore}
            </button>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-14 text-sm text-slate-400">
            No time-series data available.
          </div>
        ) : (
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {view === 'volume' ? (
                <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cyberPosGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="cyberNeuGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="cyberNegGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip view="volume" t={t} />} />
                  <Area type="monotone" dataKey="positive" name="Positive" stroke="#10B981" strokeWidth={2.4} fill="url(#cyberPosGrad)" />
                  <Area type="monotone" dataKey="neutral" name="Neutral" stroke="#06B6D4" strokeWidth={2} fill="url(#cyberNeuGrad)" />
                  <Area type="monotone" dataKey="negative" name="Negative" stroke="#F43F5E" strokeWidth={2.4} fill="url(#cyberNegGrad)" />
                </AreaChart>
              ) : (
                <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis domain={[-1, 1]} tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 4" />
                  <Tooltip content={<CustomTooltip view="score" t={t} />} />
                  <Line type="monotone" dataKey="avg_score" name="Compound" stroke="#06B6D4" strokeWidth={2.6} dot={{ r: 4, fill: '#10B981', stroke: '#030712', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#06B6D4', strokeWidth: 2 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </article>
    </TiltCard>
  );
}
