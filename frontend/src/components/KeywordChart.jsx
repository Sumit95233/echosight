import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

function DriverTooltip({ active, payload, color }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="glass-tooltip p-2.5 text-xs">
      <div className="font-mono font-semibold text-white">{row.keyword}</div>
      <div className="mt-1 flex items-center justify-between gap-4 text-slate-300">
        <span>Times used</span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>{row.count}</span>
      </div>
      <div className="mt-1 text-[10px] text-slate-400">Click to filter reviews</div>
    </div>
  );
}

function DriverPanel({ title, subtitle, data, color, activeKeyword, onKeywordClick }) {
  const safeData = Array.isArray(data) ? data.slice(0, 10) : [];
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-black/20 p-4 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>
        </div>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}` }} />
      </div>
      {safeData.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-xs text-slate-400">Not enough reviews yet.</div>
      ) : (
        <div style={{ height: Math.max(210, safeData.length * 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={safeData} layout="vertical" margin={{ top: 2, right: 18, left: 10, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} tickLine={false} />
              <YAxis type="category" dataKey="keyword" width={104} tick={{ fill: '#e2e8f0', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<DriverTooltip color={color} />} />
              <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={16} className="cursor-pointer" onClick={(entry) => { if (entry?.keyword && onKeywordClick) onKeywordClick(entry.keyword); }}>
                {safeData.map((entry) => {
                  const isActive = activeKeyword && activeKeyword.toLowerCase() === entry.keyword.toLowerCase();
                  return <Cell key={entry.keyword} fill={isActive ? '#c4b5fd' : color} fillOpacity={activeKeyword ? (isActive ? 1 : 0.34) : 0.88} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function buildExcludedSet(label) {
  if (!label) return new Set();
  const noise = new Set(['reddit', 'twitter', 'instagram', 'https', 'http', 'www', 'com', 'shop', 'buy']);
  const tokens = String(label).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length >= 2 && !noise.has(t));
  return new Set(tokens);
}

export default function KeywordChart({ positiveKeywords, negativeKeywords, sourceLabel, activeKeyword, onKeywordClick }) {
  const { t } = useLanguage();
  const excluded = buildExcludedSet(sourceLabel);
  const posList = (positiveKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));
  const negList = (negativeKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));

  return (
    <section className="glass-panel p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow-soft mb-1 text-[#c4b5fd]">{t.kwTag}</div>
          <h2 className="text-lg font-bold tracking-[-0.02em] text-white">{t.kwTitle}</h2>
          <p className="text-xs text-slate-400">{t.kwSub}</p>
        </div>
        {activeKeyword && (
          <button type="button" onClick={() => onKeywordClick?.('')} className="rounded-full border border-[#c4b5fd]/45 bg-[#a78bfa]/18 px-3.5 py-1 text-xs font-semibold text-[#ede9fe] transition hover:bg-[#a78bfa]/28">
            {activeKeyword} ×
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DriverPanel title={t.posDrivers} subtitle={t.posDriversSub} data={posList.length ? posList : positiveKeywords} color="#34d399" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
        <DriverPanel title={t.negDrivers} subtitle={t.negDriversSub} data={negList.length ? negList : negativeKeywords} color="#fb7185" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
      </div>
    </section>
  );
}
