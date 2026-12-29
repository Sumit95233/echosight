import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  UserCheck,
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const PREVIEW_DATA = {
  '7D': {
    score: '+58',
    delta: '+4.2%',
    volume: '1,420 mentions',
    pos: 64.1,
    neu: 22.8,
    neg: 13.1,
    points: [38, 44, 41, 52, 49, 55, 58],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  '14D': {
    score: '+64',
    delta: '+8.4%',
    volume: '3,280 mentions',
    pos: 68.4,
    neu: 19.2,
    neg: 12.4,
    points: [42, 46, 44, 51, 54, 49, 57, 55, 60, 58, 62, 61, 63, 64],
    labels: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'D14'],
  },
  '30D': {
    score: '+71',
    delta: '+12.9%',
    volume: '8,940 mentions',
    pos: 72.0,
    neu: 16.5,
    neg: 11.5,
    points: [45, 48, 47, 52, 50, 56, 58, 55, 61, 63, 66, 65, 69, 71],
    labels: ['W1', 'W1', 'W1', 'W2', 'W2', 'W2', 'W2', 'W3', 'W3', 'W3', 'W4', 'W4', 'W4', 'Now'],
  },
};

function MiniDashboardPreview() {
  const [range, setRange] = useState('14D');
  const [activeTone, setActiveTone] = useState('Positive');
  const [hoverIdx, setHoverIdx] = useState(null);

  const current = PREVIEW_DATA[range];
  const pts = current.points;
  const w = 520;
  const h = 112;
  const padX = 8;
  const padY = 14;
  const minVal = Math.min(...pts) - 6;
  const maxVal = Math.max(...pts) + 6;

  const coords = pts.map((v, i) => {
    const x = padX + (i / (pts.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (v - minVal) / (maxVal - minVal)) * (h - padY * 2);
    return { x, y, v, label: current.labels[i] };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`;

  const strokeHex =
    activeTone === 'Positive' ? '#10B981' : activeTone === 'Neutral' ? '#F59E0B' : '#F43F5E';

  const hovered = hoverIdx != null ? coords[hoverIdx] : coords[coords.length - 1];

  const tones = [
    { key: 'Positive', pct: current.pos, dot: 'bg-[#10B981]', text: 'text-[#10B981]' },
    { key: 'Neutral', pct: current.neu, dot: 'bg-[#F59E0B]', text: 'text-[#F59E0B]' },
    { key: 'Negative', pct: current.neg, dot: 'bg-[#F43F5E]', text: 'text-[#F43F5E]' },
  ];

  return (
    <div className="saas-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          <span className="text-xs font-medium text-[#FAFAFA]">Live Preview</span>
          <span className="text-xs text-[#71717A]">·</span>
          <span className="text-xs tabular-nums text-[#A1A1AA]">{current.volume}</span>
        </div>
        <div role="tablist" aria-label="Preview timeframe" className="inline-flex rounded-md border border-white/[0.08] bg-[#09090B] p-0.5">
          {['7D', '14D', '30D'].map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={range === r}
              onClick={() => {
                setRange(r);
                setHoverIdx(null);
              }}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                range === r ? 'bg-[#1C1C1F] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[#A1A1AA]">Net Sentiment Score</div>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold tracking-tight tabular-nums text-[#FAFAFA]">
                {current.score}
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#10B981]">
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                {current.delta}
              </span>
            </div>
          </div>
          <div className="text-right text-[11px] tabular-nums text-[#A1A1AA]">
            <div>{hovered.label}</div>
            <div className="font-medium text-[#FAFAFA]">Index {hovered.v}</div>
          </div>
        </div>

        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="h-[112px] w-full overflow-visible"
            role="img"
            aria-label={`Sentiment trend sparkline for ${range}`}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="previewSparkFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeHex} stopOpacity="0.18" />
                <stop offset="100%" stopColor={strokeHex} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((pct) => (
              <line
                key={pct}
                x1={padX}
                x2={w - padX}
                y1={h * pct}
                y2={h * pct}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 3"
              />
            ))}
            <path d={areaPath} fill="url(#previewSparkFill)" />
            <path
              d={linePath}
              fill="none"
              stroke={strokeHex}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {hovered && (
              <>
                <line
                  x1={hovered.x}
                  x2={hovered.x}
                  y1={padY}
                  y2={h}
                  stroke="rgba(255,255,255,0.16)"
                  strokeDasharray="2 2"
                />
                <circle cx={hovered.x} cy={hovered.y} r="4" fill={strokeHex} stroke="#111113" strokeWidth="2" />
              </>
            )}
            {coords.map((c, idx) => (
              <rect
                key={idx}
                x={c.x - w / pts.length / 2}
                y={0}
                width={w / pts.length}
                height={h}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            ))}
          </svg>
        </div>

        <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div style={{ width: `${current.pos}%` }} className="bg-[#10B981] transition-all duration-200" />
          <div style={{ width: `${current.neu}%` }} className="bg-[#F59E0B] transition-all duration-200" />
          <div style={{ width: `${current.neg}%` }} className="bg-[#F43F5E] transition-all duration-200" />
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {tones.map(({ key, pct, dot, text }) => {
            const active = activeTone === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTone(key)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-white/[0.2] bg-white/[0.05]'
                    : 'border-white/[0.07] bg-[#09090B]/60 hover:border-white/[0.14]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FAFAFA]">
                  <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                  {key}
                </span>
                <span className={`text-[11px] font-semibold tabular-nums ${text}`}>{pct}%</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AuthPage({ apiOnline, modelMetrics }) {
  const { login, signup, demoLogin, authBusy } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '88%';

  const pwStrength =
    password.length === 0
      ? 0
      : password.length < 8
        ? 1
        : /[A-Z]/.test(password) && /[^a-zA-Z0-9]/.test(password) && password.length >= 10
          ? 3
          : 2;

  const handleCopyCreds = async () => {
    try {
      await navigator.clipboard.writeText('demo@echosight.ai / EchoSight@2026!');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted browsers.
    }
  };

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

  const handleDemo = async () => {
    setError('');
    try {
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Unable to start demo session. Verify the API server is running.');
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-[#09090B] px-4 py-6 sm:px-6 lg:py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_40%_at_50%_-10%,rgba(255,255,255,0.06),transparent_65%)]"
      />

      <main className="relative z-10 grid w-full max-w-[1160px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="hidden flex-col space-y-5 lg:col-span-7 lg:flex"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" />
              <span className="text-[15px] font-semibold tracking-tight text-[#FAFAFA]">
                EchoSight
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111113] px-2.5 py-1">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline === null
                      ? 'bg-[#F59E0B]'
                      : apiOnline
                        ? 'bg-[#10B981]'
                        : 'bg-[#F43F5E]'
                  }`}
                />
                {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
              </span>
              <span className="rounded-md border border-white/[0.08] bg-[#111113] px-2.5 py-1 tabular-nums">
                Model {accuracyPct}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-[2.05rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#FAFAFA] xl:text-[2.35rem]">
              {t.authTitleLine1}{' '}
              <br />
              <span className="text-[#A1A1AA]">{t.authTitleLine2}</span>
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#A1A1AA]">
              {t.authDesc}
            </p>
          </div>

          <MiniDashboardPreview />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="saas-card mx-auto w-full max-w-[420px] p-6 sm:p-7 lg:col-span-5"
        >
          <div className="mb-5 flex items-center gap-2.5 lg:hidden">
            <BrandMark size="sm" />
            <span className="text-sm font-semibold tracking-tight text-[#FAFAFA]">EchoSight</span>
          </div>

          <div className="mb-5">
            <h2 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
              {mode === 'login' ? t.authCardLoginTitle : t.authCardSignupTitle}
            </h2>
            <p className="mt-1 text-[13px] text-[#A1A1AA]">
              {mode === 'login' ? t.authCardLoginSub : t.authCardSignupSub}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-5 grid grid-cols-2 rounded-lg border border-white/[0.08] bg-[#09090B] p-1"
          >
            {['login', 'signup'].map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(tab);
                    setError('');
                  }}
                  className={`rounded-md py-1.5 text-[13px] font-medium transition ${
                    active ? 'bg-[#18181B] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab === 'login' ? t.tabLogin : t.tabSignup}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            <AnimatePresence initial={false}>
              {mode === 'signup' && (
                <motion.div
                  key="full-name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.16 }}
                  className="overflow-hidden"
                >
                  <label htmlFor="auth-fullname" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                    {t.fullNameLabel}
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={authBusy}
                    placeholder={t.fullNamePlaceholder}
                    className="saas-input h-10 w-full px-3 text-sm"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                {t.emailLabel}
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={authBusy}
                placeholder={t.emailPlaceholder}
                className="saas-input h-10 w-full px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authBusy}
                  placeholder={mode === 'signup' ? t.passwordPlaceholderSignup : t.passwordPlaceholderLogin}
                  className="saas-input h-10 w-full pl-3 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#A1A1AA] transition hover:text-[#FAFAFA]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>

              {mode === 'signup' && password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1 flex-1 rounded-full transition ${
                          pwStrength >= lvl
                            ? pwStrength === 1
                              ? 'bg-[#F43F5E]'
                              : pwStrength === 2
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#10B981]'
                            : 'bg-white/[0.08]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#A1A1AA]">
                    {pwStrength === 1 ? t.pwWeak : pwStrength === 2 ? t.pwFair : t.pwStrong}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button type="submit" disabled={authBusy} className="btn-primary inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm">
              {authBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {mode === 'login' ? t.submitLogin : t.submitSignup}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">or</span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button type="button" disabled={authBusy} onClick={handleDemo} className="btn-secondary inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm">
            {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserCheck className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />}
            {t.demoBtn}
          </button>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#09090B] px-3 py-2 text-[11px] tabular-nums text-[#A1A1AA]">
            <span className="truncate">demo@echosight.ai · EchoSight@2026!</span>
            <button
              type="button"
              onClick={handleCopyCreds}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-white/[0.1] bg-[#111113] px-2 py-0.5 text-[11px] font-medium text-[#FAFAFA] transition hover:border-white/[0.2]"
            >
              {copied ? <Check className="h-3 w-3 text-[#10B981]" aria-hidden="true" /> : <Copy className="h-3 w-3 text-[#A1A1AA]" aria-hidden="true" />}
              {copied ? t.copiedCreds : t.copyCreds}
            </button>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
