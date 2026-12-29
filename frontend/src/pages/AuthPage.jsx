import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  Quote,
  TrendingDown,
  TrendingUp,
  User,
  UserCheck,
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import MagneticButton from '../components/MagneticButton';
const SentimentGlobe3D = lazy(() => import('../components/SentimentGlobe3D'));
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { confirmPasswordReset, fetchEmailStatus, requestPasswordReset } from '../services/api';

const PREVIEW_SCENARIOS = [
  {
    id: 'product',
    tab: 'iPhone 16 Pro',
    source: 'apple.com · Product Reviews',
    count: '150 reviews',
    score: '+42.5',
    verdict: 'Strongly Positive',
    tone: '#2DD4A0',
    pos: 62,
    neu: 19,
    neg: 19,
    drivers: [
      { label: '+ battery', positive: true },
      { label: '+ camera', positive: true },
      { label: '- heating', positive: false },
    ],
    quote: 'Battery easily lasts all day and camera detail in low light is remarkable.',
    emotion: 'Joy · 94%',
    points: [28, 44, 38, 56, 52, 68, 64, 79, 74, 86],
  },
  {
    id: 'social',
    tab: '#AIJobs',
    source: 'reddit.com · Social Discourse',
    count: '120 posts',
    score: '+18.0',
    verdict: 'Mixed Signal',
    tone: '#F5D799',
    pos: 44,
    neu: 30,
    neg: 26,
    drivers: [
      { label: '+ remote', positive: true },
      { label: '+ growth', positive: true },
      { label: '- screening', positive: false },
    ],
    quote: 'Strong demand for applied ML engineers, though entry-level hiring feels selective.',
    emotion: 'Trust · 81%',
    points: [48, 42, 54, 46, 58, 50, 62, 55, 59, 61],
  },
  {
    id: 'csv',
    tab: 'CSV Batch',
    source: 'q4_support.csv · Bulk Upload',
    count: '1,000 rows',
    score: '-12.5',
    verdict: 'Needs Attention',
    tone: '#F43F5E',
    pos: 28,
    neu: 31,
    neg: 41,
    drivers: [
      { label: '- refunds', positive: false },
      { label: '- crashes', positive: false },
      { label: '+ packing', positive: true },
    ],
    quote: 'App froze twice after the patch and refund tickets are taking over a week.',
    emotion: 'Frustration · 91%',
    points: [62, 58, 52, 55, 44, 40, 46, 34, 30, 26],
  },
];

function MiniSparkline({ points, color, gradId }) {
  const width = 186;
  const height = 56;
  const padX = 6;
  const padY = 8;
  const maxVal = Math.max(...points, 100);
  const minVal = Math.min(...points, 10);
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((val, idx) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (val - minVal) / range) * (height - padY * 2);
    return [x, y];
  });

  const linePath = coords
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;
      const prev = coords[idx - 1];
      const cx = ((prev[0] + pt[0]) / 2).toFixed(1);
      return `C ${cx} ${prev[1].toFixed(1)}, ${cx} ${pt[1].toFixed(1)}, ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;
    })
    .join(' ');

  const last = coords[coords.length - 1];
  const areaPath = `${linePath} L ${last[0].toFixed(1)} ${height} L ${coords[0][0].toFixed(1)} ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-14 w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <line x1="0" y1={height - 2} x2={width} y2={height - 2} stroke="rgba(250,246,240,0.08)" strokeDasharray="3 3" />
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="5" fill={color} opacity="0.24" />
      <circle cx={last[0]} cy={last[1]} r="2.7" fill={color} />
    </svg>
  );
}

