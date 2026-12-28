import { useState } from 'react';
import {
  Database,
  Globe,
  Loader2,
  MessageSquareText,
  Search,
  Sparkles,
} from 'lucide-react';

const MODES = [
  { id: 'social', label: 'Social Topic', icon: Search },
  { id: 'product', label: 'Product URL', icon: Globe },
  { id: 'text', label: 'Paste Reviews', icon: MessageSquareText },
];

const TOPIC_PRESETS = ['AirPods Pro', 'iPhone 16', 'Steam Deck', 'Mechanical Keyboard'];

export default function ScrapeInput({ onAnalyze, onLoadSample, loading }) {
  const [mode, setMode] = useState('social');
  const [target, setTarget] = useState('');
  const [rawText, setRawText] = useState('');
  const [maxItems, setMaxItems] = useState(30);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    if (mode === 'text') {
      const lines = rawText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length >= 3);
      if (lines.length === 0) {
        setValidationError('Paste at least one review line (3+ characters each).');
        return;
      }
      onAnalyze({
        target: target.trim() || `Manual Batch (${lines.length} reviews)`,
        sourceType: 'text',
        texts: lines,
        maxItems: Math.max(5, Math.min(100, lines.length)),
      });
      return;
    }

    const trimmed = target.trim();
    if (!trimmed) {
      setValidationError(
        mode === 'product'
          ? 'Enter a public product page URL starting with http:// or https://.'
          : 'Enter a product, brand, or topic keyword to scan social sentiment.'
      );
      return;
    }

    if (mode === 'product' && !/^https?:\/\//i.test(trimmed)) {
      setValidationError('Product URL must start with http:// or https://.');
      return;
    }

    onAnalyze({ target: trimmed, sourceType: mode, maxItems });
  };

  const applyPreset = (topic) => {
    setMode('social');
    setTarget(topic);
    setValidationError('');
  };

  return (
    <section className="panel" aria-label="Sentiment analyzer input">
      <div className="mode-tabs" role="tablist">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={`mode-btn ${mode === id ? 'active' : ''}`}
            onClick={() => {
              setMode(id);
              setValidationError('');
            }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {mode === 'text' ? (
          <>
            <input
              type="text"
              className="text-input"
              style={{ width: '100%', marginBottom: 10 }}
              placeholder="Optional label (e.g. Sony WH-1000XM5 customer emails)"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              disabled={loading}
            />
            <textarea
              className="text-area"
              placeholder={
                'Paste one review or comment per line...\n' +
                'Battery life is incredible and noise cancellation blocks traffic.\n' +
                'App keeps crashing after the latest firmware update.'
              }
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              disabled={loading}
            />
          </>
        ) : (
          <div className="input-row">
            <input
              type={mode === 'product' ? 'url' : 'text'}
              className="text-input grow"
              placeholder={
                mode === 'product'
                  ? 'https://example.com/product-page-with-reviews'
                  : 'Search Reddit & Hacker News (e.g. MacBook Air M4, Notion AI)'
              }
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {loading ? 'Analyzing...' : 'Analyze Sentiment'}
            </button>
          </div>
        )}

        <div className="controls-footer">
          <div className="presets">
            {mode !== 'text' && (
              <>
                <span className="preset-label">Try:</span>
                {TOPIC_PRESETS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className="chip-btn"
                    onClick={() => applyPreset(topic)}
                    disabled={loading}
                  >
                    {topic}
                  </button>
                ))}
              </>
            )}
            <button
              type="button"
              className="chip-btn"
              onClick={onLoadSample}
              disabled={loading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Database size={12} />
              Sample Dataset
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {mode !== 'text' && (
              <label className="limit-control">
                <span>Max items:</span>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={5}
                  value={maxItems}
                  onChange={(e) => setMaxItems(Number(e.target.value))}
                  disabled={loading}
                />
                <span className="mono tabular">{maxItems}</span>
              </label>
            )}
            {mode === 'text' && (
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {loading ? 'Analyzing...' : 'Analyze Reviews'}
              </button>
            )}
          </div>
        </div>
      </form>

      {validationError && (
        <div className="notice-banner error" role="alert">
          <span>{validationError}</span>
        </div>
      )}
    </section>
  );
}
