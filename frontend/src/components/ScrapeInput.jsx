import { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageSquareText,
  Radar,
  Sparkles,
  UploadCloud,
} from 'lucide-react';

const TABS = [
  { id: 'product', label: 'Product URL', icon: Globe },
  { id: 'social', label: 'Social Media', icon: Radar },
  { id: 'text', label: 'Paste Text', icon: MessageSquareText },
  { id: 'csv', label: 'Upload CSV', icon: FileSpreadsheet },
];

const SAMPLE_FEEDBACK_LINES = [
  'Absolutely love the sleek design and super smooth performance every single day!',
  'Battery life is incredible and fast charging saved me twice this week.',
  'Customer support replied within two hours and resolved my issue immediately.',
  'Great value for money compared to more expensive competitors.',
  'Works fine for basic everyday tasks, nothing groundbreaking but acceptable.',
  'Delivery arrived on schedule in standard packaging as described.',
  'Interface feels slightly dated though it gets the job done normally.',
  'App keeps crashing after the latest update and freezes on startup!',
  'Battery drains way too fast and the charger gets uncomfortably warm.',
  'Terrible refund experienceâ€”waiting two weeks with zero support reply.',
  'Build feels flimsy and stopped working properly after light daily use.',
  'Mixed feelings so far: great screen brightness, average speaker volume.',
];

