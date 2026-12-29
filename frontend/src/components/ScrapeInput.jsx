import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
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
import MagneticButton from './MagneticButton';
import ScannerBar from './ScannerBar';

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
  const [itemCount, setItemCount] = useState(50);
  const [limitInput, setLimitInput] = useState('50');

  const clampLimit = (raw) => {
    const num = Number.parseInt(String(raw), 10);
    if (Number.isNaN(num)) return 50;
    return Math.min(200, Math.max(5, num));
  };

  const updateLimit = (next) => {
    const clamped = clampLimit(next);
    setItemCount(clamped);
    setLimitInput(String(clamped));
    return clamped;
  };

  const handleLimitText = (val) => {
    setLimitInput(val);
    const num = Number.parseInt(val, 10);
    if (!Number.isNaN(num) && num >= 5 && num <= 200) {
      setItemCount(num);
    }
  };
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
      const safeLimit = updateLimit(limitInput);
      onAnalyzeProduct(url.trim(), safeLimit);
      return;
    }

    if (mode === 'social') {
      if (!query.trim()) {
        setError('Please enter a keyword, brand, or hashtag.');
        return;
      }
      const safeLimit = updateLimit(limitInput);
      onAnalyzeSocial(query.trim(), platform, safeLimit);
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
      const safeLimit = updateLimit(limitInput);
      setUrl(presetUrl);
      onAnalyzeProduct(presetUrl, safeLimit);
    } else if (preset === 'aijobs') {
      setMode('social');
      setPlatform('reddit');
      const safeLimit = updateLimit(limitInput);
      setQuery('#AIJobs');
      onAnalyzeSocial('#AIJobs', 'reddit', safeLimit);
    } else {
      setMode('text');
      setTextTitle('Sample Customer Feedback');
      setRawText(SAMPLE_FEEDBACK_LINES.join('\n'));
      onAnalyzeText('Sample Customer Feedback', SAMPLE_FEEDBACK_LINES);
    }
  };

  return (
    <section className="solaris-glass overflow-hidden p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="solaris-eyebrow">{t.inputHeader}</span>
        <div role="tablist" aria-label="Ingestion source tabs" className="grid w-full grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#090807]/85 p-1 sm:flex sm:w-auto sm:flex-wrap sm:rounded-full">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setMode(id); setError(''); }}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:rounded-full sm:px-3.5 ${
                  active ? 'text-[#0B0A09]' : 'text-[#A8A095] hover:text-[#FAF6F0]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="solaris-scrape-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-[#F5D799] via-[#E8B86D] to-[#C88A3E] shadow-[0_0_16px_-2px_rgba(232,184,109,0.65)] sm:rounded-full"
                  />
                )}
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'product' && (
          <div className="flex flex-col gap-2.5 lg:flex-row">
            <input type="text" aria-label="Product URL" value={url} onChange={(e) => setUrl(e.target.value)} disabled={loading} placeholder={t.productPlaceholder} className="solaris-input min-h-[42px] w-full flex-1 shrink-0 px-3.5 py-2 text-sm" />
            <div className="flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#090807]/[0.82] px-3 text-xs text-[#A8A095]">
              <span className="whitespace-nowrap">{t.qtyLabel}</span>
              <input type="range" aria-label="Maximum reviews" min={10} max={200} step={10} value={Math.min(200, Math.max(10, itemCount))} onChange={(e) => updateLimit(e.target.value)} disabled={loading} className="min-w-0 flex-1 accent-[#E8B86D] sm:w-28 sm:flex-none" />
              <input
                type="number"
                aria-label="Review limit value"
                min={5}
                max={200}
                value={limitInput}
                onChange={(e) => handleLimitText(e.target.value)}
                onBlur={() => updateLimit(limitInput)}
                disabled={loading}
                className="no-spinner w-14 rounded-md border border-white/[0.12] bg-[#12100E] px-1.5 py-0.5 text-center font-mono text-xs font-bold tabular-nums text-[#F5D799] outline-none focus:border-[#E8B86D]/70"
              />
            </div>
            <MagneticButton type="submit" disabled={loading} className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 px-5 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {t.btnProduct}
            </MagneticButton>
          </div>
        )}

        {mode === 'social' && (
          <div className="flex flex-col gap-2.5 lg:flex-row">
            <input type="text" aria-label="Social search query" value={query} onChange={(e) => setQuery(e.target.value)} disabled={loading} placeholder={t.socialPlaceholder} className="solaris-input min-h-[42px] w-full flex-1 shrink-0 px-3.5 py-2 text-sm" />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={loading} aria-label="Social platform" className="solaris-input min-h-[42px] w-full shrink-0 px-3 py-2 text-sm lg:w-36">
              <option value="reddit" className="bg-[#12100E] text-[#FAF6F0]">Reddit</option>
              <option value="x" className="bg-[#12100E] text-[#FAF6F0]">X / Twitter</option>
              <option value="instagram" className="bg-[#12100E] text-[#FAF6F0]">Instagram</option>
            </select>
            <div className="flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#090807]/[0.82] px-3 text-xs text-[#A8A095]">
              <span className="whitespace-nowrap">{t.qtyLabel}</span>
              <input type="range" aria-label="Maximum posts" min={10} max={200} step={10} value={Math.min(200, Math.max(10, itemCount))} onChange={(e) => updateLimit(e.target.value)} disabled={loading} className="min-w-0 flex-1 accent-[#E8B86D] sm:w-28 sm:flex-none" />
              <input
                type="number"
                aria-label="Post limit value"
                min={5}
                max={200}
                value={limitInput}
                onChange={(e) => handleLimitText(e.target.value)}
                onBlur={() => updateLimit(limitInput)}
                disabled={loading}
                className="no-spinner w-14 rounded-md border border-white/[0.12] bg-[#12100E] px-1.5 py-0.5 text-center font-mono text-xs font-bold tabular-nums text-[#F5D799] outline-none focus:border-[#E8B86D]/70"
              />
            </div>
            <MagneticButton type="submit" disabled={loading} className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 px-5 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              {t.btnSocial}
            </MagneticButton>
          </div>
        )}

        {mode === 'text' && (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input type="text" aria-label="Analysis title" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} disabled={loading} placeholder={t.textTitlePlaceholder} className="solaris-input min-h-[40px] flex-1 px-3.5 text-sm" />
              <button
                type="button"
                disabled={loading}
                onClick={() => { setTextTitle('Sample Customer Feedback'); setRawText(SAMPLE_FEEDBACK_LINES.join('\n')); setError(''); }}
                className="btn-titanium min-h-[40px] px-3.5 text-xs"
              >
                {t.loadSampleLines}
              </button>
            </div>
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} disabled={loading} rows={4} aria-label="Paste text input" placeholder={t.textPlaceholder} className="solaris-input w-full resize-y px-3.5 py-2.5 text-sm leading-relaxed" />
            <div className="flex justify-end">
              <MagneticButton type="submit" disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 px-5 text-sm">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {t.btnText}
              </MagneticButton>
            </div>
          </div>
        )}

        {mode === 'csv' && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-7 text-center transition ${
                dragActive ? 'border-[#E8B86D] bg-[#E8B86D]/10' : 'border-white/[0.15] bg-[#090807]/60 hover:border-[#E8B86D]/50'
              }`}
            >
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1.5">
                <UploadCloud className="h-7 w-7 text-[#E8B86D]" aria-hidden="true" />
                <div className="text-sm font-medium text-white">{csvFile ? csvFile.name : t.csvDropTitle}</div>
                <div className="text-xs text-[#A8A095]">{t.csvDropSub}</div>
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFilePick(e.target.files?.[0])} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={handleDownloadSampleCsv} className="btn-titanium inline-flex h-9 items-center gap-1.5 px-3 text-xs">
                <Download className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />
                {t.downloadSampleCsv}
              </button>
              <MagneticButton type="submit" disabled={loading || !csvFile} className="inline-flex h-9 items-center justify-center gap-2 px-5 text-sm">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.btnCsv}
              </MagneticButton>
            </div>
          </div>
        )}
      </form>

      <ScannerBar active={loading} className="mt-3.5" />

      {(mode === 'product' || mode === 'social') && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8A095]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[#A8A095]">Batch size:</span>
            {[25, 50, 100, 200].map((val) => {
              const active = itemCount === val;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={loading}
                  onClick={() => updateLimit(val)}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition disabled:opacity-50 ${
                    active
                      ? 'border-[#E8B86D]/60 bg-[#E8B86D]/[0.16] text-[#F5D799]'
                      : 'border-white/[0.08] bg-white/[0.02] text-[#A8A095] hover:border-white/20 hover:text-[#FAF6F0]'
                  }`}
                >
                  {val}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#8E867B]">{t.limitHint}</span>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-[#A8A095]">{t.presetsLabel}</span>
          <button type="button" disabled={loading} onClick={() => runPreset('iphone')} className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#A8A095] transition hover:border-[#2DD4A0]/55 hover:text-[#2DD4A0] disabled:opacity-50">{t.presetIphone}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('aijobs')} className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#A8A095] transition hover:border-[#E8B86D]/50 hover:text-[#F5D799] disabled:opacity-50">{t.presetAi}</button>
          <button type="button" disabled={loading} onClick={() => runPreset('sample')} className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#A8A095] transition hover:border-[#C87D32]/55 hover:text-[#F5D799] disabled:opacity-50">{t.presetSample}</button>
        </div>

        {loading && (
          <div className="inline-flex items-center gap-2 font-mono text-xs text-[#F5D799]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{statusText || 'Scanning sentiment vectors...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-3.5 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}
    </section>
  );
}