export default function AuthPage({ apiOnline, modelMetrics }) {
  const { login, signup, demoLogin, authBusy } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [previewId, setPreviewId] = useState('product');
  const [previewPaused, setPreviewPaused] = useState(false);

  // Auto-cycle Console Preview (iPhone 16 Pro -> #AIJobs -> CSV Batch) unless hovered/reduced motion.
  useEffect(() => {
    if (previewPaused) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setPreviewId((current) => {
        const idx = PREVIEW_SCENARIOS.findIndex((s) => s.id === current);
        return PREVIEW_SCENARIOS[(idx + 1) % PREVIEW_SCENARIOS.length].id;
      });
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [previewId, previewPaused]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [emailStatus, setEmailStatus] = useState(null);
  const [infoMsg, setInfoMsg] = useState('');
  const [warnMsg, setWarnMsg] = useState('');
  const [error, setError] = useState('');

  // Auto-open Set New Password view when landing from an emailed ?reset_token= link.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('reset_token');
    if (token && token.trim().length >= 16) {
      setResetToken(token.trim());
      setMode('reset');
      setError('');
      setInfoMsg('');
      setWarnMsg('');
      params.delete('reset_token');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  useEffect(() => {
    if (mode !== 'forgot' || emailStatus !== null) return undefined;
    let active = true;
    fetchEmailStatus().then((status) => {
      if (active) setEmailStatus(status);
    });
    return () => { active = false; };
  }, [mode, emailStatus]);

  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '90%';

  const activePreview =
    PREVIEW_SCENARIOS.find((s) => s.id === previewId) || PREVIEW_SCENARIOS[0];
  const isNegativePreview = activePreview.score.startsWith('-');

  const pwStrength =
    password.length === 0
      ? 0
      : password.length < 8
        ? 1
        : /[A-Z]/.test(password) && /[^a-zA-Z0-9]/.test(password) && password.length >= 10
          ? 3
          : 2;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    try {
      if (mode === 'signup') {
        await signup({ fullName: fullName.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your credentials and try again.');
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
    setWarnMsg('');
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfoMsg('');
    setWarnMsg('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await requestPasswordReset(email.trim());
      if (res.email_configured === false) {
        setWarnMsg(res.message);
      } else {
        setInfoMsg(res.message);
      }
    } catch (err) {
      setError(err.message || 'Could not process reset request. Please try again.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfoMsg('');
    setWarnMsg('');
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await confirmPasswordReset({ token: resetToken, newPassword: password });
      setPassword('');
      setConfirmPassword('');
      setResetToken('');
      setMode('login');
      setInfoMsg(res.message || 'Password updated successfully. Please sign in.');
    } catch (err) {
      setError(err.message || 'Reset link is invalid or expired. Request a new one.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    try {
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Unable to start demo session. Verify the API server is running.');
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#0B0A09]">
      {/* Subtle architectural top gold hairline */}
      <div className="hairline-gold fixed inset-x-0 top-0 z-30 h-[1.5px]" aria-hidden="true" />

      {/* Full-bleed velvet GLSL 3D wave subtly tinted by the active preview scenario */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Suspense
          fallback={
            <div className="h-full w-full bg-[radial-gradient(ellipse_68%_48%_at_55%_78%,rgba(232,184,109,0.16),transparent_70%)]" />
          }
        >
          <SentimentGlobe3D
            positiveRatio={activePreview.pos / 100}
            neutralRatio={activePreview.neu / 100}
            negativeRatio={activePreview.neg / 100}
            className="h-full w-full"
          />
        </Suspense>
      </div>

      {/* Editorial scrim keeping left typography razor-sharp and horizon warm */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_56%_68%_at_22%_36%,rgba(11,10,9,0.92),rgba(11,10,9,0.45)_68%,transparent_90%),radial-gradient(ellipse_48%_56%_at_82%_52%,rgba(11,10,9,0.72),transparent_78%),linear-gradient(180deg,rgba(11,10,9,0.62)_0%,transparent_22%,rgba(11,10,9,0.48)_100%)]"
      />

      {/* Floating transparent top rail (zero harsh header stripe cutting the canvas) */}
      <header className="relative z-20 mx-auto flex h-14 w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex shrink-0 items-center gap-2.5">
          <BrandMark size="sm" />
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[15px] font-bold tracking-tight text-[#FAF6F0]">
              EchoSight
            </span>
            <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#E8B86D]/80 sm:inline">
              Solaris
            </span>
          </div>
        </div>

        <div className="hidden items-center gap-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8A095]/85 lg:flex">
          <span>VADER + TF-IDF</span>
          <span className="h-1 w-1 rounded-full bg-[#E8B86D]/45" aria-hidden="true" />
          <span>Up to 200 items / scan</span>
          <span className="h-1 w-1 rounded-full bg-[#E8B86D]/45" aria-hidden="true" />
          <span>Cloud Archive</span>
        </div>

        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/[0.1] bg-[#12100E]/75 px-2.5 py-1 text-[#C7BFB4] backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                apiOnline === null
                  ? 'bg-[#E8B86D]'
                  : apiOnline
                    ? 'bg-[#2DD4A0] shadow-[0_0_8px_rgba(45,212,160,0.85)]'
                    : 'bg-[#F43F5E]'
              }`}
            />
            {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
          </span>
          <span className="hidden rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/[0.1] px-2.5 py-1 font-semibold tabular-nums text-[#F5D799] backdrop-blur-md sm:inline">
            ML {accuracyPct}
          </span>
        </div>
      </header>

      {/* Main Split Architectural Stage */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 items-center gap-8 px-5 pb-8 pt-2 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-4">
        {/* Left: Editorial Hero + Interactive Signal Preview + Open Hairline Stats */}
        <section className="hidden flex-col justify-center space-y-5 lg:col-span-7 lg:flex">
          <div className="space-y-3">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.32 }}
              className="flex items-center gap-3"
            >
              <span className="h-px w-8 bg-gradient-to-r from-[#E8B86D] to-transparent" aria-hidden="true" />
              <span className="solaris-eyebrow">Real-Time Sentiment Intelligence</span>
            </motion.div>

            <h1 className="font-display text-[2.55rem] font-extrabold leading-[1.03] tracking-[-0.035em] text-[#FAF6F0] xl:text-[3.05rem]">
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={{ y: '104%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                >
                  Understand Every Voice.
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  className="gold-gradient-text block"
                  initial={{ y: '104%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.08, duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                >
                  Act With Confidence.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.36 }}
              className="max-w-[500px] text-[14.5px] leading-relaxed text-[#B5ADA2]"
            >
              Score product reviews, social threads, raw text, and CSV exports in seconds—with instant polarity drivers, trends, and saved reports.
            </motion.p>
          </div>

          {/* Interactive Bento Live Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.42 }}
            onMouseEnter={() => setPreviewPaused(true)}
            onMouseLeave={() => setPreviewPaused(false)}
            onFocusCapture={() => setPreviewPaused(true)}
            onBlurCapture={() => setPreviewPaused(false)}
            className="max-w-[560px] rounded-2xl border border-[#FAF6F0]/[0.09] border-t-[#F5D799]/25 bg-[#110F0D]/[0.82] p-4 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
          >
            {/* Preview source switcher with subtle auto-advance progress hairline */}
            <div className="relative mb-3.5 flex items-center justify-between gap-3 border-b border-[#FAF6F0]/[0.07] pb-3">
              {!previewPaused && (
                <motion.span
                  key={activePreview.id}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 3.8, ease: 'linear' }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[1.5px] origin-left bg-gradient-to-r from-[#C87D32]/50 via-[#F5D799]/80 to-[#2DD4A0]/70"
                />
              )}
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8A095]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8B86D]" aria-hidden="true" />
                <span>Console Preview</span>
              </div>
              <div role="tablist" aria-label="Preview dataset" className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-[#090807]/85 p-0.5">
                {PREVIEW_SCENARIOS.map((item) => {
                  const active = item.id === activePreview.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewId(item.id)}
                      className={`relative z-10 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        active ? 'text-[#0B0A09]' : 'text-[#A8A095] hover:text-[#FAF6F0]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-preview-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#F5D799] to-[#E8B86D]"
                        />
                      )}
                      {item.tab}
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activePreview.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
                className="space-y-3"
              >
                <div className="grid grid-cols-12 items-center gap-4">
                  {/* Score + Sparkline */}
                  <div className="col-span-6 space-y-1.5 pr-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#A8A095]">
                      <span className="truncate">{activePreview.source}</span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#E8B86D]/90">
                        {activePreview.count}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className="font-mono text-[28px] font-bold leading-none tabular-nums"
                        style={{ color: activePreview.tone }}
                      >
                        {activePreview.score}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: activePreview.tone }}
                      >
                        {isNegativePreview ? (
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {activePreview.verdict}
                      </span>
                    </div>
                    <div className="pt-1">
                      <MiniSparkline
                        points={activePreview.points}
                        color={activePreview.tone}
                        gradId={`auth-spark-${activePreview.id}`}
                      />
                      <div className="mt-1 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-[#8E867B]">
                        <span>10-Day Trajectory</span>
                        <span style={{ color: activePreview.tone }}>Live Index</span>
                      </div>
                    </div>
                  </div>

                  {/* Proportional bars + Drivers */}
                  <div className="col-span-6 space-y-2.5 border-l border-[#FAF6F0]/[0.07] pl-4">
                    {[
                      { label: 'Positive', value: activePreview.pos, color: '#2DD4A0' },
                      { label: 'Neutral', value: activePreview.neu, color: '#E8B86D' },
                      { label: 'Negative', value: activePreview.neg, color: '#F43F5E' },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-[#A8A095]">{row.label}</span>
                          <span className="font-semibold tabular-nums text-[#FAF6F0]">{row.value}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${row.value}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {activePreview.drivers.map((drv) => (
                        <span
                          key={drv.label}
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            drv.positive
                              ? 'border-[#2DD4A0]/30 bg-[#2DD4A0]/[0.1] text-[#2DD4A0]'
                              : 'border-[#F43F5E]/30 bg-[#F43F5E]/[0.1] text-[#FDA4AF]'
                          }`}
                        >
                          {drv.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Single classified quote row */}
                <div className="flex items-start justify-between gap-3 rounded-xl border border-[#FAF6F0]/[0.06] bg-[#0A0908]/75 px-3 py-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#E8B86D]/75" aria-hidden="true" />
                    <p className="line-clamp-1 text-xs text-[#D6CFC5]">{activePreview.quote}</p>
                  </div>
                  <span
                    className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums"
                    style={{
                      color: activePreview.tone,
                      borderColor: `${activePreview.tone}44`,
                      backgroundColor: `${activePreview.tone}14`,
                    }}
                  >
                    {activePreview.emotion}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Open typographic hairline stats strip (zero boxy clutter) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34, duration: 0.38 }}
            className="grid max-w-[560px] grid-cols-3 divide-x divide-[#FAF6F0]/[0.1] pt-1"
          >
            <div className="pr-5">
              <div className="font-mono text-xl font-bold tabular-nums text-[#FAF6F0]">200</div>
              <div className="mt-0.5 text-[11px] text-[#A8A095]">Max items per scan</div>
            </div>
            <div className="px-5">
              <div className="font-mono text-xl font-bold tabular-nums text-[#F5D799]">{accuracyPct}</div>
              <div className="mt-0.5 text-[11px] text-[#A8A095]">Hybrid ML accuracy</div>
            </div>
            <div className="pl-5">
              <div className="font-mono text-xl font-bold tabular-nums text-[#2DD4A0]">4</div>
              <div className="mt-0.5 text-[11px] text-[#A8A095]">Live & bulk pipelines</div>
            </div>
          </motion.div>
        </section>

        {/* Right: Elevated Luxury Auth Panel with subtle corner precision ticks */}
        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[424px] lg:col-span-5"
        >
          {/* Mobile-only compact editorial headline */}
          <div className="mb-5 text-center lg:hidden">
            <span className="solaris-eyebrow">Real-Time Sentiment Intelligence</span>
            <h1 className="mt-1.5 font-display text-[1.55rem] font-extrabold leading-[1.08] tracking-tight text-[#FAF6F0]">
              Understand Every Voice.
              <br />
              <span className="gold-gradient-text">Act With Confidence.</span>
            </h1>
          </div>

          <div className="relative rounded-[1.2rem] border border-[#FAF6F0]/[0.1] border-t-[#F5D799]/40 bg-gradient-to-b from-[#15120F]/[0.90] to-[#0C0A08]/[0.95] p-6 shadow-[0_32px_88px_-24px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(245,215,153,0.16)] backdrop-blur-2xl sm:p-7">
            {/* Subtle Swiss precision corner ticks */}
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-2.5 w-2.5 border-l border-t border-[#E8B86D]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 h-2.5 w-2.5 border-r border-t border-[#E8B86D]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#E8B86D]/30" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#E8B86D]/30" />

            <div className="mb-4">
              <div className="solaris-eyebrow mb-1.5">
                {mode === 'login'
                  ? t.authCardLoginTag
                  : mode === 'signup'
                    ? t.authCardSignupTag
                    : 'Account Recovery'}
              </div>
              <h2 className="font-display text-[1.65rem] font-bold leading-tight tracking-tight text-[#FAF6F0]">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'signup'
                    ? 'Create your workspace'
                    : mode === 'forgot'
                      ? 'Reset password'
                      : 'Set new password'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A095] sm:text-[13px]">
                {mode === 'login'
                  ? 'Sign in to access your saved analyses and exports.'
                  : mode === 'signup'
                    ? 'Start analyzing reviews and social feeds in seconds.'
                    : mode === 'forgot'
                      ? 'Enter your account email and we will send a single-use reset link.'
                      : 'Choose a strong password with at least 8 characters.'}
              </p>
            </div>

            {(mode === 'login' || mode === 'signup') ? (
              <>
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="mb-4 grid grid-cols-2 border-b border-[#FAF6F0]/[0.09]"
                >
                  {['login', 'signup'].map((tab) => {
                    const active = mode === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchMode(tab)}
                        className={`relative py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                          active ? 'text-[#F5D799]' : 'text-[#A8A095] hover:text-[#FAF6F0]'
                        }`}
                      >
                        {tab === 'login' ? t.tabLogin : t.tabSignup}
                        {active && (
                          <motion.span
                            layoutId="solaris-auth-tab-beam"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-gradient-to-r from-[#C87D32] via-[#F5D799] to-[#C87D32] shadow-[0_0_10px_rgba(232,184,109,0.75)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  <AnimatePresence initial={false} mode="wait">
                    {mode === 'signup' && (
                      <motion.div
                        key="full-name-field"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                      >
                        <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-[#B5ADA2]">
                          {t.fullNameLabel}
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                          <input
                            id="auth-fullname"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={authBusy}
                            placeholder={t.fullNamePlaceholder}
                            className="solaris-input h-10 w-full pl-9 pr-3.5 text-sm"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-[#B5ADA2]">
                      {t.emailLabel}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={authBusy}
                        placeholder={t.emailPlaceholder}
                        className="solaris-input h-10 w-full pl-9 pr-3.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="auth-password" className="text-xs font-medium text-[#B5ADA2]">
                        {t.passwordLabel}
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-[11px] font-medium text-[#E8B86D] transition hover:text-[#F5D799] hover:underline"
                        >
                          {t.forgotLink}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={authBusy}
                        placeholder={mode === 'signup' ? t.passwordPlaceholderSignup : t.passwordPlaceholderLogin}
                        className="solaris-input h-10 w-full pl-9 pr-10 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#A8A095] transition hover:text-[#F5D799]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>

                    {mode === 'signup' && password.length > 0 && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3].map((lvl) => (
                            <div
                              key={lvl}
                              className={`h-1 flex-1 rounded-full transition ${
                                pwStrength >= lvl
                                  ? pwStrength === 1
                                    ? 'bg-[#F43F5E]'
                                    : pwStrength === 2
                                      ? 'bg-[#E8B86D]'
                                      : 'bg-[#2DD4A0]'
                                  : 'bg-white/10'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[10px] text-[#A8A095]">
                          {pwStrength === 1 ? t.pwWeak : pwStrength === 2 ? t.pwFair : t.pwStrong}
                        </span>
                      </div>
                    )}
                  </div>

                  {infoMsg && (
                    <div role="status" className="flex items-start gap-2 rounded-lg border border-[#2DD4A0]/35 bg-[#2DD4A0]/[0.1] px-3 py-2 text-xs text-emerald-100">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4A0]" aria-hidden="true" />
                      <span>{infoMsg}</span>
                    </div>
                  )}

                  {error && (
                    <div role="alert" className="rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-3 py-2 text-xs text-rose-100">
                      {error}
                    </div>
                  )}

                  <MagneticButton
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm tracking-wide"
                  >
                    {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    <span>{mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}</span>
                    {!authBusy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </MagneticButton>
                </form>

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-[#FAF6F0]/[0.08]" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E867B]">or</span>
                  <span className="h-px flex-1 bg-[#FAF6F0]/[0.08]" />
                </div>

                <MagneticButton
                  variant="secondary"
                  disabled={authBusy}
                  onClick={handleDemo}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm"
                >
                  {authBusy ? <Loader2 className="h-4 w-4 animate-spin text-[#E8B86D]" aria-hidden="true" /> : <UserCheck className="h-4 w-4 text-[#E8B86D]" aria-hidden="true" />}
                  {t.demoBtn}
                </MagneticButton>

                <p className="mt-4 text-center text-[11px] text-[#8E867B]">
                  One-click sandbox · No credentials required
                </p>
              </>
            ) : mode === 'forgot' ? (
              <form onSubmit={handleForgotSubmit} className="space-y-3.5" noValidate>
                {emailStatus && !emailStatus.email_configured && !warnMsg && (
                  <div role="status" className="flex items-start gap-2 rounded-lg border border-[#E8B86D]/35 bg-[#E8B86D]/[0.08] px-3 py-2.5 text-[11px] leading-relaxed text-[#F5D799]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8B86D]" aria-hidden="true" />
                    <span>
                      Email delivery is not configured on this server yet. Add <strong className="font-mono">RESEND_API_KEY</strong> (or SMTP credentials) in Vercel Environment Variables to send real reset links.
                    </span>
                  </div>
                )}

                <div>
                  <label htmlFor="forgot-email" className="mb-1 block text-xs font-medium text-[#B5ADA2]">
                    {t.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={resetBusy}
                      placeholder={t.emailPlaceholder}
                      className="solaris-input h-10 w-full pl-9 pr-3.5 text-sm"
                    />
                  </div>
                </div>

                {infoMsg && (
                  <div role="status" className="space-y-2 rounded-lg border border-[#2DD4A0]/35 bg-[#2DD4A0]/[0.1] px-3 py-2.5 text-xs leading-relaxed text-emerald-100">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4A0]" aria-hidden="true" />
                      <span>{infoMsg}</span>
                    </div>
                    <p className="pl-[22px] text-[11px] leading-relaxed text-[#C7BFB4]">
                      Don&apos;t see it in Inbox or Spam? Make sure an account exists for this email (older pre-cloud accounts need a quick re-signup).{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-[#F5D799] underline-offset-2 transition hover:underline"
                      >
                        Create account &rarr;
                      </button>
                    </p>
                  </div>
                )}

                {warnMsg && (
                  <div role="status" className="flex items-start gap-2 rounded-lg border border-[#E8B86D]/35 bg-[#E8B86D]/[0.1] px-3 py-2.5 text-xs leading-relaxed text-[#F5D799]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8B86D]" aria-hidden="true" />
                    <span>{warnMsg}</span>
                  </div>
                )}

                {error && (
                  <div role="alert" className="rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-3 py-2 text-xs text-rose-100">
                    {error}
                  </div>
                )}

                <MagneticButton
                  type="submit"
                  disabled={resetBusy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm tracking-wide"
                >
                  {resetBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>Send Reset Link</span>
                  {!resetBusy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-[#A8A095] transition hover:text-[#F5D799]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.backToSignIn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label htmlFor="reset-password" className="mb-1 block text-xs font-medium text-[#B5ADA2]">
                    New password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={resetBusy}
                      placeholder={t.passwordPlaceholderSignup}
                      className="solaris-input h-10 w-full pl-9 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#A8A095] transition hover:text-[#F5D799]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>

                  {password.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-full transition ${
                              pwStrength >= lvl
                                ? pwStrength === 1
                                  ? 'bg-[#F43F5E]'
                                  : pwStrength === 2
                                    ? 'bg-[#E8B86D]'
                                    : 'bg-[#2DD4A0]'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[10px] text-[#A8A095]">
                        {pwStrength === 1 ? t.pwWeak : pwStrength === 2 ? t.pwFair : t.pwStrong}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="reset-confirm" className="mb-1 block text-xs font-medium text-[#B5ADA2]">
                    Confirm new password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E867B]" aria-hidden="true" />
                    <input
                      id="reset-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={resetBusy}
                      placeholder="Re-enter your new password"
                      className="solaris-input h-10 w-full pl-9 pr-3.5 text-sm"
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/[0.12] px-3 py-2 text-xs text-rose-100">
                    {error}
                  </div>
                )}

                <MagneticButton
                  type="submit"
                  disabled={resetBusy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm tracking-wide"
                >
                  {resetBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>Update Password</span>
                  {!resetBusy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-[#A8A095] transition hover:text-[#F5D799]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.backToSignIn}
                </button>
              </form>
            )}
          </div>
        </motion.section>
      </main>
    </div>
  );
}
