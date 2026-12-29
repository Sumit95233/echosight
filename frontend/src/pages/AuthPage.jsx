import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  UserCheck,
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import MagneticButton from '../components/MagneticButton';
import SentimentGlobe3D from '../components/SentimentGlobe3D';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const EQ_BARS = [
  { h: 42, color: '#2DD4A0', delay: 0.0 },
  { h: 78, color: '#2DD4A0', delay: 0.14 },
  { h: 64, color: '#2DD4A0', delay: 0.28 },
  { h: 94, color: '#2DD4A0', delay: 0.08 },
  { h: 52, color: '#2DD4A0', delay: 0.36 },
  { h: 84, color: '#2DD4A0', delay: 0.2 },
  { h: 68, color: '#2DD4A0', delay: 0.44 },
  { h: 48, color: '#E8B86D', delay: 0.18 },
  { h: 72, color: '#E8B86D', delay: 0.34 },
  { h: 90, color: '#F5D799', delay: 0.12 },
  { h: 58, color: '#E8B86D', delay: 0.48 },
  { h: 82, color: '#F5D799', delay: 0.24 },
  { h: 66, color: '#E8B86D', delay: 0.06 },
  { h: 44, color: '#E8B86D', delay: 0.4 },
  { h: 76, color: '#F43F5E', delay: 0.16 },
  { h: 54, color: '#F43F5E', delay: 0.32 },
  { h: 88, color: '#F43F5E', delay: 0.22 },
  { h: 46, color: '#F43F5E', delay: 0.46 },
];