export default function ScrapeInput({
  loading,
  statusText,
  onAnalyzeProduct,
  onAnalyzeSocial,
  onAnalyzeText,
  onAnalyzeCsv,
}) {
  const [mode, setMode] = useState('social');
  const [url, setUrl] = useState('');
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('reddit');
  const [itemCount, setItemCount] = useState(30);
  const [textTitle, setTextTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'product') {
      if (!url.trim()) {
        setError('Enter a product page URL to analyze customer reviews.');
        return;
      }
      onAnalyzeProduct(url.trim(), itemCount);
      return;
    }

    if (mode === 'social') {
      if (!query.trim()) {
        setError('Enter a keyword, brand, or hashtag to track social sentiment.');
        return;
      }
      onAnalyzeSocial(query.trim(), platform, itemCount);
      return;
    }

    if (mode === 'text') {
      const lines = rawText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length >= 2);
      if (lines.length === 0) {
        setError('Paste at least one review or post (one per line).');
        return;
      }
      onAnalyzeText(textTitle.trim() || `Custom Analysis (${lines.length} entries)`, lines);
      return;
    }

    if (mode === 'csv') {
      if (!csvFile) {
        setError('Select or drop a .csv file containing a text, review, or comment column.');
        return;
      }
      onAnalyzeCsv(csvFile);
    }
  };

  const handleFilePick = (file) => {
    setError('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a valid .csv file.');
      return;
    }
    setCsvFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFilePick(event.dataTransfer.files?.[0]);
  };

  const runPreset = (preset) => {
    setError('');
    if (preset === 'iphone') {
      setMode('product');
      const presetUrl = 'https://www.apple.com/shop/buy-iphone/iphone-16-pro';
      setUrl(presetUrl);
      onAnalyzeProduct(presetUrl, 30);
    } else if (preset === 'aijobs') {
      setMode('social');
      setPlatform('reddit');
      setQuery('#AIJobs');
      onAnalyzeSocial('#AIJobs', 'reddit', 30);
    } else {
      setMode('text');
      setTextTitle('Sample Customer Feedback');
      setRawText(SAMPLE_FEEDBACK_LINES.join('\n'));
      onAnalyzeText('Sample Customer Feedback', SAMPLE_FEEDBACK_LINES);
    }
  };

  return (
    <section className="echo-card p-5 sm:p-6">
      <div role="tablist" aria-label="Analysis input modes" className="mb-4 flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => {
              setMode(id);
              setError('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === id
                ? 'border-indigo-400/60 bg-indigo-500/15 text-indigo-200 shadow-sm shadow-indigo-500/20'
                : 'border-slate-400/15 bg-[#090d16]/70 text-slate-400 hover:border-slate-400/30 hover:text-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'product' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              aria-label="Product URL" placeholder="https://www.amazon.com/product-name/dp/..."
              className="echo-input flex-1 px-4 py-3 text-sm"
            />
            <div className="flex items-center gap-3 rounded-xl border border-slate-400/15 bg-[#090d16]/80 px-4 py-2 text-xs text-slate-300">
              <span className="whitespace-nowrap text-slate-400">Items:</span>
              <input
                type="range"
                aria-label="Maximum items to analyze" min={10}
                max={50}
                step={5}
                value={itemCount}
                onChange={(e) => setItemCount(Number(e.target.value))}
                disabled={loading}
                className="w-24 accent-indigo-500"
              />
              <span className="w-6 font-mono font-semibold tabular-nums text-cyan-300">
                {itemCount}
              </span>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Analyze Reviews
            </button>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
              aria-label="Social topic or hashtag" placeholder="Keyword or hashtag (e.g. MacBook Air, #AIJobs, OpenAI)"
              className="echo-input flex-1 px-4 py-3 text-sm"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              disabled={loading}
              aria-label="Social media platform"
              className="echo-input px-3.5 py-3 text-sm font-medium lg:w-40"
            >
              <option value="reddit">Reddit</option>
              <option value="x">X / Twitter</option>
              <option value="instagram">Instagram</option>
            </select>
            <div className="flex items-center gap-3 rounded-xl border border-slate-400/15 bg-[#090d16]/80 px-4 py-2 text-xs text-slate-300">
              <span className="whitespace-nowrap text-slate-400">Posts:</span>
              <input
                type="range"
                aria-label="Maximum items to analyze" min={10}
                max={50}
                step={5}
                value={itemCount}
                onChange={(e) => setItemCount(Number(e.target.value))}
                disabled={loading}
                className="w-24 accent-cyan-500"
              />
              <span className="w-6 font-mono font-semibold tabular-nums text-cyan-300">
                {itemCount}
              </span>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              Track Sentiment
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-3">
            <input
              type="text"
              value={textTitle}
              onChange={(e) => setTextTitle(e.target.value)}
              disabled={loading}
              aria-label="Report title" placeholder="Optional report title (e.g. Q4 Product Survey)"
              className="echo-input w-full px-4 py-2.5 text-sm"
            />
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              disabled={loading}
              rows={4} aria-label="Reviews or social posts text"
              placeholder={
                'Paste one review or social post per line...\n' +
                'Love the display quality and battery lasts two full days!\n' +
                'Latest update broke sync and customer support is unresponsive.'
              }
              className="echo-input w-full resize-y px-4 py-3 text-sm leading-relaxed"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Analyze Text
              </button>
            </div>
          </div>
        )}

        {mode === 'csv' && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
                dragActive
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-500/30 bg-[#090d16]/60 hover:border-indigo-400/50 hover:bg-indigo-500/5'
              }`}
            >
              <UploadCloud className="h-8 w-8 text-cyan-400" />
              <div className="text-sm font-semibold text-slate-200">
                {csvFile ? csvFile.name : 'Drag & drop a .csv file here, or click to browse'}
              </div>
              <div className="text-xs text-slate-400">
                Requires a <code className="rounded bg-slate-800 px-1 py-0.5 text-cyan-300">text</code>,{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-cyan-300">review</code>, or{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-cyan-300">comment</code> column
                (optional <code className="text-slate-300">date</code>, <code className="text-slate-300">author</code>).
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !csvFile}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload &amp; Analyze
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/10 pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Quick try:</span>
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('iphone')}
            className="rounded-full border border-slate-400/15 bg-slate-800/60 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
          >
            Try: iPhone 16 Pro Reviews
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('aijobs')}
            className="rounded-full border border-slate-400/15 bg-slate-800/60 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
          >
            Try: #AIJobs on Reddit
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runPreset('sample')}
            className="rounded-full border border-slate-400/15 bg-slate-800/60 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-200 disabled:opacity-50"
          >
            Try: Sample Customer Feedback
          </button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{statusText || 'Running VADER + TF-IDF sentiment ensemble...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}
    </section>
  );
}
