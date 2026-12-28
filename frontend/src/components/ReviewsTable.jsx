import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Star } from 'lucide-react';

const PAGE_SIZE = 10;
const SENTIMENT_FILTERS = ['all', 'positive', 'neutral', 'negative'];
const CONF_COLORS = {
  positive: '#10b981',
  neutral: '#f59e0b',
  negative: '#f43f5e',
};

export default function ReviewsTable({ reviews }) {
  const safeReviews = useMemo(() => (Array.isArray(reviews) ? reviews : []), [reviews]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filter, query, sortBy, safeReviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = safeReviews.filter((item) => {
      if (filter !== 'all' && item.sentiment !== filter) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        (item.source || '').toLowerCase().includes(q) ||
        (item.keywords || []).some((kw) => kw.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === 'conf_desc') {
      sorted.sort((a, b) => Number(b.confidence) - Number(a.confidence));
    } else if (sortBy === 'conf_asc') {
      sorted.sort((a, b) => Number(a.confidence) - Number(b.confidence));
    } else if (sortBy === 'date_asc') {
      sorted.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    } else {
      sorted.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    }
    return sorted;
  }, [safeReviews, filter, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="panel full-width-panel" aria-label="Analyzed reviews explorer">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Analyzed Reviews</h2>
          <p className="panel-subtitle">
            Showing {filtered.length} of {safeReviews.length} predicted records
          </p>
        </div>
      </div>

      <div className="table-toolbar">
        <div className="filter-pills">
          {SENTIMENT_FILTERS.map((label) => (
            <button
              key={label}
              type="button"
              className={`filter-pill ${filter === label ? 'active' : ''}`}
              onClick={() => setFilter(label)}
              style={{ textTransform: 'capitalize' }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-dim)',
              }}
            />
            <input
              type="search"
              className="text-input"
              placeholder="Search text, keyword, author..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ padding: '8px 12px 8px 32px', fontSize: '0.84rem', minWidth: 220 }}
            />
          </div>

          <select
            className="select-input"
            aria-label="Sort reviews"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{ padding: '8px 10px', fontSize: '0.84rem' }}
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="conf_desc">Highest confidence</option>
            <option value="conf_asc">Lowest confidence</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state" style={{ padding: '36px 16px' }}>
          <p style={{ margin: 0 }}>No reviews match your current filter.</p>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="reviews-table">
              <thead>
                <tr>
                  <th>Review &amp; Keywords</th>
                  <th>Sentiment</th>
                  <th>Confidence</th>
                  <th>Source</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row, idx) => {
                  const pct = Math.round(Number(row.confidence || 0) * 100);
                  return (
                    <tr key={row.id ?? `${safePage}-${idx}`}>
                      <td>
                        <p className="review-text">{row.text}</p>
                        <div className="kw-row">
                          <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)' }}>
                            {row.author || 'Anonymous'}
                          </span>
                          {row.rating != null && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 2,
                                fontSize: '0.73rem',
                                color: '#fbbf24',
                              }}
                            >
                              <Star size={11} fill="#fbbf24" />
                              {row.rating}
                            </span>
                          )}
                          {(row.keywords || []).slice(0, 4).map((kw) => (
                            <span key={kw} className="kw-chip">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`sentiment-badge ${row.sentiment}`}>
                          {row.sentiment}
                        </span>
                      </td>
                      <td className="confidence-cell">
                        <span className="mono tabular" style={{ fontSize: '0.8rem' }}>
                          {pct}%
                        </span>
                        <div className="conf-bar">
                          <div
                            className="conf-fill"
                            style={{
                              width: `${pct}%`,
                              background: CONF_COLORS[row.sentiment] || 'var(--accent)',
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {row.source}
                      </td>
                      <td
                        className="mono tabular"
                        style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: '0.8rem' }}
                      >
                        {row.date}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="page-btns">
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