const TICKER_ITEMS = [
  { label: 'iPhone 16 Pro', score: '+16.7', color: 'text-[#2DD4A0]' },
  { label: '#AIJobs · Reddit', score: '+4.2', color: 'text-[#F5D799]' },
  { label: 'Ensemble Accuracy', score: '88%', color: 'text-[#F5D799]' },
  { label: 'Live Scraping', score: 'SSRF-Safe', color: 'text-[#2DD4A0]' },
  { label: 'Negative Signals', score: 'Tracked', color: 'text-[#F43F5E]' },
  { label: 'CSV Exports', score: 'Formula-Safe', color: 'text-[#FAF6F0]' },
];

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

  const tickerContent = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#0B0A09]">
      {/* Architectural top gold rail */}
      <div className="hairline-gold fixed inset-x-0 top-0 z-30 h-[2px]" aria-hidden="true" />

      {/* Full-bleed custom GLSL 3D Liquid-Gold Acoustic Silk Topography (NO orbits!) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <SentimentGlobe3D
          positiveRatio={0.56}
          neutralRatio={0.26}
          negativeRatio={0.18}
          className="h-full w-full"
        />
      </div>

      {/* Subtle top/left editorial scrim keeping copy ultra-crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_62%_65%_at_22%_38%,rgba(11,10,9,0.82),transparent_74%),linear-gradient(180deg,rgba(11,10,9,0.72)_0%,transparent_24%,rgba(11,10,9,0.35)_100%)]"
      />

      {/* Top Architectural Bar with Live Signal Ticker */}
      <header className="relative z-20 border-b border-[#E8B86D]/[0.14] bg-[#0B0A09]/55 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex shrink-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-display text-sm font-bold tracking-tight text-[#FAF6F0]">EchoSight</span>
            <span className="hidden rounded border border-[#E8B86D]/30 bg-[#E8B86D]/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#F5D799] sm:inline">
              Solaris
            </span>
          </div>

          {/* Smooth looping horizontal telemetry ticker */}
          <div className="hidden max-w-md flex-1 overflow-hidden border-x border-[#E8B86D]/15 px-3 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)] lg:block xl:max-w-xl" aria-hidden="true">
            <div className="ticker-track items-center gap-6 font-mono text-[10px]">
              {tickerContent.map((item, i) => (
                <span key={`${item.label}-${i}`} className="inline-flex shrink-0 items-center gap-2 text-[#A8A095]">
                  <span>{item.label}</span>
                  <span className={`font-semibold ${item.color}`}>{item.score}</span>
                  <span className="text-[#E8B86D]/35">◆</span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 font-mono text-[10px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/[0.1] bg-[#12100E]/80 px-2.5 py-1 text-[#A8A095]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiOnline === null
                    ? 'bg-[#E8B86D]'
                    : apiOnline
                      ? 'status-pulse bg-[#2DD4A0] shadow-[0_0_8px_rgba(45,212,160,0.9)]'
                      : 'bg-[#F43F5E]'
                }`}
              />
              {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
            </span>
            <span className="hidden rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/10 px-2.5 py-1 font-semibold text-[#F5D799] tabular-nums sm:inline">
              ML {accuracyPct}
            </span>
          </div>
        </div>
      </header>

      {/* Main Split Architectural Stage */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 items-center gap-8 px-4 py-6 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-4">
        {/* Left: Editorial Headline + Live Breathing Acoustic Equalizer */}
        <section className="hidden flex-col justify-between space-y-8 lg:col-span-7 lg:flex">
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35 }}
              className="flex items-center gap-3"
            >
              <span className="h-px w-10 bg-gradient-to-r from-[#E8B86D] to-transparent" aria-hidden="true" />
              <span className="solaris-eyebrow">Acoustic & Text Sentiment Architecture</span>
            </motion.div>

            {/* Word-level masked clip reveal headline */}
            <h1 className="font-display text-[3.35rem] font-extrabold leading-[0.98] tracking-[-0.038em] text-[#FAF6F0] xl:text-[4.15rem]">
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  Signal Clarity.
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  className="gold-gradient-text block"
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.1, duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                >
                  Built In Gold.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.42 }}
              className="max-w-lg text-[15px] leading-relaxed text-[#A8A095]"
            >
              Decode product reviews, social chatter, and raw customer voices through hybrid VADER + TF-IDF intelligence and real-time 3D wave telemetry.
            </motion.p>
          </div>

          {/* Sleek Live Breathing Acoustic Sentiment Equalizer Strip */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.45 }}
            className="max-w-lg rounded-2xl border border-[#E8B86D]/[0.18] bg-[#12100E]/55 p-4 backdrop-blur-xl"
          >
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8A095]">
              <span>Live Polarity Spectrum</span>
              <span className="text-[#F5D799]">Hybrid Engine · Active</span>
            </div>
            <div className="flex h-12 items-end justify-between gap-1.5" aria-hidden="true">
              {EQ_BARS.map((bar, idx) => (
                <span
                  key={idx}
                  className="eq-bar flex-1 rounded-full"
                  style={{
                    height: `${bar.h}%`,
                    backgroundColor: bar.color,
                    animationDelay: `${bar.delay}s`,
                    opacity: 0.88,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#FAF6F0]/[0.07] pt-2.5 font-mono text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-[#2DD4A0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4A0]" /> Positive Signal
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F5D799]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8B86D]" /> Neutral Balance
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F43F5E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F43F5E]" /> Negative Risk
              </span>
            </div>
          </motion.div>
        </section>

        {/* Right: Auth Card with Rotating Conic Gold Border Beam */}
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[430px] lg:col-span-5"
        >
          <div className="gold-beam-frame shadow-[0_36px_90px_-24px_rgba(0,0,0,0.95)]">
            <div className="relative z-10 rounded-[1.14rem] bg-gradient-to-b from-[#15120F]/95 to-[#0D0B09]/[0.97] p-6 backdrop-blur-2xl sm:p-7">
              <div className="mb-4">
                <div className="solaris-eyebrow mb-1">
                  {mode === 'login' ? t.authCardLoginTag : t.authCardSignupTag}
                </div>
                <h2 className="font-display text-[1.7rem] font-bold leading-tight tracking-tight text-[#FAF6F0]">
                  {mode === 'login' ? 'Enter Console' : 'Create Workspace'}
                </h2>
                <p className="mt-1 text-xs text-[#A8A095] sm:text-[13px]">
                  {mode === 'login' ? t.authCardLoginSub : t.authCardSignupSub}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-5 grid grid-cols-2 border-b border-[#FAF6F0]/[0.1]"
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
                      className={`relative py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                        active ? 'text-[#F5D799]' : 'text-[#A8A095] hover:text-[#FAF6F0]'
                      }`}
                    >
                      {tab === 'login' ? t.tabLogin : t.tabSignup}
                      {active && (
                        <motion.span
                          layoutId="solaris-auth-tab-beam"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-gradient-to-r from-[#C87D32] via-[#F5D799] to-[#C87D32] shadow-[0_0_12px_rgba(232,184,109,0.9)]"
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
                      <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-[#A8A095]">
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
                        className="solaris-input h-10 w-full px-3.5 text-sm"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-[#A8A095]">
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
                    className="solaris-input h-10 w-full px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-[#A8A095]">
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
                      className="solaris-input h-10 w-full pl-3.5 pr-10 text-sm"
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
                  {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  {mode === 'login' ? 'Enter Console' : 'Create Workspace'}
                </MagneticButton>
              </form>

              <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#FAF6F0]/[0.09]" />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A8A095]">or</span>
                <span className="h-px flex-1 bg-[#FAF6F0]/[0.09]" />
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

              <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#E8B86D]/15 bg-[#090807]/85 px-3 py-2 font-mono text-[10px] text-[#A8A095]">
                <span className="truncate">demo@echosight.ai · EchoSight@2026!</span>
                <button
                  type="button"
                  onClick={handleCopyCreds}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E8B86D]/25 bg-[#E8B86D]/10 px-2 py-0.5 text-[10px] font-semibold text-[#F5D799] transition hover:bg-[#E8B86D]/20"
                >
                  {copied ? <Check className="h-3 w-3 text-[#2DD4A0]" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                  {copied ? t.copiedCreds : t.copyCreds}
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
