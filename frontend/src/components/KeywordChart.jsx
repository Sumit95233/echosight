import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../context/LanguageContext';

function DriverTooltip({ active, payload, color }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="saas-tooltip p-2.5 text-xs">
      <div className="font-medium text-[#FAFAFA]">{row.keyword}</div>
      <div className="mt-1 flex items-center justify-between gap-4 text-[#A1A1AA]">
        <span>Mentions</span>
        <span className="font-medium tabular-nums" style={{ color }}>{row.count}</span>
      </div>
      <div className="mt-0.5 text-[11px] text-[#71717A]">Click to filter table</div>
    </div>
  );
}

function DriverPanel({ title, subtitle, data, color, activeKeyword, onKeywordClick }) {
  const safeData = Array.isArray(data) ? data.slice(0, 10) : [];
  return (
    <div className="rounded-lg border border-white/[0.08] bg-[#09090B] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-[#FAFAFA]">{title}</h3>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>
        </div>
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      </div>
      {safeData.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-xs text-[#A1A1AA]">Insufficient data.</div>
      ) : (
        <div style={{ height: Math.max(210, safeData.length * 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={safeData} layout="vertical" margin={{ top: 2, right: 16, left: 10, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
              <YAxis type="category" dataKey="keyword" width={104} tick={{ fill: '#FAFAFA', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<DriverTooltip color={color} />} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={14} className="cursor-pointer" onClick={(entry) => { if (entry?.keyword && onKeywordClick) onKeywordClick(entry.keyword); }}>
                {safeData.map((entry) => {
                  const isActive = activeKeyword && activeKeyword.toLowerCase() === entry.keyword.toLowerCase();
                  return <Cell key={entry.keyword} fill={isActive ? '#FAFAFA' : color} fillOpacity={activeKeyword ? (isActive ? 1 : 0.3) : 0.9} />;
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
    <section className="saas-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="saas-label mb-1">{t.kwTag}</div>
          <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA]">{t.kwTitle}</h2>
          <p className="text-xs text-[#A1A1AA]">{t.kwSub}</p>
        </div>
        {activeKeyword && (
          <button type="button" onClick={() => onKeywordClick?.('')} className="btn-secondary h-7 px-3 text-xs">
            Filter: {activeKeyword} ×
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <DriverPanel title={t.posDrivers} subtitle={t.posDriversSub} data={posList.length ? posList : positiveKeywords} color="#10B981" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
        <DriverPanel title={t.negDrivers} subtitle={t.negDriversSub} data={negList.length ? negList : negativeKeywords} color="#F43F5E" activeKeyword={activeKeyword} onKeywordClick={onKeywordClick} />
      </div>
    </section>
  );
}
