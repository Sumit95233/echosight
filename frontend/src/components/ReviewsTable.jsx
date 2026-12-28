import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react';

const PAGE_SIZE = 10;
const FILTERS = ['All', 'Positive', 'Neutral', 'Negative'];

const SENTIMENT_BADGE = {
  Positive: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Neutral: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Negative: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const CONF_BAR = {
  Positive: 'bg-emerald-400',
  Neutral: 'bg-amber-400',
  Negative: 'bg-rose-400',
};

const EMOTION_BADGE = {
  Joy: 'bg-emerald-500/10 text-emerald-200',
  Trust: 'bg-cyan-500/10 text-cyan-200',
  Neutral: 'bg-slate-700/60 text-slate-300',
  Frustration: 'bg-amber-500/10 text-amber-200',
  Disappointment: 'bg-pink-500/10 text-pink-200',
  Anger: 'bg-rose-500/15 text-rose-200',
};

export default function ReviewsTable({ items, externalKeyword, onClearKeyword }) {
  const rows = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const [sentimentFilter, setSentimentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [sentimentFilter, search, sortBy, externalKeyword, rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const kwFilter = (externalKeyword || '').trim().toLowerCase();

    const list = rows.filter((item) => {
      if (sentimentFilter !== 'All' && item.sentiment !== sentimentFilter) return false;
      if (kwFilter) {
        const matchesKw = (item.keywords || []).some((k) => k.toLowerCase().includes(kwFilter));
        const matchesText = item.raw_text.toLowerCase().includes(kwFilter);
        if (!matchesKw && !matchesText) return false;
      }
      if (!q) return true;
      return (
        item.raw_text.toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        (item.emotion_tag || '').toLowerCase().includes(q) ||
        (item.keywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === 'confidence') {
      sorted.sort((a, b) => Number(b.confidence) - Number(a.confidence));
    } else if (sortBy === 'most_positive') {
      sorted.sort((a, b) => Number(b.vader_compound) - Number(a.vader_compound));
    } else if (sortBy === 'most_negative') {
      sorted.sort((a, b) => Number(a.vader_compound) - Number(b.vader_compound));
    } else {
      sorted.sort((a, b) => String(b.item_date).localeCompare(String(a.item_date)));
    }
    return sorted;
  }, [rows, sentimentFilter, search, sortBy, externalKeyword]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="echo-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-50">Analyzed Reviews &amp; Posts</h2>
          <p className="text-xs text-slate-400">
            Showing {filtered.length} of {rows.length} classified items
          </p>
        </div>

        {externalKeyword && (
          <button
            type="button"
            onClick={onClearKeyword}
            className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            Keyword: {externalKeyword}
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => setSentimentFilter(label)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                sentimentFilter === label
                  ? 'border-indigo-400 bg-indigo-500 text-white shadow-sm shadow-indigo-500/25'
                  : 'border-slate-400/15 bg-[#090d16] text-slate-400 hover:border-slate-400/30 hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search text or author..."
              className="echo-input w-56 py-2 pl-9 pr-3 text-xs sm:text-sm"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort reviews"
            className="echo-input px-3 py-2 text-xs font-medium sm:text-sm"
          >
            <option value="newest">Newest</option>
            <option value="confidence">Highest Confidence</option>
            <option value="most_positive">Most Positive</option>
            <option value="most_negative">Most Negative</option>
          </select>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          No items match your active filters.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/15 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Author &amp; Date</th>
                  <th className="py-3 pr-4">Review / Post</th>
                  <th className="py-3 pr-4">Sentiment</th>
                  <th className="py-3 pr-4">Emotion</th>
                  <th className="py-3 pr-4">Confidence</th>
                  <th className="py-3 text-right">Compound</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {pageRows.map((item, idx) => {
                  const confPct = Math.round(Number(item.confidence || 0) * 100);
                  const compound = Number(item.vader_compound || 0);
                  const compColor =
                    compound >= 0.05
                      ? 'text-emerald-400'
                      : compound <= -0.05
                        ? 'text-rose-400'
                        : 'text-slate-400';

                  return (
                    <tr key={item.id ?? `${safePage}-${idx}`} className="transition hover:bg-slate-800/35">
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <div className="text-xs font-semibold text-slate-200">
                          {item.author || 'Anonymous'}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                          {item.item_date}
                        </div>
                        {item.rating != null && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                            <Star className="h-3 w-3 fill-amber-300" />
                            {item.rating}
                          </div>
                        )}
                      </td>

                      <td className="max-w-lg py-3.5 pr-4 align-top">
                        <p className="text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                          {item.raw_text}
                        </p>
                        {(item.keywords || []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.keywords.slice(0, 5).map((kw) => (
                              <span
                                key={kw}
                                className="rounded-md border border-slate-500/20 bg-slate-800/70 px-2 py-0.5 text-[10px] font-medium text-cyan-200/90"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            SENTIMENT_BADGE[item.sentiment] || SENTIMENT_BADGE.Neutral
                          }`}
                        >
                          {item.sentiment}
                        </span>
                      </td>

                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            EMOTION_BADGE[item.emotion_tag] || EMOTION_BADGE.Neutral
                          }`}
                        >
                          {item.emotion_tag}
                        </span>
                      </td>

                      <td className="w-28 py-3.5 pr-4 align-top">
                        <div className="font-mono text-xs font-semibold tabular-nums text-slate-200">
                          {confPct}%
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${CONF_BAR[item.sentiment] || 'bg-indigo-400'}`}
                            style={{ width: `${confPct}%` }}
                          />
                        </div>
                      </td>

                      <td
                        className={`whitespace-nowrap py-3.5 text-right align-top font-mono text-xs font-bold tabular-nums ${compColor}`}
                      >
                        {compound > 0 ? '+' : ''}
                        {compound.toFixed(3)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/10 pt-3.5 text-xs text-slate-400">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-400/20 bg-slate-800/70 px-3 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-400/20 bg-slate-800/70 px-3 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
