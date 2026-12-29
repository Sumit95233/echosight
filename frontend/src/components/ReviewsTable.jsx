import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const PAGE_SIZE = 10;
const SENTIMENT_BADGE = {
  Positive: 'bg-[#2DD4A0]/[0.12] text-[#2DD4A0] border-[#2DD4A0]/30',
  Neutral: 'bg-[#E8B86D]/[0.12] text-[#F5D799] border-[#E8B86D]/30',
  Negative: 'bg-[#F43F5E]/[0.12] text-[#FDA4AF] border-[#F43F5E]/30',
};
const CONF_BAR = {
  Positive: 'bg-gradient-to-r from-[#2DD4A0] to-[#10B981]',
  Neutral: 'bg-gradient-to-r from-[#E8B86D] to-[#F5D799]',
  Negative: 'bg-gradient-to-r from-[#E11D48] to-[#FB7185]',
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
  const pageRows = useMemo(() => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), [filtered, safePage]);

  return (
    <section className="solaris-glass overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
        <div>
          <div className="solaris-eyebrow mb-1">{t.tblTag}</div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]">{t.tblTitle}</h2>
          <p className="font-mono text-xs tabular-nums text-[#A8A095]">
            {t.tblShowing} {filtered.length} {t.tblOf} {rows.length}
          </p>
        </div>
        {externalKeyword && (
          <button type="button" onClick={onClearKeyword} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8B86D]/45 bg-[#E8B86D]/15 px-3 py-1 font-mono text-xs font-semibold text-[#F5D799] transition hover:bg-[#E8B86D]/25">
            {externalKeyword} <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0A09]/55 px-5 py-3">
        <div className="inline-flex rounded-full border border-white/[0.08] bg-[#0B0A09]/80 p-0.5">
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSentimentFilter(id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                sentimentFilter === id
                  ? 'bg-gradient-to-r from-[#F5D799] to-[#C88A3E] text-[#0B0A09]'
                  : 'text-[#D6CFC5] hover:text-[#FAF6F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A8A095]" aria-hidden="true" />
            <input type="search" aria-label={t.tblSearch} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.tblSearch} className="solaris-input h-9 w-full max-w-[260px] pl-8 pr-3 text-xs sm:w-64" />
          </div>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort records" className="solaris-input h-9 px-2.5 text-xs">
            <option value="newest" className="bg-[#12100E] text-[#FAF6F0]">{t.sortNewest}</option>
            <option value="confidence" className="bg-[#12100E] text-[#FAF6F0]">{t.sortConf}</option>
            <option value="most_positive" className="bg-[#12100E] text-[#FAF6F0]">{t.sortPos}</option>
            <option value="most_negative" className="bg-[#12100E] text-[#FAF6F0]">{t.sortNeg}</option>
          </select>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#A8A095]">No records match your filter criteria.</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A8A095]">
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
                  const compColor = compound >= 0.05 ? 'text-[#2DD4A0]' : compound <= -0.05 ? 'text-[#F43F5E]' : 'text-[#E8B86D]';
                  return (
                    <motion.tr
                      key={item.id ?? `${safePage}-${idx}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.025, 0.2), duration: 0.2 }}
                      className="border-l-2 border-l-transparent transition hover:border-l-[#E8B86D] hover:bg-white/[0.03]"
                    >
                      <td className="whitespace-nowrap py-3.5 pl-5 pr-4 align-top">
                        <div className="text-[13px] font-semibold text-[#FAF6F0]">{item.author || 'Anonymous'}</div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#A8A095]">{item.item_date}</div>
                        {item.rating != null && (
                          <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#D97706]">
                            <Star className="h-3 w-3 fill-[#D97706]" aria-hidden="true" />
                            {item.rating}
                          </div>
                        )}
                      </td>
                      <td className="max-w-lg py-3.5 pr-4 align-top">
                        <p className="text-[13px] leading-relaxed text-[#E7E1D8]">{item.raw_text}</p>
                        {(item.keywords || []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.keywords.slice(0, 5).map((kw) => (
                              <span key={kw} className="rounded border border-white/[0.08] bg-[#0B0A09]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#F5D799]">
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${SENTIMENT_BADGE[item.sentiment] || SENTIMENT_BADGE.Neutral}`}>
                          {t.moodMap[item.sentiment] || item.sentiment}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 align-top text-xs text-[#D6CFC5]">
                        {t.emotionMap[item.emotion_tag] || item.emotion_tag}
                      </td>
                      <td className="w-28 py-3.5 pr-4 align-top">
                        <div className="font-mono text-xs font-semibold tabular-nums text-[#FAF6F0]">{confPct}%</div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                          <div className={`h-full rounded-full ${CONF_BAR[item.sentiment] || 'bg-[#E8B86D]'}`} style={{ width: `${confPct}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap py-3.5 pr-5 text-right align-top font-mono text-xs font-bold tabular-nums ${compColor}`}>
                        {compound > 0 ? '+' : ''}{compound.toFixed(2)}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3 text-xs text-[#A8A095]">
            <span className="font-mono tabular-nums">Page {safePage} / {totalPages}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-titanium inline-flex h-8 items-center gap-1 px-3 text-xs"><ChevronLeft className="h-3.5 w-3.5" /> {t.prev}</button>
              <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn-titanium inline-flex h-8 items-center gap-1 px-3 text-xs">{t.next} <ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
