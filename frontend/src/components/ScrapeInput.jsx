import { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageSquareText,
  Radar,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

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

const SAMPLE_CSV_CONTENT = [
  'text,author,date',
  '"Amazing camera and battery lasts all day! Totally love it.",Aarav,2026-12-20',
  '"Delivery was fast and sound quality is crystal clear.",Priya,2026-12-21',
  '"Works fine for normal everyday work. Average price.",Rohan,2026-12-22',
  '"Okay packaging, nothing special but does the job.",Maya,2026-12-23',
  '"Stopped working after one week! Very bad quality.",Vikram,2026-12-24',
  '"App keeps crashing and customer support never replied.",Neha,2026-12-25',
].join('\n');

export default function ScrapeInput({
  loading,
  statusText,
  onAnalyzeProduct,
  onAnalyzeSocial,
  onAnalyzeText,
  onAnalyzeCsv,
}) {
  const { lang, t } = useLanguage();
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

  const tabs = [
    { id: 'product', label: t.modeProduct, icon: Globe },
    { id: 'social', label: t.modeSocial, icon: Radar },
    { id: 'text', label: t.modeText, icon: MessageSquareText },
    { id: 'csv', label: t.modeCsv, icon: FileSpreadsheet },
  ];

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'product') {
      if (!url.trim()) {
        setError(lang === 'hi' ? 'Pehle kisi product ka link paste karein.' : 'Please paste a product link first.');
        return;
      }
      onAnalyzeProduct(url.trim(), itemCount);
      return;
    }

    if (mode === 'social') {
      if (!query.trim()) {
        setError(lang === 'hi' ? 'Pehle koi naam ya topic likhein (jaise iPhone).' : 'Please type a brand, product, or topic first.');
        return;
      }
      onAnalyzeSocial(query.trim(), platform, itemCount);
      return;
    }

    if (mode === 'text') {
      const lines = rawText.split('\n').map((line) => line.trim()).filter((line) => line.length >= 2);
      if (lines.length === 0) {
        setError(lang === 'hi' ? 'Kam se kam ek review likhein.' : 'Please type or paste at least one review.');
        return;
      }
      onAnalyzeText(textTitle.trim() || `My Reviews (${lines.length})`, lines);
      return;
    }

    if (mode === 'csv') {
      if (!csvFile) {
        setError(lang === 'hi' ? 'Pehle ek .csv file chunein.' : 'Please pick or drop a .csv file first.');
        return;
      }
      onAnalyzeCsv(csvFile);
    }
  };

  const handleFilePick = (file) => {
    setError('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError(lang === 'hi' ? 'Sirf .csv file chalegi.' : 'Only .csv files are supported.');
      return;
    }
    setCsvFile(file);
  };

  const handleDownloadSampleCsv = (e) => {
    e.stopPropagation();
    const blob = new Blob([SAMPLE_CSV_CONTENT + '\n'], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', 'echosight_sample_reviews.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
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
        <span className="eyebrow text-[#c6ff00]">{t.inputHeader}</span>
        <div role="tablist" aria-label="Choose what to check" className="flex flex-wrap gap-1.5">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => { setMode(id); setError(''); }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                mode === id
                  ? 'border-[#c6ff00] bg-[#c6ff00] text-[#09090b]'
                  : 'border-white/10 bg-[#060608]/80 text-zinc-300 hover:border-white/25 hover:text-white'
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
            <input type="text" aria-label="Product link" value={url} onChange={(e) => setUrl(e.target.value)} disabled={loading} placeholder={t.productPlaceholder} className="signal-input flex-1 px-4 py-3 text-sm" />
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#060608]/90 px-4 py-2 font-mono text-xs text-zinc-300">
              <span className="whitespace-nowrap text-zinc-400">{t.qtyLabel}</span>
              <input type="range" aria-label="How many reviews to check" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#c6ff00]" />
              <span className="w-6 font-bold tabular-nums text-[#c6ff00]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {t.btnProduct}
            </button>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input type="text" aria-label="Product or topic name" value={query} onChange={(e) => setQuery(e.target.value)} disabled={loading} placeholder={t.socialPlaceholder} className="signal-input flex-1 px-4 py-3 text-sm" />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={loading} aria-label="Social media app" className="signal-input px-3.5 py-3 text-sm font-medium lg:w-40">
              <option value="reddit">Reddit</option>
              <option value="x">X / Twitter</option>
              <option value="instagram">Instagram</option>
            </select>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#060608]/90 px-4 py-2 font-mono text-xs text-zinc-300">
              <span className="whitespace-nowrap text-zinc-400">{t.qtyLabel}</span>
              <input type="range" aria-label="How many posts to check" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#c6ff00]" />
              <span className="w-6 font-bold tabular-nums text-[#c6ff00]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              {t.btnSocial}
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input type="text" aria-label="Report name" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} disabled={loading} placeholder={t.textTitlePlaceholder} className="signal-input flex-1 px-4 py-2.5 text-sm" />
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setTextTitle('Sample Customer Feedback');
                  setRawText(SAMPLE_FEEDBACK_LINES.join('\n'));
                  setError('');
                }}
                className="rounded-xl border border-[#22f295]/35 bg-[#22f295]/10 px-3.5 py-2.5 text-xs font-bold text-[#22f295] transition hover:bg-[#22f295]/20"
              >
                {t.loadSampleLines}
              </button>
            </div>
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} disabled={loading} rows={4} aria-label="Reviews text" placeholder={t.textPlaceholder} className="signal-input w-full resize-y px-4 py-3 text-sm leading-relaxed" />
            <div className="flex justify-end">
              <button type="submit" disabled={loading} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {t.btnText}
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
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-7 text-center transition ${
                dragActive ? 'border-[#c6ff00] bg-[#c6ff00]/10' : 'border-white/20 bg-[#060608]/70 hover:border-[#c6ff00]/60 hover:bg-[#c6ff00]/[0.04]'
              }`}
            >
              <UploadCloud className="h-8 w-8 text-[#c6ff00]" aria-hidden="true" />
              <div className="text-sm font-bold text-zinc-100">
                {csvFile ? `Selected: ${csvFile.name}` : t.csvDropTitle}
              </div>
              <div className="text-xs text-zinc-400">{t.csvDropSub}</div>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-[#c6ff00] transition hover:border-[#c6ff00]/50 hover:bg-[#c6ff00]/10"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                {t.downloadSampleCsv}
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFilePick(e.target.files?.[0])} />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={loading || !csvFile} className="btn-volt inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                {t.btnCsv}
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">{t.presetsLabel}</span>
          <button type="button" disabled={loading} onClick={() => runPreset('iphone')} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200 transition hover:border-[#c6ff00]/60 hover:text-[#c6ff00] disabled:opacity-50">{t.presetIphone}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('aijobs')} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200 transition hover:border-[#c6ff00]/60 hover:text-[#c6ff00] disabled:opacity-50">{t.presetAi}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('sample')} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200 transition hover:border-[#22f295]/60 hover:text-[#22f295] disabled:opacity-50">{t.presetSample}</button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#c6ff00]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{statusText || 'Reading reviews...'}</span>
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
