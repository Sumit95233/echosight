import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const PAGE_SIZE = 10;
const SENTIMENT_BADGE = {
  Positive: 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/25',
  Neutral: 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/25',
  Negative: 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/25',
};
const CONF_BAR = {
  Positive: 'bg-[#10B981]',
  Neutral: 'bg-[#F59E0B]',
  Negative: 'bg-[#F43F5E]',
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
    <section className="saas-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
        <div>
          <div className="saas-label mb-1">{t.tblTag}</div>
          <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA]">{t.tblTitle}</h2>
          <p className="text-xs tabular-nums text-[#A1A1AA]">
            {t.tblShowing} {filtered.length} {t.tblOf} {rows.length}
          </p>
        </div>
        {externalKeyword && (
          <button type="button" onClick={onClearKeyword} className="btn-secondary inline-flex h-7 items-center gap-1.5 px-3 text-xs">
            Filter: {externalKeyword} <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0D0D0F] px-5 py-3">
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#09090B] p-0.5">
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSentimentFilter(id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                sentimentFilter === id
                  ? 'bg-[#18181B] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" aria-hidden="true" />
            <input type="search" aria-label={t.tblSearch} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.tblSearch} className="saas-input h-8 w-56 pl-8 pr-3 text-xs" />
          </div>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort records" className="saas-input h-8 px-2.5 text-xs">
            <option value="newest" className="bg-[#111113] text-[#FAFAFA]">{t.sortNewest}</option>
            <option value="confidence" className="bg-[#111113] text-[#FAFAFA]">{t.sortConf}</option>
            <option value="most_positive" className="bg-[#111113] text-[#FAFAFA]">{t.sortPos}</option>
            <option value="most_negative" className="bg-[#111113] text-[#FAFAFA]">{t.sortNeg}</option>
          </select>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#A1A1AA]">No records match the active filters.</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                  <th className="py-3 pl-5 pr-4">{t.colAuthor}</th>
                  <th className="py-3 pr-4">{t.colText}</th>
                  <th className="py-3 pr-4">{t.colMood}</th>
                  <th className="py-3 pr-4">{t.colFeeling}</th>
                  <th className="py-3 pr-4">{t.colSure}</th>
                  <th className="py-3 pr-5 text-right">{t.colScore}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pageRows.map((item, idx) => {
                  const confPct = Math.round(Number(item.confidence || 0) * 100);
                  const compound = Number(item.vader_compound || 0);
                  const compColor = compound >= 0.05 ? 'text-[#10B981]' : compound <= -0.05 ? 'text-[#F43F5E]' : 'text-[#A1A1AA]';
                  return (
                    <tr key={item.id ?? `${safePage}-${idx}`} className="transition-colors hover:bg-white/[0.025]">
                      <td className="whitespace-nowrap py-3.5 pl-5 pr-4 align-top">
                        <div className="text-[13px] font-medium text-[#FAFAFA]">{item.author || 'Anonymous'}</div>
                        <div className="mt-0.5 text-[11px] tabular-nums text-[#A1A1AA]">{item.item_date}</div>
                        {item.rating != null && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-[#F59E0B]">
                            <Star className="h-3 w-3 fill-[#F59E0B]" aria-hidden="true" />
                            {item.rating}
                          </div>
                        )}
                      </td>
                      <td className="max-w-lg py-3.5 pr-4 align-top">
                        <p className="text-[13px] leading-relaxed text-[#E4E4E7]">{item.raw_text}</p>
                        {(item.keywords || []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.keywords.slice(0, 5).map((kw) => (
                              <span key={kw} className="rounded border border-white/[0.08] bg-[#09090B] px-1.5 py-0.5 text-[11px] text-[#A1A1AA]">
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SENTIMENT_BADGE[item.sentiment] || SENTIMENT_BADGE.Neutral}`}>
                          {t.moodMap[item.sentiment] || item.sentiment}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span className="text-xs text-[#A1A1AA]">
                          {t.emotionMap[item.emotion_tag] || item.emotion_tag}
                        </span>
                      </td>
                      <td className="w-28 py-3.5 pr-4 align-top">
                        <div className="text-xs font-medium tabular-nums text-[#FAFAFA]">{confPct}%</div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div className={`h-full rounded-full ${CONF_BAR[item.sentiment] || 'bg-[#A1A1AA]'}`} style={{ width: `${confPct}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap py-3.5 pr-5 text-right align-top text-xs font-medium tabular-nums ${compColor}`}>
                        {compound > 0 ? '+' : ''}{compound.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3 text-xs text-[#A1A1AA]">
            <span className="tabular-nums">Page {safePage} of {totalPages}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary inline-flex h-7 items-center gap-1 px-2.5 text-xs"><ChevronLeft className="h-3.5 w-3.5" /> {t.prev}</button>
              <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn-secondary inline-flex h-7 items-center gap-1 px-2.5 text-xs">{t.next} <ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
