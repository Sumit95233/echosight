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
  { id: 'social', label: 'Social Stream', icon: Radar },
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
  'Terrible refund experience—waiting two weeks with zero support reply.',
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
    <section className="signal-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow text-[#c6ff00]">01 // Signal Ingestion</span>
        <div role="tablist" aria-label="Analysis input modes" className="flex flex-wrap gap-1.5">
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                mode === id
                  ? 'border-[#c6ff00]/60 bg-[#c6ff00]/15 text-[#c6ff00]'
                  : 'border-white/10 bg-[#060608]/80 text-zinc-400 hover:border-white/25 hover:text-zinc-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'product' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              type="text"
              aria-label="Product URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              placeholder="https://www.amazon.com/product-name/dp/..."
              className="signal-input flex-1 px-4 py-3 text-sm"
            />
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#060608]/90 px-4 py-2 font-mono text-xs text-zinc-300">
              <span className="whitespace-nowrap text-zinc-500">QTY</span>
              <input type="range" aria-label="Maximum items to analyze" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#c6ff00]" />
              <span className="w-6 font-bold tabular-nums text-[#c6ff00]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Scan Reviews
            </button>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              type="text"
              aria-label="Social topic or hashtag"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
              placeholder="Track brand, product, or #hashtag (e.g. MacBook Air, #AIJobs)"
              className="signal-input flex-1 px-4 py-3 text-sm"
            />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={loading} aria-label="Social media platform" className="signal-input px-3.5 py-3 text-sm font-medium lg:w-40">
              <option value="reddit">Reddit</option>
              <option value="x">X / Twitter</option>
              <option value="instagram">Instagram</option>
            </select>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#060608]/90 px-4 py-2 font-mono text-xs text-zinc-300">
              <span className="whitespace-nowrap text-zinc-500">QTY</span>
              <input type="range" aria-label="Maximum items to analyze" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#c6ff00]" />
              <span className="w-6 font-bold tabular-nums text-[#c6ff00]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              Lock Signal
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-3">
            <input type="text" aria-label="Report title" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} disabled={loading} placeholder="Optional report label (e.g. Q4 Beta Feedback)" className="signal-input w-full px-4 py-2.5 text-sm" />
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} disabled={loading} rows={4} aria-label="Reviews or social posts text" placeholder="Paste one review or social post per line..." className="signal-input w-full resize-y px-4 py-3 text-sm leading-relaxed" />
            <div className="flex justify-end">
              <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Run Classifier
              </button>
            </div>
          </div>
        )}

        {mode === 'csv' && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
                dragActive ? 'border-[#c6ff00] bg-[#c6ff00]/10' : 'border-white/15 bg-[#060608]/70 hover:border-[#c6ff00]/50 hover:bg-[#c6ff00]/[0.04]'
              }`}
            >
              <UploadCloud className="h-8 w-8 text-[#c6ff00]" aria-hidden="true" />
              <div className="text-sm font-semibold text-zinc-100">
                {csvFile ? csvFile.name : 'Drop a .csv dataset here, or click to browse'}
              </div>
              <div className="text-xs text-zinc-400">
                Needs a <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#c6ff00]">text</code>,{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#c6ff00]">review</code>, or{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#c6ff00]">comment</code> column.
              </div>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFilePick(e.target.files?.[0])} />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={loading || !csvFile} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload &amp; Score
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">Presets:</span>
          <button type="button" disabled={loading} onClick={() => runPreset('iphone')} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] font-medium text-zinc-300 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00] disabled:opacity-50">iPhone 16 Pro</button>
          <button type="button" disabled={loading} onClick={() => runPreset('aijobs')} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] font-medium text-zinc-300 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00] disabled:opacity-50">#AIJobs</button>
          <button type="button" disabled={loading} onClick={() => runPreset('sample')} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] font-medium text-zinc-300 transition hover:border-[#22f295]/50 hover:text-[#22f295] disabled:opacity-50">Sample Feedback</button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[#c6ff00]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{statusText || 'SCORING SIGNALS...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-4 py-2.5 text-xs font-medium text-[#ffd1dc]">
          {error}
        </div>
      )}
    </section>
  );
}
