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

  const handleDownloadSampleCsv = () => {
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
    <section className="glass-panel p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow-soft text-[#ddd6fe]">{t.inputHeader}</span>
        <div role="tablist" aria-label="Choose what to check" className="flex flex-wrap gap-1.5">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => { setMode(id); setError(''); }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === id
                  ? 'border-white bg-gradient-to-b from-white to-[#e6ebf5] text-[#090b12] shadow-[0_6px_18px_-6px_rgba(255,255,255,0.4)]'
                  : 'border-white/[0.1] bg-white/[0.04] text-slate-300 hover:border-white/[0.22] hover:bg-white/[0.08] hover:text-white'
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
            <input type="text" aria-label="Product link" value={url} onChange={(e) => setUrl(e.target.value)} disabled={loading} placeholder={t.productPlaceholder} className="glass-input flex-1 px-4 py-3 text-sm" />
            <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-black/25 px-4 py-2 font-mono text-xs text-slate-300">
              <span className="whitespace-nowrap font-sans text-slate-400">{t.qtyLabel}</span>
              <input type="range" aria-label="How many reviews to check" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#a78bfa]" />
              <span className="w-6 font-bold tabular-nums text-[#ddd6fe]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-pearl inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {t.btnProduct}
            </button>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <input type="text" aria-label="Product or topic name" value={query} onChange={(e) => setQuery(e.target.value)} disabled={loading} placeholder={t.socialPlaceholder} className="glass-input flex-1 px-4 py-3 text-sm" />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={loading} aria-label="Social media app" className="glass-input px-3.5 py-3 text-sm font-medium lg:w-40">
              <option value="reddit" className="bg-[#0e101b] text-slate-100">Reddit</option>
              <option value="x" className="bg-[#0e101b] text-slate-100">X / Twitter</option>
              <option value="instagram" className="bg-[#0e101b] text-slate-100">Instagram</option>
            </select>
            <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-black/25 px-4 py-2 font-mono text-xs text-slate-300">
              <span className="whitespace-nowrap font-sans text-slate-400">{t.qtyLabel}</span>
              <input type="range" aria-label="How many posts to check" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#a78bfa]" />
              <span className="w-6 font-bold tabular-nums text-[#ddd6fe]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-pearl inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              {t.btnSocial}
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input type="text" aria-label="Report name" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} disabled={loading} placeholder={t.textTitlePlaceholder} className="glass-input flex-1 px-4 py-2.5 text-sm" />
              <button
                type="button"
                disabled={loading}
                onClick={() => { setTextTitle('Sample Customer Feedback'); setRawText(SAMPLE_FEEDBACK_LINES.join('\n')); setError(''); }}
                className="rounded-xl border border-[#34d399]/35 bg-[#34d399]/12 px-4 py-2.5 text-xs font-semibold text-[#6ee7b7] transition hover:bg-[#34d399]/20"
              >
                {t.loadSampleLines}
              </button>
            </div>
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} disabled={loading} rows={4} aria-label="Reviews text" placeholder={t.textPlaceholder} className="glass-input w-full resize-y px-4 py-3 text-sm leading-relaxed" />
            <div className="flex justify-end">
              <button type="submit" disabled={loading} className="btn-pearl inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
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
              className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-7 text-center transition ${
                dragActive ? 'border-[#c4b5fd] bg-[#a78bfa]/15' : 'border-white/[0.18] bg-black/20 hover:border-[#c4b5fd]/55 hover:bg-white/[0.04]'
              }`}
            >
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-2 focus-visible:rounded-xl">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#a78bfa]/15 text-[#c4b5fd]">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-white">{csvFile ? `Selected: ${csvFile.name}` : t.csvDropTitle}</div>
                <div className="text-xs text-slate-400">{t.csvDropSub}</div>
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFilePick(e.target.files?.[0])} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={handleDownloadSampleCsv} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-[#ddd6fe] transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.1]">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t.downloadSampleCsv}
              </button>
              <button type="submit" disabled={loading || !csvFile} className="btn-pearl inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                {t.btnCsv}
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">{t.presetsLabel}</span>
          <button type="button" disabled={loading} onClick={() => runPreset('iphone')} className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-[#c4b5fd]/55 hover:bg-[#a78bfa]/15 hover:text-white disabled:opacity-50">{t.presetIphone}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('aijobs')} className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-[#f9a8d4]/55 hover:bg-[#f472b6]/15 hover:text-white disabled:opacity-50">{t.presetAi}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('sample')} className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-[#5eead4]/55 hover:bg-[#5eead4]/15 hover:text-white disabled:opacity-50">{t.presetSample}</button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#ddd6fe]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c4b5fd]" aria-hidden="true" />
            <span>{statusText || 'Reading reviews...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-4 py-2.5 text-xs font-medium text-rose-100">
          {error}
        </div>
      )}
    </section>
  );
}
