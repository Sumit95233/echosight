import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';

export default function History({
  items,
  loading,
  error,
  onRefresh,
  onOpen,
  onDelete,
}) {
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.target.toLowerCase().includes(q) ||
        item.source_type.toLowerCase().includes(q) ||
        item.data_origin.toLowerCase().includes(q)
    );
  }, [items, query]);

  const confirmDelete = async (id) => {
    await onDelete(id);
    setPendingDelete(null);
  };

  return (
    <main className="page-container">
      <div className="panel-header" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
            Analysis History
          </h1>
          <p className="panel-subtitle">
            Revisit or remove persisted sentiment runs stored in SQLite
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onRefresh} disabled={loading}>
          {loading ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
          Refresh
        </button>
      </div>

      <div className="input-row" style={{ marginBottom: 12 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-dim)',
            }}
          />
          <input
            type="search"
            className="text-input"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Filter runs by target, source, or origin..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="notice-banner error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {!loading && filtered.length === 0 ? (
        <section className="panel full-width-panel">
          <div className="empty-state">
            <div className="empty-icon">
              <Clock size={22} />
            </div>
            <h3>No saved runs yet</h3>
            <p>
              Run a sentiment analysis from the Dashboard to save it here for quick comparison.
            </p>
          </div>
        </section>
      ) : (
        <div className="history-grid">
          {filtered.map((run) => {
            const score = Number(run.sentiment_score ?? 0);
            const scorePrefix = score > 0 ? '+' : '';
            const scoreColor =
              score >= 15 ? 'var(--pos)' : score <= -15 ? 'var(--neg)' : 'var(--neu)';
            return (
              <article key={run.id} className="history-card">
                <div className="history-meta">
                  <h2 className="history-title">{run.target}</h2>
                  <div className="history-sub">
                    <span className={`origin-badge ${run.data_origin}`}>
                      {run.data_origin.replace('_', ' ')}
                    </span>
                    <span>{run.total_reviews} reviews</span>
                    <span className="mono tabular" style={{ color: scoreColor, fontWeight: 700 }}>
                      Score {scorePrefix}{score}
                    </span>
                    <span>
                      {run.created_at ? new Date(run.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                </div>

                <div className="mini-stack" aria-label="Sentiment breakdown bar">
                  <div className="stack-bar">
                    <div
                      style={{ width: `${run.positive_pct}%`, background: 'var(--pos)' }}
                      title={`Positive ${run.positive_pct}%`}
                    />
                    <div
                      style={{ width: `${run.neutral_pct}%`, background: 'var(--neu)' }}
                      title={`Neutral ${run.neutral_pct}%`}
                    />
                    <div
                      style={{ width: `${run.negative_pct}%`, background: 'var(--neg)' }}
                      title={`Negative ${run.negative_pct}%`}
                    />
                  </div>
                  <div className="stack-labels tabular">
                    <span style={{ color: '#34d399' }}>{run.positive_pct}% pos</span>
                    <span style={{ color: '#fbbf24' }}>{run.neutral_pct}% neu</span>
                    <span style={{ color: '#fb7185' }}>{run.negative_pct}% neg</span>
                  </div>
                </div>

                <div className="history-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '8px 13px', fontSize: '0.82rem' }}
                    onClick={() => onOpen(run.id)}
                  >
                    Open
                    <ArrowUpRight size={14} />
                  </button>

                  {pendingDelete === run.id ? (
                    <>
                      <button
                        type="button"
                        className="btn-danger-ghost"
                        style={{
                          background: 'var(--neg-soft)',
                          color: '#fda4af',
                          borderColor: 'rgba(244,63,94,0.45)',
                        }}
                        onClick={() => confirmDelete(run.id)}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="btn-danger-ghost"
                        onClick={() => setPendingDelete(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Delete run"
                      aria-label={`Delete run ${run.id}`}
                      onClick={() => setPendingDelete(run.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
