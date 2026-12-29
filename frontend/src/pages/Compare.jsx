import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  History,
  Loader2,
  MessageSquareText,
  Radar,
  Scale,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatSourceLabel } from '../utils/format';

const SIDE_MODES = [
  { id: 'product_url', label: 'Product URL', icon: Globe },
  { id: 'social_query', label: 'Social', icon: Radar },
  { id: 'raw_text', label: 'Paste Text', icon: MessageSquareText },
  { id: 'job', label: 'Saved Report', icon: History },
];

const LIMIT_OPTIONS = [25, 50, 100, 200];

const MATCHUP_PRESETS = [
  {
    id: 'phones',
    label: 'iPhone 16 Pro vs Galaxy S25 Ultra',
    left: { mode: 'product_url', value: 'https://www.apple.com/shop/buy-iphone/iphone-16-pro', label: 'iPhone 16 Pro', max_items: 50 },
    right: { mode: 'product_url', value: 'https://www.samsung.com/us/smartphones/galaxy-s25-ultra/', label: 'Galaxy S25 Ultra', max_items: 50 },
  },
  {
    id: 'headphones',
    label: 'Sony WH-1000XM5 vs Bose QC Ultra',
    left: { mode: 'product_url', value: 'https://electronics.sony.com/audio/headphones/headband/p/wh1000xm5-b', label: 'Sony WH-1000XM5', max_items: 50 },
    right: { mode: 'product_url', value: 'https://www.bose.com/p/headphones/bose-quietcomfort-ultra-headphones/', label: 'Bose QC Ultra', max_items: 50 },
  },
  {
    id: 'social',
    label: '#AIJobs vs #RemoteWork',
    left: { mode: 'social_query', value: '#AIJobs', platform: 'reddit', label: '#AIJobs', max_items: 50 },
    right: { mode: 'social_query', value: '#RemoteWork', platform: 'reddit', label: '#RemoteWork', max_items: 50 },
  },
];

function makeInitialSide(mode = 'product_url', value = '', jobId = '') {
  return { mode, value, job_id: jobId, platform: 'reddit', rawText: '', max_items: 50, label: '' };
}

function getSideTitle(dashboard, customLabel = '') {
  if (customLabel?.trim()) return customLabel.trim();
  return formatSourceLabel(dashboard?.source_label || 'Untitled');
}

function formatMetricValue(val, unit, key) {
  if (val === null || val === undefined) return '—';
  if (key === 'net_sentiment') return `${val > 0 ? '+' : ''}${Number(val).toFixed(1)}`;
  if (key === 'avg_compound') return `${val > 0 ? '+' : ''}${Number(val).toFixed(2)}`;
  if (key === 'decision_score') return `${Math.round(val)}`;
  if (unit === '★') return `${Number(val).toFixed(1)}★`;
  if (unit === '%') return `${Number(val).toFixed(1)}%`;
  return String(val);
}

function formatDeltaBadge(row) {
  if (row.delta === null || row.delta === undefined) return 'N/A';
  if (row.winner === 'tie') return 'Tie';
  const mag = Math.abs(row.delta);
  if (row.key === 'decision_score') return `${Math.round(mag)} pts`;
  if (row.key === 'avg_compound') return mag.toFixed(2);
  if (row.unit === '★') return `${mag.toFixed(1)}★`;
  if (row.unit === '%') return `${mag.toFixed(1)}%`;
  return `${mag.toFixed(1)}`;
}

function toRatioWidths(row) {
  const lv = Number(row.left_value ?? 0);
  const rv = Number(row.right_value ?? 0);
  if (row.key === 'decision_score' || row.key === 'positive_pct' || row.key === 'negative_pct') {
    return { leftPct: Math.max(4, Math.min(100, lv)), rightPct: Math.max(4, Math.min(100, rv)) };
  }
  if (row.key === 'net_sentiment') {
    return { leftPct: Math.max(4, Math.min(100, (lv + 100) / 2)), rightPct: Math.max(4, Math.min(100, (rv + 100) / 2)) };
  }
  if (row.key === 'avg_compound') {
    return { leftPct: Math.max(4, Math.min(100, ((lv + 1) / 2) * 100)), rightPct: Math.max(4, Math.min(100, ((rv + 1) / 2) * 100)) };
  }
  if (row.key === 'avg_rating') {
    return {
      leftPct: row.left_value == null ? 0 : Math.max(6, Math.min(100, (lv / 5) * 100)),
      rightPct: row.right_value == null ? 0 : Math.max(6, Math.min(100, (rv / 5) * 100)),
    };
  }
  return { leftPct: 50, rightPct: 50 };
}

