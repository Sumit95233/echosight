import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  UserCheck,
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import MagneticButton from '../components/MagneticButton';
import SentimentGlobe3D from '../components/SentimentGlobe3D';
import TiltCard from '../components/TiltCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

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
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-6 sm:px-6 lg:py-0">
      {/* Top brushed-gold architectural accent line */}
      <div className="hairline-gold pointer-events-none fixed inset-x-0 top-0 z-30 h-[2px]" aria-hidden="true" />

      {/* Full-bleed background 3D Brushed-Gold Celestial Astrolabe stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center opacity-45 lg:left-[12%] lg:justify-center lg:opacity-92"
      >
        <div className="h-[520px] w-[520px] sm:h-[640px] sm:w-[640px] xl:h-[760px] xl:w-[760px]">
          <SentimentGlobe3D
            positiveRatio={0.56}
            neutralRatio={0.26}
            negativeRatio={0.18}
            className="h-full w-full"
          />
        </div>
      </div>

      {/* Subtle left-side scrim so editorial headline stays razor crisp over the sweeping Saturn disc */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_55%_65%_at_18%_50%,rgba(11,10,9,0.92),transparent_68%)]"
      />

      <main className="relative z-10 grid w-full max-w-[1260px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-6">
        {/* Left: Commanding Editorial Brand & Typography Column */}
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="hidden flex-col justify-between space-y-10 lg:col-span-6 lg:flex"
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" />
              <div>
                <div className="font-display text-lg font-bold leading-tight tracking-tight text-[#FAF6F0]">
                  EchoSight
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#E8B86D]">
                  Solaris Edition
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/[0.1] bg-[#12100E]/85 px-2.5 py-1 text-[#A8A095] backdrop-blur-md">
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
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E8B86D]/30 bg-[#E8B86D]/10 px-2.5 py-1 font-semibold text-[#F5D799] tabular-nums">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                ML {accuracyPct}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#E8B86D]" aria-hidden="true" />
              <span className="solaris-eyebrow">Precision Sentiment Telemetry</span>
            </div>

            <h1 className="font-display text-[3.1rem] font-extrabold leading-[0.98] tracking-[-0.035em] text-[#FAF6F0] xl:text-[3.85rem]">
              Read Every Signal.{' '}
              <br />
              <span className="gold-gradient-text">Own The Verdict.</span>
            </h1>

            <p className="max-w-md text-[15px] leading-relaxed text-[#A8A095]">
              Scrape product reviews, track social discourse, score raw feedback, and dissect polarity drivers inside a GPU-accelerated 3D command suite.
            </p>
          </div>

          {/* Architectural hairline KPI bar (no generic boxed cards) */}
          <div className="space-y-4">
            <div className="flex items-center divide-x divide-[#E8B86D]/20 border-y border-[#E8B86D]/20 py-4 backdrop-blur-sm">
              <div className="pr-6">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#FAF6F0]">900+</div>
                <div className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#A8A095]">3D Nodes</div>
              </div>
              <div className="px-6">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#F5D799]">{accuracyPct}</div>
                <div className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#A8A095]">ML Accuracy</div>
              </div>
              <div className="pl-6">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#2DD4A0]">4</div>
                <div className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#A8A095]">Live Sources</div>
              </div>
            </div>

            <div className="flex items-center gap-5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8A095]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2DD4A0]" /> Positive
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E8B86D]" /> Neutral
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#F43F5E]" /> Negative
              </span>
            </div>
          </div>
        </motion.section>

        {/* Right: Smoked-Titanium Glass Auth Panel */}
        <motion.section
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[430px] lg:col-span-5 lg:col-start-8"
        >
          <TiltCard
            maxTilt={2.4}
            glowColor="rgba(245, 215, 153, 0.65)"
            innerSheen="rgba(232, 184, 109, 0.08)"
            className="solaris-auth-card rounded-[1.15rem] border-0 p-6 sm:p-7"
          >
            <div className="mb-4 flex items-center justify-between lg:hidden">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" />
                <span className="font-display text-sm font-bold text-[#FAF6F0]">EchoSight</span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E8B86D]">Solaris</span>
            </div>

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

            {/* Sleek sliding brushed-gold underline tabs */}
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
                        layoutId="solaris-auth-underline"
                        transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                        className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-gradient-to-r from-[#C87D32] via-[#F5D799] to-[#C87D32] shadow-[0_0_12px_rgba(232,184,109,0.85)]"
                      />
                    )}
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
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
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
                <div role="alert" className="rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/12 px-3 py-2 text-xs text-rose-100">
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

            <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#E8B86D]/15 bg-[#090807]/80 px-3 py-2 font-mono text-[10px] text-[#A8A095]">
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
          </TiltCard>
        </motion.section>
      </main>
    </div>
  );
}
