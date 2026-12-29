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
    <div className="glass-tooltip p-3 text-xs">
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
            <span className="text-slate-300">{t.btnScore}</span>
            <span className="font-mono font-bold tabular-nums text-[#ddd6fe]">
              {Number(row?.avg_score ?? 0) > 0 ? '+' : ''}
              {Number(row?.avg_score ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 text-slate-400">
            <span>{t.kpiTotal}</span>
            <span className="font-mono font-bold text-white">{row?.total ?? 0}</span>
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
    <article className="glass-panel flex h-full flex-col p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow-soft mb-1 text-[#c4b5fd]">{t.trendTag}</div>
          <h2 className="text-lg font-bold tracking-[-0.02em] text-white">{t.trendTitle}</h2>
          <p className="text-xs text-slate-400">{view === 'volume' ? t.trendSubVol : t.trendSubScore}</p>
        </div>

        <div className="inline-flex rounded-full border border-white/[0.11] bg-black/25 p-1 text-xs">
          <button type="button" onClick={() => setView('volume')} className={`rounded-full px-3.5 py-1 font-semibold transition ${view === 'volume' ? 'bg-gradient-to-b from-white to-[#e6ebf5] text-[#090b12]' : 'text-slate-300 hover:text-white'}`}>{t.btnVolume}</button>
          <button type="button" onClick={() => setView('score')} className={`rounded-full px-3.5 py-1 font-semibold transition ${view === 'score' ? 'bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white' : 'text-slate-300 hover:text-white'}`}>{t.btnScore}</button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-14 text-sm text-slate-400">No daily data yet.</div>
      ) : (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'volume' ? (
              <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="auroraPosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="auroraNeuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="auroraNegGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fb7185" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#fb7185" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip view="volume" t={t} />} />
                <Area type="monotone" dataKey="positive" name="Happy" stroke="#34d399" strokeWidth={2.4} fill="url(#auroraPosGrad)" />
                <Area type="monotone" dataKey="neutral" name="Okay" stroke="#fbbf24" strokeWidth={2} fill="url(#auroraNeuGrad)" />
                <Area type="monotone" dataKey="negative" name="Unhappy" stroke="#fb7185" strokeWidth={2.4} fill="url(#auroraNegGrad)" />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} tickLine={false} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis domain={[-1, 1]} tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.3)" strokeDasharray="4 4" />
                <Tooltip content={<CustomTooltip view="score" t={t} />} />
                <Line type="monotone" dataKey="avg_score" name="Score" stroke="#c4b5fd" strokeWidth={2.8} dot={{ r: 4, fill: '#f9a8d4', stroke: '#0c0e18', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#5eead4', stroke: '#ffffff', strokeWidth: 2 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