function ContenderBuilder({ tag, accent, side, onChange, jobs, disabled }) {
  const isLeft = accent === 'gold';
  const ringClass = isLeft
    ? 'border-[#E8B86D]/25 border-t-[#F5D799]/45'
    : 'border-[#CBD5E1]/20 border-t-[#E2E8F0]/40';
  const badgeClass = isLeft
    ? 'border-[#E8B86D]/35 bg-[#E8B86D]/12 text-[#F5D799]'
    : 'border-[#CBD5E1]/30 bg-[#CBD5E1]/10 text-[#E2E8F0]';

  return (
    <div className={`solaris-glass flex flex-col gap-3.5 border p-4 sm:p-5 ${ringClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${badgeClass}`}>
            {tag}
          </span>
          <span className="font-display text-sm font-semibold text-[#FAF6F0]">
            {isLeft ? 'First Contender' : 'Second Contender'}
          </span>
        </div>

        {side.mode !== 'job' && side.mode !== 'raw_text' && (
          <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0B0A09]/70 p-0.5">
            {LIMIT_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...side, max_items: n })}
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition ${
                  side.max_items === n
                    ? isLeft ? 'bg-[#E8B86D] text-[#0B0A09]' : 'bg-[#E2E8F0] text-[#0B0A09]'
                    : 'text-[#A8A095] hover:text-[#FAF6F0]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {SIDE_MODES.map(({ id, label, icon: Icon }) => {
          const active = side.mode === id;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...side, mode: id })}
              className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition ${
                active
                  ? isLeft
                    ? 'border-[#E8B86D]/50 bg-[#E8B86D]/[0.14] text-[#F5D799]'
                    : 'border-[#CBD5E1]/45 bg-[#CBD5E1]/[0.14] text-[#F8FAFC]'
                  : 'border-white/[0.07] bg-[#090807]/60 text-[#A8A095] hover:border-white/20 hover:text-[#FAF6F0]'
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {side.mode === 'product_url' && (
        <div className="space-y-2">
          <input type="url" disabled={disabled} aria-label={`${tag} product URL`} value={side.value} onChange={(e) => onChange({ ...side, value: e.target.value, label: '' })} placeholder="https://www.apple.com/shop/buy-iphone/iphone-16-pro" className="solaris-input h-10 w-full px-3 text-sm" />
          <input type="text" disabled={disabled} aria-label={`${tag} display label`} value={side.label} onChange={(e) => onChange({ ...side, label: e.target.value })} placeholder="Optional short label (e.g. iPhone 16 Pro)" className="solaris-input h-9 w-full px-3 text-xs" />
        </div>
      )}

      {side.mode === 'social_query' && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input type="text" disabled={disabled} aria-label={`${tag} social topic`} value={side.value} onChange={(e) => onChange({ ...side, value: e.target.value, label: '' })} placeholder="#AIJobs or brand keyword" className="solaris-input h-10 flex-1 px-3 text-sm" />
          <select disabled={disabled} aria-label={`${tag} social platform`} value={side.platform} onChange={(e) => onChange({ ...side, platform: e.target.value })} className="solaris-input h-10 px-3 text-xs sm:w-32">
            <option value="reddit" className="bg-[#12100E] text-[#FAF6F0]">Reddit</option>
            <option value="x" className="bg-[#12100E] text-[#FAF6F0]">X / Twitter</option>
            <option value="instagram" className="bg-[#12100E] text-[#FAF6F0]">Instagram</option>
          </select>
        </div>
      )}

      {side.mode === 'raw_text' && (
        <div className="space-y-2">
          <input type="text" disabled={disabled} aria-label={`${tag} batch title`} value={side.value} onChange={(e) => onChange({ ...side, value: e.target.value, label: e.target.value })} placeholder="Title (e.g. Product A Feedback)" className="solaris-input h-9 w-full px-3 text-xs" />
          <textarea rows={3} disabled={disabled} aria-label={`${tag} pasted reviews`} value={side.rawText} onChange={(e) => onChange({ ...side, rawText: e.target.value })} placeholder={'Paste one review per line...\nBattery lasts all day.\nCamera is crisp and bright.'} className="solaris-input w-full resize-y p-3 text-xs leading-relaxed" />
        </div>
      )}

      {side.mode === 'job' && (
        <select disabled={disabled} aria-label={`${tag} saved report`} value={side.job_id} onChange={(e) => onChange({ ...side, job_id: e.target.value, label: '' })} className="solaris-input h-10 w-full px-3 text-xs">
          <option value="" className="bg-[#12100E] text-[#A8A095]">
            {jobs.length > 0 ? 'Select a saved report from History...' : 'No saved reports yet'}
          </option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id} className="bg-[#12100E] text-[#FAF6F0]">
              {formatSourceLabel(job.source_label)} · {job.total_items} items · Net {job.net_sentiment_score > 0 ? '+' : ''}{job.net_sentiment_score}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function CompareTooltip({ active, payload, label, nameA, nameB }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="solaris-tooltip px-3 py-2 text-xs">
      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#E8B86D]">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 font-mono tabular-nums">
          <span className="flex items-center gap-1.5 text-[#D6CFC5]">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.dataKey === 'left' ? nameA : nameB}
          </span>
          <span className="font-semibold text-[#FAF6F0]">{Number(entry.value).toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Compare({
  jobs,
  seedJobId,
  onClearSeed,
  result,
  loading,
  error,
  onRunCompare,
  onOpenJob,
  onExportCsv,
  exportingId,
  onNotify,
}) {
  const [leftSide, setLeftSide] = useState(() => makeInitialSide('product_url', MATCHUP_PRESETS[0].left.value));
  const [rightSide, setRightSide] = useState(() => makeInitialSide('product_url', MATCHUP_PRESETS[0].right.value));
  const [saveNewJobs, setSaveNewJobs] = useState(true);
  const [localError, setLocalError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (seedJobId) {
      setLeftSide((prev) => ({ ...prev, mode: 'job', job_id: seedJobId, label: '' }));
      if (jobs.length > 1) {
        const other = jobs.find((j) => j.id !== seedJobId);
        if (other) setRightSide((prev) => ({ ...prev, mode: 'job', job_id: other.id, label: '' }));
      }
      onClearSeed?.();
    }
  }, [seedJobId, jobs, onClearSeed]);

  const toPayloadSide = (side, sideLabel) => {
    if (side.mode === 'job') {
      if (!side.job_id) throw new Error(`${sideLabel}: Please select a saved report.`);
      return { mode: 'job', job_id: side.job_id };
    }
    if (side.mode === 'product_url') {
      if (!side.value.trim()) throw new Error(`${sideLabel}: Please enter a product URL.`);
      return { mode: 'product_url', value: side.value.trim(), max_items: side.max_items, use_demo_fallback: true, label: side.label?.trim() || undefined };
    }
    if (side.mode === 'social_query') {
      if (!side.value.trim()) throw new Error(`${sideLabel}: Please enter a keyword or hashtag.`);
      return { mode: 'social_query', value: side.value.trim(), platform: side.platform || 'reddit', max_items: side.max_items, use_demo_fallback: true, label: side.label?.trim() || undefined };
    }
    const texts = side.rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (texts.length === 0) throw new Error(`${sideLabel}: Paste at least one review line.`);
    return { mode: 'raw_text', value: side.value.trim() || `${sideLabel} Feedback`, texts, label: side.label?.trim() || side.value.trim() || undefined };
  };

  const triggerPayload = (lSide, rSide) => {
    setLocalError('');
    try {
      onRunCompare({ left: toPayloadSide(lSide, 'Contender A'), right: toPayloadSide(rSide, 'Contender B'), save_new_jobs: saveNewJobs });
    } catch (err) {
      setLocalError(err.message);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); triggerPayload(leftSide, rightSide); };
  const handlePreset = (preset) => {
    const nextL = { ...makeInitialSide(preset.left.mode, preset.left.value), ...preset.left };
    const nextR = { ...makeInitialSide(preset.right.mode, preset.right.value), ...preset.right };
    setLeftSide(nextL); setRightSide(nextR); triggerPayload(nextL, nextR);
  };
  const handleCompareLatestTwo = () => {
    if (jobs.length < 2) return;
    const nextL = makeInitialSide('job', '', jobs[0].id);
    const nextR = makeInitialSide('job', '', jobs[1].id);
    setLeftSide(nextL); setRightSide(nextR); triggerPayload(nextL, nextR);
  };
  const handleSwap = () => { setLeftSide(rightSide); setRightSide(leftSide); };

  const nameA = result ? getSideTitle(result.left, leftSide.label) : 'Contender A';
  const nameB = result ? getSideTitle(result.right, rightSide.label) : 'Contender B';
  const cmp = result?.comparison;
  const chartData = useMemo(() => {
    if (!result) return [];
    return [
      { metric: 'Buy Score', left: result.left.recommendation?.decision_score ?? 50, right: result.right.recommendation?.decision_score ?? 50 },
      { metric: 'Positive %', left: result.left.kpis.positive_pct, right: result.right.kpis.positive_pct },
      { metric: 'Neutral %', left: result.left.kpis.neutral_pct, right: result.right.kpis.neutral_pct },
      { metric: 'Negative %', left: result.left.kpis.negative_pct, right: result.right.kpis.negative_pct },
    ];
  }, [result]);

  const handleCopySummary = async () => {
    if (!result || !cmp) return;
    const lines = [
      `EchoSight Head-to-Head: ${nameA} vs ${nameB}`,
      `Winner: ${cmp.winner_label} (${cmp.headline})`,
      `Summary: ${cmp.summary}`,
      `${nameA}: Buy Score ${result.left.recommendation?.decision_score ?? '—'}/100 | Pos ${result.left.kpis.positive_pct}% | Neg ${result.left.kpis.negative_pct}% | Net ${result.left.kpis.net_sentiment_score}`,
      `${nameB}: Buy Score ${result.right.recommendation?.decision_score ?? '—'}/100 | Pos ${result.right.kpis.positive_pct}% | Neg ${result.right.kpis.negative_pct}% | Net ${result.right.kpis.net_sentiment_score}`,
      `Choose ${nameA} if: ${cmp.choose_left_if}`,
      `Choose ${nameB} if: ${cmp.choose_right_if}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onNotify?.({ type: 'success', text: 'Comparison summary copied to clipboard.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.({ type: 'error', text: 'Could not access clipboard.' });
    }
  };

  const activeError = localError || error;

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 px-4 py-6 sm:px-6"
    >
      <div>
        <div className="solaris-eyebrow mb-1 flex items-center gap-1.5">
          <Scale className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />
          Head-to-Head Decision Engine
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAF6F0]">Compare Products &amp; Topics</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#A8A095]">
          Pit any two product links, social topics, text batches, or saved History reports side-by-side to see which option actually wins on real buyer sentiment.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A8A095]">Quick Matchups:</span>
        {MATCHUP_PRESETS.map((preset) => (
          <button key={preset.id} type="button" disabled={loading} onClick={() => handlePreset(preset)} className="btn-titanium inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] disabled:opacity-45">
            <Sparkles className="h-3 w-3 text-[#E8B86D]" aria-hidden="true" />
            {preset.label}
          </button>
        ))}
        {jobs.length >= 2 && (
          <button type="button" disabled={loading} onClick={handleCompareLatestTwo} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#2DD4A0]/35 bg-[#2DD4A0]/10 px-3 text-[11px] font-semibold text-[#2DD4A0] transition hover:bg-[#2DD4A0]/20 disabled:opacity-45">
            <History className="h-3 w-3" aria-hidden="true" />
            Latest 2 Saved Reports
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr]">
          <ContenderBuilder tag="A" accent="gold" side={leftSide} onChange={setLeftSide} jobs={jobs} disabled={loading} />
          <div className="flex items-center justify-center">
            <button type="button" onClick={handleSwap} disabled={loading} aria-label="Swap Contender A and Contender B" title="Swap A and B" className="btn-titanium inline-flex h-10 w-10 items-center justify-center rounded-full border-[#E8B86D]/30 bg-[#12100E] text-[#F5D799] transition hover:rotate-180 disabled:opacity-45">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ContenderBuilder tag="B" accent="platinum" side={rightSide} onChange={setRightSide} jobs={jobs} disabled={loading} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#A8A095]">
            <input type="checkbox" checked={saveNewJobs} onChange={(e) => setSaveNewJobs(e.target.checked)} disabled={loading} className="h-3.5 w-3.5 accent-[#E8B86D]" />
            Save new scans to Analysis History
          </label>
          <button type="submit" disabled={loading} className="btn-gold inline-flex h-10 w-full items-center justify-center gap-2 px-6 text-sm sm:w-auto">
            {loading ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Analyzing Both Sides in Parallel...</>) : (<><Scale className="h-4 w-4" aria-hidden="true" />Run Head-to-Head Comparison</>)}
          </button>
        </div>

        {loading && (
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
            <div className="scanner-beam h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#F5D799] to-transparent" />
          </div>
        )}
      </form>

      {activeError && <div role="alert" className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-4 py-3 text-sm text-rose-100">{activeError}</div>}

      {result && cmp ? (
        <motion.div key={`${result.left.job_id}-${result.right.job_id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-5">
          <section className="solaris-glass relative overflow-hidden border border-[#E8B86D]/30 border-t-[#F5D799]/55 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${cmp.winner === 'tie' ? 'border-[#E8B86D]/40 bg-[#E8B86D]/15 text-[#F5D799]' : 'border-[#2DD4A0]/45 bg-[#2DD4A0]/15 text-[#2DD4A0]'}`}>
                    {cmp.winner === 'tie' ? <Award className="h-3 w-3" aria-hidden="true" /> : <Trophy className="h-3 w-3" aria-hidden="true" />}
                    {cmp.winner === 'tie' ? 'Close Call' : `Winner: ${cmp.winner === 'left' ? 'Contender A' : 'Contender B'}`}
                  </span>
                  {cmp.winner !== 'tie' && cmp.margin_points > 0 && (
                    <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#FAF6F0]">+{cmp.margin_points} pt lead</span>
                  )}
                  <span className="font-mono text-[10px] text-[#A8A095]">{cmp.confidence_note}</span>
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#FAF6F0] sm:text-3xl">{cmp.headline}</h2>
                <p className="text-sm leading-relaxed text-[#C7BFB4]">{cmp.summary}</p>
              </div>
              <button type="button" onClick={handleCopySummary} className="btn-titanium inline-flex h-9 items-center gap-1.5 px-3.5 text-xs">
                {copied ? <Check className="h-3.5 w-3.5 text-[#2DD4A0]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 text-[#E8B86D]" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy Summary'}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                { slot: 'left', tag: 'A', name: nameA, dash: result.left, chooseIf: cmp.choose_left_if, isWinner: cmp.winner === 'left' },
                { slot: 'right', tag: 'B', name: nameB, dash: result.right, chooseIf: cmp.choose_right_if, isWinner: cmp.winner === 'right' },
              ].map((side) => (
                <div key={side.slot} className={`rounded-xl border p-4 transition ${side.isWinner ? 'border-[#2DD4A0]/40 bg-[#2DD4A0]/[0.06]' : 'border-white/[0.08] bg-[#0B0A09]/65'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${side.slot === 'left' ? 'border-[#E8B86D]/40 bg-[#E8B86D]/15 text-[#F5D799]' : 'border-[#CBD5E1]/35 bg-[#CBD5E1]/15 text-[#E2E8F0]'}`}>{side.tag}</span>
                      <span className="truncate font-display text-base font-bold text-[#FAF6F0]">{side.name}</span>
                      {side.isWinner && <span className="rounded-full bg-[#2DD4A0]/20 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4A0]">Winner</span>}
                    </div>
                    <div className="font-mono text-2xl font-bold tabular-nums text-[#FAF6F0]">
                      {side.dash.recommendation?.decision_score ?? '—'}<span className="text-xs font-medium text-[#A8A095]">/100</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#C7BFB4]">
                    <span className="font-semibold text-[#FAF6F0]">Choose {side.tag} if: </span>{side.chooseIf}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => onOpenJob(side.dash.job_id)} className="btn-titanium inline-flex h-7 items-center gap-1 px-2.5 text-[11px]">
                      Open in Dashboard <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button type="button" disabled={exportingId === side.dash.job_id} onClick={() => onExportCsv(side.dash.job_id, side.dash.source_label)} className="btn-titanium inline-flex h-7 items-center gap-1 px-2.5 text-[11px]">
                      {exportingId === side.dash.job_id ? <Loader2 className="h-3 w-3 animate-spin text-[#E8B86D]" aria-hidden="true" /> : <Download className="h-3 w-3 text-[#E8B86D]" aria-hidden="true" />}
                      CSV
                    </button>
                    <span className="ml-auto font-mono text-[10px] text-[#A8A095]">
                      {side.dash.kpis.total_items} items · {side.dash.scrape_mode === 'live' ? 'Live' : side.dash.scrape_mode === 'fallback_demo' ? 'Demo' : 'Direct'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="solaris-glass space-y-4 p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="solaris-eyebrow">Metric Breakdown</div>
                  <h3 className="font-display text-lg font-bold text-[#FAF6F0]">Head-to-Head Scorecard</h3>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider">
                  <span className="flex items-center gap-1 text-[#F5D799]"><span className="h-2 w-2 rounded-full bg-[#E8B86D]" /> A</span>
                  <span className="flex items-center gap-1 text-[#E2E8F0]"><span className="h-2 w-2 rounded-full bg-[#CBD5E1]" /> B</span>
                </div>
              </div>
              <div className="space-y-3.5">
                {cmp.metrics.map((row) => {
                  const { leftPct, rightPct } = toRatioWidths(row);
                  return (
                    <div key={row.key} className="space-y-1.5 rounded-lg border border-white/[0.06] bg-[#0B0A09]/55 p-3">
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
                        <div className={`flex items-center gap-1.5 font-mono font-bold tabular-nums ${row.winner === 'left' ? 'text-[#2DD4A0]' : 'text-[#FAF6F0]'}`}>
                          <span>{formatMetricValue(row.left_value, row.unit, row.key)}</span>
                          {row.winner === 'left' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </div>
                        <div className="text-center">
                          <div className="text-[11px] font-semibold text-[#D6CFC5]">{row.label}</div>
                          <div className="font-mono text-[9px] text-[#A8A095]">{!row.higher_is_better ? 'Lower is better · ' : ''}Δ {formatDeltaBadge(row)}</div>
                        </div>
                        <div className={`flex items-center justify-end gap-1.5 font-mono font-bold tabular-nums ${row.winner === 'right' ? 'text-[#2DD4A0]' : 'text-[#FAF6F0]'}`}>
                          {row.winner === 'right' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                          <span>{formatMetricValue(row.right_value, row.unit, row.key)}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="flex h-2 justify-end overflow-hidden rounded-full bg-white/[0.06]">
                          <div className={`h-full rounded-full transition-all duration-500 ${row.winner === 'left' ? 'bg-[#2DD4A0]' : 'bg-[#E8B86D]'}`} style={{ width: `${leftPct}%` }} />
                        </div>
                        <div className="flex h-2 justify-start overflow-hidden rounded-full bg-white/[0.06]">
                          <div className={`h-full rounded-full transition-all duration-500 ${row.winner === 'right' ? 'bg-[#2DD4A0]' : 'bg-[#CBD5E1]'}`} style={{ width: `${rightPct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="solaris-glass flex flex-col justify-between p-5 lg:col-span-5">
              <div>
                <div className="solaris-eyebrow">Visual Comparison</div>
                <h3 className="font-display text-lg font-bold text-[#FAF6F0]">Score &amp; Polarity Split</h3>
                <p className="mt-0.5 text-xs text-[#A8A095]">Direct percentage &amp; decision score comparison (0–100 scale)</p>
              </div>
              <div className="mt-4 h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(250,246,240,0.06)" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#A8A095', fontSize: 11 }} axisLine={{ stroke: 'rgba(250,246,240,0.1)' }} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#8E867B', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(232,184,109,0.06)' }} content={<CompareTooltip nameA={nameA} nameB={nameB} />} />
                    <Bar dataKey="left" name={nameA} fill="#E8B86D" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                    <Bar dataKey="right" name={nameB} fill="#CBD5E1" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-4 font-mono text-[10px] text-[#D6CFC5]">
                <span className="flex max-w-[180px] items-center gap-1.5 truncate"><span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#E8B86D]" /> A · {nameA}</span>
                <span className="flex max-w-[180px] items-center gap-1.5 truncate"><span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#CBD5E1]" /> B · {nameB}</span>
              </div>
            </section>
          </div>

          <section className="solaris-glass space-y-4 p-5">
            <div>
              <div className="solaris-eyebrow">Competitive Edge</div>
              <h3 className="font-display text-lg font-bold text-[#FAF6F0]">Key Differences &amp; Unique Drivers</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { label: `Where ${nameA} Leads`, edges: cmp.left_edge, kws: cmp.left_unique_keywords, other: nameB, box: 'border-[#E8B86D]/25', hdr: 'text-[#F5D799]', chip: 'border-[#E8B86D]/30 bg-[#E8B86D]/10 text-[#F5D799]' },
                { label: `Where ${nameB} Leads`, edges: cmp.right_edge, kws: cmp.right_unique_keywords, other: nameA, box: 'border-[#CBD5E1]/20', hdr: 'text-[#E2E8F0]', chip: 'border-[#CBD5E1]/25 bg-[#CBD5E1]/10 text-[#E2E8F0]' },
              ].map((col) => (
                <div key={col.label} className={`rounded-xl border ${col.box} bg-[#0B0A09]/55 p-4`}>
                  <div className={`mb-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${col.hdr}`}>{col.label}</div>
                  {col.edges.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-[#E5DFD6]">
                      {col.edges.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4A0]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#A8A095]">No major metric lead over {col.other}.</p>
                  )}
                  {col.kws.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {col.kws.map((kw) => (<span key={kw} className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${col.chip}`}>+{kw}</span>))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {(cmp.shared_strengths.length > 0 || cmp.shared_risks.length > 0) && (
              <div className="flex flex-wrap gap-2 border-t border-white/[0.07] pt-3">
                {cmp.shared_strengths.map((s) => (
                  <span key={`ss-${s}`} className="inline-flex items-center gap-1 rounded-full border border-[#2DD4A0]/30 bg-[#2DD4A0]/10 px-2.5 py-0.5 text-[11px] text-[#2DD4A0]"><ThumbsUp className="h-3 w-3" aria-hidden="true" /> Both praised: {s}</span>
                ))}
                {cmp.shared_risks.map((s) => (
                  <span key={`sr-${s}`} className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-2.5 py-0.5 text-[11px] text-rose-200"><ShieldAlert className="h-3 w-3" aria-hidden="true" /> Shared watchpoint: {s}</span>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[
              { tag: 'A', name: nameA, dash: result.left, accent: 'border-[#E8B86D]/25' },
              { tag: 'B', name: nameB, dash: result.right, accent: 'border-[#CBD5E1]/20' },
            ].map((side) => {
              const pros = (side.dash.recommendation?.advantages || []).slice(0, 3);
              const cons = (side.dash.recommendation?.disadvantages || []).slice(0, 3);
              return (
                <section key={side.tag} className={`solaris-glass space-y-4 border p-5 ${side.accent}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-display text-lg font-bold text-[#FAF6F0]">{side.tag} · {side.name}</h3>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#A8A095]">{side.dash.recommendation?.action_label || 'Summary'}</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#2DD4A0]"><ThumbsUp className="h-3 w-3" aria-hidden="true" /> Top Advantages</div>
                    {pros.length > 0 ? pros.map((p) => (
                      <div key={p.title} className="rounded-lg border border-[#2DD4A0]/20 bg-[#2DD4A0]/[0.05] p-3">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#FAF6F0]"><span>{p.title}</span><span className="font-mono text-[10px] text-[#2DD4A0]">{p.mentions}x</span></div>
                        <p className="mt-1 text-[11px] italic text-[#C7BFB4]">&ldquo;{p.quote}&rdquo;</p>
                      </div>
                    )) : <p className="text-xs text-[#A8A095]">No strong positive themes detected.</p>}
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F43F5E]"><ThumbsDown className="h-3 w-3" aria-hidden="true" /> Top Disadvantages</div>
                    {cons.length > 0 ? cons.map((c) => (
                      <div key={c.title} className="rounded-lg border border-[#F43F5E]/20 bg-[#F43F5E]/[0.05] p-3">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#FAF6F0]"><span>{c.title}</span><span className="font-mono text-[10px] text-[#F43F5E]">{c.mentions}x</span></div>
                        <p className="mt-1 text-[11px] italic text-[#C7BFB4]">&ldquo;{c.quote}&rdquo;</p>
                      </div>
                    )) : <p className="text-xs text-[#A8A095]">No significant recurring complaints detected.</p>}
                  </div>
                </section>
              );
            })}
          </div>
        </motion.div>
      ) : !loading ? (
        <section className="solaris-glass flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E8B86D]/30 bg-[#E8B86D]/10 text-[#F5D799]"><Scale className="h-6 w-6" aria-hidden="true" /></div>
          <h2 className="font-display text-lg font-bold text-[#FAF6F0]">Pick two contenders to declare a winner</h2>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#A8A095] sm:text-sm">Click any Quick Matchup chip above or enter two URLs, hashtags, text batches, or saved reports and run a parallel head-to-head verdict.</p>
        </section>
      ) : null}
    </motion.main>
  );
}
