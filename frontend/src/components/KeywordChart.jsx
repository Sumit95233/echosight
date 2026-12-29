import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

function DriverTooltip({ active, payload, color }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="solaris-tooltip p-2.5 text-xs">
      <div className="font-mono font-semibold text-[#FAF6F0]">{row.keyword}</div>
      <div className="mt-1 flex items-center justify-between gap-4 text-[#D6CFC5]">
        <span>Mentions</span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>{row.count}</span>
      </div>
      <div className="mt-0.5 text-[10px] text-[#A8A095]">Click to filter records</div>
    </div>
  );
}

function DriverPanel({ title, subtitle, data, color, activeKeyword, onKeywordClick }) {
  const safeData = Array.isArray(data) ? data.slice(0, 10) : [];
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0B0A09]/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#FAF6F0]">{title}</h3>
          <p className="mt-0.5 text-xs text-[#A8A095]">{subtitle}</p>
        </div>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      </div>
      {safeData.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-xs text-[#A8A095]">Insufficient data.</div>
      ) : (
        <div style={{ height: Math.max(210, safeData.length * 32) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={safeData} layout="vertical" margin={{ top: 2, right: 28, left: 6, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#A8A095', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} />
              <YAxis type="category" dataKey="keyword" width={104} tick={{ fill: '#FAF6F0', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(232,184,109,0.05)' }} content={<DriverTooltip color={color} />} />
              <Bar dataKey="count" radius={[0, 5, 5, 0]} barSize={16} isAnimationActive={false} className="cursor-pointer" onClick={(entry) => { if (entry?.keyword && onKeywordClick) onKeywordClick(entry.keyword); }}>
                {safeData.map((entry) => {
                  const isActive = activeKeyword && activeKeyword.toLowerCase() === entry.keyword.toLowerCase();
                  return <Cell key={entry.keyword} fill={isActive ? '#E8B86D' : color} fillOpacity={activeKeyword ? (isActive ? 1 : 0.3) : 0.9} />;
                })}
                <LabelList dataKey="count" position="right" style={{ fill: '#D6CFC5', fontSize: 11, fontFamily: 'JetBrains Mono', fontWeight: 600 }} />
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
  const { posList, negList } = useMemo(() => {
    const excluded = buildExcludedSet(sourceLabel);
    return {
      posList: (positiveKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase())),
      negList: (negativeKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase())),
    };
  }, [positiveKeywords, negativeKeywords, sourceLabel]);

  return (
    <section className="solaris-glass p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="solaris-eyebrow mb-1">{t.kwTag}</div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.kwTitle}</h2>
          <p className="text-xs text-[#A8A095]">{t.kwSub}</p>
        </div>
        {activeKeyword && (
          <button type="button" onClick={() => onKeywordClick?.('')} className="rounded-full border border-[#E8B86D]/45 bg-[#E8B86D]/15 px-3 py-1 font-mono text-xs font-semibold text-[#F5D799] transition hover:bg-[#E8B86D]/25">
            {activeKeyword} ×
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DriverPanel title={t.posDrivers} subtitle={t.posDriversSub} data={posList.length ? posList : positiveKeywords} color="#2DD4A0" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
        <DriverPanel title={t.negDrivers} subtitle={t.negDriversSub} data={negList.length ? negList : negativeKeywords} color="#F43F5E" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
      </div>
    </section>
  );
}
