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
      <div className="font-mono font-bold text-slate-100">{row.keyword}</div>
      <div className="mt-1 flex items-center justify-between gap-4 text-slate-300">
        <span>Mentions</span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>
          {row.count}
        </span>
      </div>
      <div className="mt-1 text-[10px] text-slate-400">Click bar to filter reviews</div>
    </div>
  );
}

function DriverPanel({ title, subtitle, data, color, activeKeyword, onKeywordClick }) {
  const safeData = Array.isArray(data) ? data.slice(0, 10) : [];

  return (
    <div className="rounded-xl border border-slate-400/10 bg-[#090d16]/55 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">{title}</h3>
          <p className="text-[11px] text-slate-400">{subtitle}</p>
        </div>
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>

      {safeData.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-slate-500">
          No dominant keywords extracted.
        </div>
      ) : (
        <div style={{ height: Math.max(220, safeData.length * 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={safeData}
              layout="vertical"
              margin={{ top: 2, right: 18, left: 10, bottom: 2 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="rgba(148,163,184,0.1)"
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="keyword"
                width={98}
                tick={{ fill: '#e2e8f0', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                content={<DriverTooltip color={color} />}
              />
              <Bar
                dataKey="count"
                radius={[0, 6, 6, 0]}
                barSize={18}
                className="cursor-pointer"
                onClick={(entry) => {
                  if (entry?.keyword && onKeywordClick) {
                    onKeywordClick(entry.keyword);
                  }
                }}
              >
                {safeData.map((entry) => {
                  const isActive =
                    activeKeyword &&
                    activeKeyword.toLowerCase() === entry.keyword.toLowerCase();
                  return (
                    <Cell
                      key={entry.keyword}
                      fill={color}
                      fillOpacity={activeKeyword ? (isActive ? 1 : 0.42) : 0.9}
                    />
                  );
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
  const tokens = String(label)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !noise.has(t));
  return new Set(tokens);
}

export default function KeywordChart({
  positiveKeywords,
  negativeKeywords,
  sourceLabel,
  activeKeyword,
  onKeywordClick,
}) {
  const excluded = buildExcludedSet(sourceLabel);
  const posList = (positiveKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));
  const negList = (negativeKeywords || []).filter((k) => !excluded.has(String(k.keyword).toLowerCase()));
  return (
    <section className="echo-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-50">Keyword Drivers</h2>
          <p className="text-xs text-slate-400">
            Click any keyword bar to filter matching reviews and posts below
          </p>
        </div>
        {activeKeyword && (
          <button
            type="button"
            onClick={() => onKeywordClick?.('')}
            className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            Clear filter: &ldquo;{activeKeyword}&rdquo; ×
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DriverPanel
          title="Top Positive Drivers"
          subtitle="Terms most frequently tied to praise & satisfaction"
          data={posList.length ? posList : positiveKeywords}
          color="#10b981"
          activeKeyword={activeKeyword}
          onKeywordClick={onKeywordClick}
        />
        <DriverPanel
          title="Top Negative Drivers"
          subtitle="Terms most frequently tied to complaints & friction"
          data={negList.length ? negList : negativeKeywords}
          color="#f43f5e"
          activeKeyword={activeKeyword}
          onKeywordClick={onKeywordClick}
        />
      </div>
    </section>
  );
}
