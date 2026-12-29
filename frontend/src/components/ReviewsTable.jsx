import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const PAGE_SIZE = 10;
const SENTIMENT_BADGE = {
  Positive: 'bg-[#34d399]/14 text-[#6ee7b7] border-[#34d399]/35',
  Neutral: 'bg-[#fbbf24]/14 text-[#fde68a] border-[#fbbf24]/35',
  Negative: 'bg-[#fb7185]/14 text-[#fda4af] border-[#fb7185]/35',
};
const CONF_BAR = {
  Positive: 'bg-gradient-to-r from-[#10b981] to-[#5eead4]',
  Neutral: 'bg-gradient-to-r from-[#f59e0b] to-[#fde68a]',
  Negative: 'bg-gradient-to-r from-[#e11d48] to-[#fda4af]',
};
const EMOTION_BADGE = {
  Joy: 'bg-[#34d399]/12 text-[#a7f3d0]',
  Trust: 'bg-[#a78bfa]/14 text-[#ddd6fe]',
  Neutral: 'bg-white/[0.06] text-slate-300',
  Frustration: 'bg-[#fbbf24]/12 text-[#fde68a]',
  Disappointment: 'bg-[#fdba74]/14 text-[#fed7aa]',
  Anger: 'bg-[#fb7185]/14 text-[#fecdd3]',
};

export default function ReviewsTable({ items, externalKeyword, onClearKeyword }) {
  const { t } = useLanguage();
  const rows = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const [sentimentFilter, setSentimentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [sentimentFilter, search, sortBy, externalKeyword, rows]);

  const filters = [
    { id: 'All', label: t.filterAll },
    { id: 'Positive', label: t.filterPos },
    { id: 'Neutral', label: t.filterNeu },
    { id: 'Negative', label: t.filterNeg },
  ];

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
    if (sortBy === 'confidence') sorted.sort((a, b) => Number(b.confidence) - Number(a.confidence));
    else if (sortBy === 'most_positive') sorted.sort((a, b) => Number(b.vader_compound) - Number(a.vader_compound));
    else if (sortBy === 'most_negative') sorted.sort((a, b) => Number(a.vader_compound) - Number(b.vader_compound));
    else sorted.sort((a, b) => String(b.item_date).localeCompare(String(a.item_date)));
    return sorted;
  }, [rows, sentimentFilter, search, sortBy, externalKeyword]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="glass-panel p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow-soft mb-1 text-[#c4b5fd]">{t.tblTag}</div>
          <h2 className="text-lg font-bold tracking-[-0.02em] text-white">{t.tblTitle}</h2>
          <p className="text-xs text-slate-400">{t.tblShowing} {filtered.length} {t.tblOf} {rows.length}</p>
        </div>
        {externalKeyword && (
          <button type="button" onClick={onClearKeyword} className="inline-flex items-center gap-1.5 rounded-full border border-[#c4b5fd]/45 bg-[#a78bfa]/18 px-3.5 py-1 text-xs font-semibold text-[#ede9fe] transition hover:bg-[#a78bfa]/28">
            {externalKeyword} <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSentimentFilter(id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                sentimentFilter === id
                  ? 'border-white bg-gradient-to-b from-white to-[#e6ebf5] text-[#090b12] shadow-[0_6px_18px_-6px_rgba(255,255,255,0.4)]'
                  : 'border-white/[0.1] bg-white/[0.04] text-slate-300 hover:border-white/[0.22] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input type="search" aria-label={t.tblSearch} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.tblSearch} className="glass-input w-56 py-2 pl-9 pr-3 text-xs sm:text-sm" />
          </div>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort reviews" className="glass-input px-3 py-2 text-xs font-medium">
            <option value="newest" className="bg-[#0e101b] text-slate-100">{t.sortNewest}</option>
            <option value="confidence" className="bg-[#0e101b] text-slate-100">{t.sortConf}</option>
            <option value="most_positive" className="bg-[#0e101b] text-slate-100">{t.sortPos}</option>
            <option value="most_negative" className="bg-[#0e101b] text-slate-100">{t.sortNeg}</option>
          </select>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">No reviews match your filter.</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.09] text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  <th className="py-3 pl-3 pr-4">{t.colAuthor}</th>
                  <th className="py-3 pr-4">{t.colText}</th>
                  <th className="py-3 pr-4">{t.colMood}</th>
                  <th className="py-3 pr-4">{t.colFeeling}</th>
                  <th className="py-3 pr-4">{t.colSure}</th>
                  <th className="py-3 pr-2 text-right">{t.colScore}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pageRows.map((item, idx) => {
                  const confPct = Math.round(Number(item.confidence || 0) * 100);
                  const compound = Number(item.vader_compound || 0);
                  const compColor = compound >= 0.05 ? 'text-[#6ee7b7]' : compound <= -0.05 ? 'text-[#fda4af]' : 'text-slate-400';
                  return (
                    <tr key={item.id ?? `${safePage}-${idx}`} className="border-l-2 border-l-transparent transition hover:border-l-[#c4b5fd] hover:bg-white/[0.03]">
                      <td className="whitespace-nowrap py-3.5 pl-3 pr-4 align-top">
                        <div className="text-xs font-semibold text-white">{item.author || 'Anonymous'}</div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">{item.item_date}</div>
                        {item.rating != null && (
                          <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#fbbf24]">
                            <Star className="h-3 w-3 fill-[#fbbf24]" aria-hidden="true" />
                            {item.rating}
                          </div>
                        )}
                      </td>
                      <td className="max-w-lg py-3.5 pr-4 align-top">
                        <p className="text-xs leading-relaxed text-slate-200 sm:text-[13px]">{item.raw_text}</p>
                        {(item.keywords || []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.keywords.slice(0, 5).map((kw) => (
                              <span key={kw} className="rounded-md border border-white/[0.09] bg-white/[0.045] px-2 py-0.5 font-mono text-[10px] text-slate-300">{kw}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SENTIMENT_BADGE[item.sentiment] || SENTIMENT_BADGE.Neutral}`}>
                          {t.moodMap[item.sentiment] || item.sentiment}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${EMOTION_BADGE[item.emotion_tag] || EMOTION_BADGE.Neutral}`}>
                          {t.emotionMap[item.emotion_tag] || item.emotion_tag}
                        </span>
                      </td>
                      <td className="w-28 py-3.5 pr-4 align-top">
                        <div className="font-mono text-xs font-semibold tabular-nums text-white">{confPct}%</div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div className={`h-full rounded-full ${CONF_BAR[item.sentiment] || 'bg-[#a78bfa]'}`} style={{ width: `${confPct}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap py-3.5 pr-2 text-right align-top font-mono text-xs font-bold tabular-nums ${compColor}`}>
                        {compound > 0 ? '+' : ''}{compound.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5 text-xs text-slate-400">
            <span className="font-mono tabular-nums">{safePage} / {totalPages}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#c4b5fd]/55 hover:text-white disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> {t.prev}</button>
              <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#c4b5fd]/55 hover:text-white disabled:opacity-40">{t.next} <ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
