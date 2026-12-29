import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function DriverTooltip({ active, payload, color }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="glass-tooltip p-2.5 text-xs">
      <div className="font-mono font-bold text-[#fafaf9]">{row.keyword}</div>
      <div className="mt-1 flex items-center justify-between gap-4 text-zinc-300">
        <span>Mentions</span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>{row.count}</span>
      </div>
      <div className="mt-1 font-mono text-[10px] text-zinc-400">CLICK TO FILTER FEED</div>
    </div>
  );
}

function DriverPanel({ title, subtitle, data, color, activeKeyword, onKeywordClick }) {
  const safeData = Array.isArray(data) ? data.slice(0, 10) : [];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#060608]/75 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#fafaf9]">{title}</h3>
          <p className="mt-0.5 text-[11px] text-zinc-400">{subtitle}</p>
        </div>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }} />
      </div>

      {safeData.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-zinc-500">No dominant keywords extracted.</div>
      ) : (
        <div style={{ height: Math.max(220, safeData.length * 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={safeData} layout="vertical" margin={{ top: 2, right: 18, left: 10, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#8f8f9e', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.14)' }} tickLine={false} />
              <YAxis type="category" dataKey="keyword" width={104} tick={{ fill: '#e4e4e7', fontSize: 12, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={<DriverTooltip color={color} />} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={16} className="cursor-pointer" onClick={(entry) => { if (entry?.keyword && onKeywordClick) onKeywordClick(entry.keyword); }}>
                {safeData.map((entry) => {
                  const isActive = activeKeyword && activeKeyword.toLowerCase() === entry.keyword.toLowerCase();
                  return <Cell key={entry.keyword} fill={isActive ? '#c6ff00' : color} fillOpacity={activeKeyword ? (isActive ? 1 : 0.36) : 0.9} />;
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
  const excluded = buildExcludedSet(sourceLabel);
  const posList = (positiveKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));
  const negList = (negativeKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));

  return (
    <section className="signal-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow mb-1 text-[#c6ff00]">05 // Lexicon Drivers</div>
          <h2 className="font-display text-lg font-bold text-[#fafaf9]">Term Attribution</h2>
          <p className="text-xs text-zinc-400">Click any bar to isolate matching entries in the verbatim feed</p>
        </div>
        {activeKeyword && (
          <button type="button" onClick={() => onKeywordClick?.('')} className="rounded-full border border-[#c6ff00]/50 bg-[#c6ff00]/15 px-3 py-1 font-mono text-xs font-bold text-[#c6ff00] transition hover:bg-[#c6ff00]/25">
            FILTER: {activeKeyword.toUpperCase()} ×
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DriverPanel title="Positive Drivers" subtitle="Top terms amplifying praise & advocacy" data={posList.length ? posList : positiveKeywords} color="#22f295" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
        <DriverPanel title="Negative Drivers" subtitle="Top terms triggering friction & churn" data={negList.length ? negList : negativeKeywords} color="#ff3b6b" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
      </div>
    </section>
  );
}
