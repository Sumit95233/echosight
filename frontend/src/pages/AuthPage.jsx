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
  Sparkles,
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

  const telemetry = [
    { label: '900+ Nodes', desc: 'Instanced 3D Constellation' },
    { label: `ML ${accuracyPct}`, desc: 'Hybrid VADER + TF-IDF' },
    { label: '60 FPS', desc: 'GPU WebGL Telemetry' },
  ];

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden px-4 py-4 sm:px-6 lg:py-5">
      {/* Subtle deep-space radial atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_45%_at_25%_30%,rgba(6,182,212,0.12),transparent_65%),radial-gradient(ellipse_55%_45%_at_80%_75%,rgba(16,185,129,0.09),transparent_65%)]"
      />

      <main className="relative z-10 grid w-full max-w-[1200px] grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Futuristic Headline + Open Borderless 3D Neural Sentiment Cyber-Globe */}
        <motion.section
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="hidden flex-col justify-between lg:col-span-7 lg:flex"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" />
              <div>
                <div className="font-display text-base font-bold leading-tight tracking-tight text-white">
                  EchoSight
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#67E8F9]">
                  {t.brandSub}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-slate-200 backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline === null
                      ? 'bg-[#F59E0B]'
                      : apiOnline
                        ? 'status-pulse bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                        : 'bg-[#F43F5E]'
                  }`}
                />
                {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-2.5 py-1 text-[#67E8F9] tabular-nums">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                ML {accuracyPct}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1">
              <Sparkles className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
              <span className="cyber-eyebrow text-[#6EE7B7]">{t.authTag}</span>
            </div>
            <h1 className="font-display text-[2.45rem] font-bold leading-[1.06] tracking-[-0.03em] text-white xl:text-[3rem]">
              {t.authTitleLine1}{' '}
              <br />
              <span className="cyber-gradient-text">{t.authTitleLine2}</span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-slate-300">{t.authDesc}</p>
          </div>

          {/* Interactive 3D Neural Sentiment Constellation / Cyber-Globe (900 instanced particles) */}
          <div className="relative -mx-4 my-1 h-56 w-[calc(100%+2rem)] xl:h-64">
            <SentimentGlobe3D
              positiveRatio={0.56}
              neutralRatio={0.26}
              negativeRatio={0.18}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute bottom-2 left-4 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#030712]/60 px-3 py-1 font-mono text-[10px] text-slate-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Pos
              <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4]" />
              Neu
              <span className="h-1.5 w-1.5 rounded-full bg-[#F43F5E]" />
              Neg
              <span className="text-slate-500">· Move cursor to orbit</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {telemetry.map(({ label, desc }) => (
              <div
                key={label}
                className="cyber-glass px-3.5 py-2.5 transition hover:border-[#06B6D4]/35"
              >
                <div className="font-mono text-xs font-bold text-[#67E8F9] tabular-nums">{label}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{desc}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Right: 3D Tilt Spotlight Glass Auth Card */}
        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[430px] lg:col-span-5"
        >
          <TiltCard
            maxTilt={3}
            glowColor="rgba(6, 182, 212, 0.65)"
            innerSheen="rgba(16, 185, 129, 0.08)"
            className="cyber-glass-strong p-6 sm:p-7"
          >
            <div className="mb-4 flex items-center gap-2.5 lg:hidden">
              <BrandMark size="sm" />
              <span className="font-display text-sm font-bold text-white">EchoSight</span>
            </div>

            <div className="mb-4">
              <div className="cyber-eyebrow mb-1">
                {mode === 'login' ? t.authCardLoginTag : t.authCardSignupTag}
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                {mode === 'login' ? t.authCardLoginTitle : t.authCardSignupTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400 sm:text-[13px]">
                {mode === 'login' ? t.authCardLoginSub : t.authCardSignupSub}
              </p>
            </div>

            {/* Sliding layoutId glowing pill switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="relative mb-4 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#030712]/80 p-1"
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
                    className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition ${
                      active ? 'text-[#030712]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-glow-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-[#10B981] to-[#06B6D4] shadow-[0_0_20px_-2px_rgba(6,182,212,0.7)]"
                      />
                    )}
                    {tab === 'login' ? t.tabLogin : t.tabSignup}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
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
                    <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-slate-300">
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
                      className="cyber-input h-10 w-full px-3.5 text-sm"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-300">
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
                  className="cyber-input h-10 w-full px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-300">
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
                    className="cyber-input h-10 w-full pl-3.5 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-[#67E8F9]"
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
                                  ? 'bg-[#F59E0B]'
                                  : 'bg-[#10B981]'
                              : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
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
                className="inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm"
              >
                {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                {mode === 'login' ? t.submitLogin : t.submitSignup}
              </MagneticButton>
            </form>

            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">or</span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>

            <MagneticButton
              variant="secondary"
              disabled={authBusy}
              onClick={handleDemo}
              className="inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm"
            >
              {authBusy ? <Loader2 className="h-4 w-4 animate-spin text-[#06B6D4]" aria-hidden="true" /> : <UserCheck className="h-4 w-4 text-[#10B981]" aria-hidden="true" />}
              {t.demoBtn}
            </MagneticButton>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#030712]/70 px-3 py-2 font-mono text-[10px] text-slate-300">
              <span className="truncate">demo@echosight.ai · EchoSight@2026!</span>
              <button
                type="button"
                onClick={handleCopyCreds}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-white/[0.12] bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-white transition hover:border-[#06B6D4]/50 hover:text-[#67E8F9]"
              >
                {copied ? <Check className="h-3 w-3 text-[#10B981]" aria-hidden="true" /> : <Copy className="h-3 w-3 text-[#06B6D4]" aria-hidden="true" />}
                {copied ? t.copiedCreds : t.copyCreds}
              </button>
            </div>
          </TiltCard>
        </motion.section>
      </main>
    </div>
  );
}
