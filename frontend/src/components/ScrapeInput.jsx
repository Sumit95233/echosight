import { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageSquareText,
  Radar,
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
  const { t } = useLanguage();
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
        setError('Please enter a valid product URL.');
        return;
      }
      onAnalyzeProduct(url.trim(), itemCount);
      return;
    }

    if (mode === 'social') {
      if (!query.trim()) {
        setError('Please enter a keyword, brand, or hashtag.');
        return;
      }
      onAnalyzeSocial(query.trim(), platform, itemCount);
      return;
    }

    if (mode === 'text') {
      const lines = rawText.split('\n').map((line) => line.trim()).filter((line) => line.length >= 2);
      if (lines.length === 0) {
        setError('Please enter at least one review or comment.');
        return;
      }
      onAnalyzeText(textTitle.trim() || `Custom Analysis (${lines.length})`, lines);
      return;
    }

    if (mode === 'csv') {
      if (!csvFile) {
        setError('Please select a .csv file to upload.');
        return;
      }
      onAnalyzeCsv(csvFile);
    }
  };

  const handleFilePick = (file) => {
    setError('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Only .csv files are supported.');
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
    <section className="saas-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="saas-label">{t.inputHeader}</span>
        <div role="tablist" aria-label="Data source mode" className="inline-flex flex-wrap gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => { setMode(id); setError(''); }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                mode === id
                  ? 'bg-[#18181B] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'product' && (
          <div className="flex flex-col gap-2.5 lg:flex-row">
            <input type="text" aria-label="Product URL" value={url} onChange={(e) => setUrl(e.target.value)} disabled={loading} placeholder={t.productPlaceholder} className="saas-input min-h-[40px] w-full flex-1 shrink-0 px-3.5 py-2 text-sm" />
            <div className="flex min-h-[40px] shrink-0 items-center gap-3 rounded-lg border border-white/[0.08] bg-[#09090B] px-3.5 text-xs text-[#A1A1AA]">
              <span className="whitespace-nowrap">{t.qtyLabel}</span>
              <input type="range" aria-label="Maximum reviews to analyze" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#FAFAFA]" />
              <span className="w-5 text-right font-medium tabular-nums text-[#FAFAFA]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-primary inline-flex h-10 items-center justify-center gap-2 px-4 text-sm">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.btnProduct}
            </button>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-2.5 lg:flex-row">
            <input type="text" aria-label="Social search query" value={query} onChange={(e) => setQuery(e.target.value)} disabled={loading} placeholder={t.socialPlaceholder} className="saas-input min-h-[40px] w-full flex-1 shrink-0 px-3.5 py-2 text-sm" />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={loading} aria-label="Social platform" className="saas-input min-h-[40px] w-full shrink-0 px-3 py-2 text-sm lg:w-36">
              <option value="reddit" className="bg-[#111113] text-[#FAFAFA]">Reddit</option>
              <option value="x" className="bg-[#111113] text-[#FAFAFA]">X / Twitter</option>
              <option value="instagram" className="bg-[#111113] text-[#FAFAFA]">Instagram</option>
            </select>
            <div className="flex min-h-[40px] shrink-0 items-center gap-3 rounded-lg border border-white/[0.08] bg-[#09090B] px-3.5 text-xs text-[#A1A1AA]">
              <span className="whitespace-nowrap">{t.qtyLabel}</span>
              <input type="range" aria-label="Maximum posts to analyze" min={10} max={50} step={5} value={itemCount} onChange={(e) => setItemCount(Number(e.target.value))} disabled={loading} className="w-24 accent-[#FAFAFA]" />
              <span className="w-5 text-right font-medium tabular-nums text-[#FAFAFA]">{itemCount}</span>
            </div>
            <button type="submit" disabled={loading} className="btn-primary inline-flex h-10 items-center justify-center gap-2 px-4 text-sm">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.btnSocial}
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input type="text" aria-label="Analysis title" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} disabled={loading} placeholder={t.textTitlePlaceholder} className="saas-input min-h-[40px] w-full flex-1 shrink-0 px-3.5 py-2 text-sm" />
              <button
                type="button"
                disabled={loading}
                onClick={() => { setTextTitle('Sample Customer Feedback'); setRawText(SAMPLE_FEEDBACK_LINES.join('\n')); setError(''); }}
                className="btn-secondary h-10 px-3.5 text-xs"
              >
                {t.loadSampleLines}
              </button>
            </div>
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} disabled={loading} rows={4} aria-label="Raw text input" placeholder={t.textPlaceholder} className="saas-input w-full resize-y px-3.5 py-2.5 text-sm leading-relaxed" />
            <div className="flex justify-end">
              <button type="submit" disabled={loading} className="btn-primary inline-flex h-9 items-center justify-center gap-2 px-4 text-sm">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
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
              className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-7 text-center transition ${
                dragActive ? 'border-white/40 bg-white/[0.04]' : 'border-white/[0.14] bg-[#09090B] hover:border-white/[0.24]'
              }`}
            >
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1.5">
                <UploadCloud className="h-6 w-6 text-[#A1A1AA]" aria-hidden="true" />
                <div className="text-sm font-medium text-[#FAFAFA]">{csvFile ? csvFile.name : t.csvDropTitle}</div>
                <div className="text-xs text-[#A1A1AA]">{t.csvDropSub}</div>
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFilePick(e.target.files?.[0])} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={handleDownloadSampleCsv} className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3 text-xs">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t.downloadSampleCsv}
              </button>
              <button type="submit" disabled={loading || !csvFile} className="btn-primary inline-flex h-9 items-center justify-center gap-2 px-4 text-sm">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.btnCsv}
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#A1A1AA]">{t.presetsLabel}</span>
          <button type="button" disabled={loading} onClick={() => runPreset('iphone')} className="rounded-md border border-white/[0.08] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] transition hover:border-white/[0.18] hover:text-[#FAFAFA] disabled:opacity-50">{t.presetIphone}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('aijobs')} className="rounded-md border border-white/[0.08] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] transition hover:border-white/[0.18] hover:text-[#FAFAFA] disabled:opacity-50">{t.presetAi}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('sample')} className="rounded-md border border-white/[0.08] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] transition hover:border-white/[0.18] hover:text-[#FAFAFA] disabled:opacity-50">{t.presetSample}</button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A1A1AA]" aria-hidden="true" />
            <span>{statusText || 'Analyzing...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3.5 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}
    </section>
  );
}
