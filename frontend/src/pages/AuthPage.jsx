import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import Scene3D from '../components/Scene3D';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function AuthPage({ apiOnline, modelMetrics }) {
  const { login, signup, demoLogin, authBusy } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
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
      setError(
        lang === 'hi'
          ? 'Apna naam likhein (kam se kam 2 letters).'
          : 'Please enter your name (at least 2 letters).'
      );
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError(lang === 'hi' ? 'Sahi email address daalein.' : 'Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError(
        lang === 'hi'
          ? 'Password kam se kam 8 letters ka hona chahiye.'
          : 'Password must be at least 8 characters.'
      );
      return;
    }
    if (!password) {
      setError(lang === 'hi' ? 'Apna password likhein.' : 'Please enter your password.');
      return;
    }

    try {
      if (mode === 'signup') {
        await signup({ fullName: fullName.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(
        err.message ||
          (lang === 'hi'
            ? 'Login nahi hua. Email aur password check karein.'
            : 'Could not sign in. Please check your email and password.')
      );
    }
  };

  const handleDemo = async () => {
    setError('');
    try {
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Could not start demo. Check if the backend server is running.');
    }
  };

  const steps = [
    { idx: '01', title: t.authStep1Title.replace(/^\d+\.\s*/, ''), desc: t.authStep1Desc },
    { idx: '02', title: t.authStep2Title.replace(/^\d+\.\s*/, ''), desc: t.authStep2Desc },
    { idx: '03', title: t.authStep3Title.replace(/^\d+\.\s*/, ''), desc: t.authStep3Desc },
  ];

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden px-4 py-4 sm:px-6 lg:py-5">
      {/* Subtle full-bleed floating 3D liquid orb on mobile/tablet */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-45 lg:hidden">
        <Scene3D variant="backdrop" className="h-full w-full" />
      </div>

      <main className="relative z-10 grid w-full max-w-6xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left Open Editorial Showcase + Free-Floating Borderless 3D Liquid Sculpture */}
        <motion.section
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden flex-col justify-between lg:col-span-7 lg:flex"
        >
          {/* Minimal Floating Brand & Live Pill Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BrandMark size="md" />
              <div>
                <div className="text-[17px] font-bold leading-tight tracking-[-0.02em] text-white">
                  EchoSight
                </div>
                <div className="text-[11px] font-medium tracking-[0.03em] text-slate-400">
                  {t.brandSub}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.11] bg-white/[0.045] px-3 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === null
                      ? 'bg-[#fbbf24]'
                      : apiOnline
                        ? 'live-pulse bg-[#34d399] shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                        : 'bg-[#fb7185]'
                  }`}
                />
                {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
              </span>
              <span className="rounded-full border border-[#a78bfa]/30 bg-[#a78bfa]/[0.12] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#ddd6fe] backdrop-blur-md tabular-nums">
                AI {accuracyPct}
              </span>
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Switch language between English and Hinglish"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.13] bg-white/[0.05] px-3 py-1 text-[11px] font-semibold text-slate-100 backdrop-blur-md transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.1]"
              >
                <Globe className="h-3 w-3 text-[#c4b5fd]" aria-hidden="true" />
                {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
              </button>
            </div>
          </div>

          {/* Flowing Magazine Headline + Borderless 3D Liquid Sculpture */}
          <div className="relative mt-6 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 backdrop-blur-md">
              <Sparkles className="h-3 w-3 text-[#f9a8d4]" aria-hidden="true" />
              <span className="eyebrow-soft text-[#e2e8f0]">{t.authTag}</span>
            </div>

            <h1 className="text-[2.65rem] font-bold leading-[1.04] tracking-[-0.035em] text-white xl:text-[3.35rem]">
              {t.authTitleLine1}{' '}
              <br />
              <span className="aurora-serif-text text-[1.16em] leading-[0.98] tracking-[-0.01em]">
                {t.authTitleLine2}
              </span>
            </h1>

            <p className="max-w-lg text-[14px] leading-relaxed text-slate-300 xl:text-[15px]">
              {t.authDesc}
            </p>
          </div>

          {/* Open, Frameless 3D Liquid-Iridescent Glass Sculpture — ZERO box border! */}
          <div className="relative -mx-4 my-1 h-48 w-[calc(100%+2rem)] xl:h-56">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-44 w-72 rounded-full bg-gradient-to-r from-[#8b5cf6]/20 via-[#ec4899]/16 to-[#5eead4]/16 blur-3xl" />
            </div>
            <Scene3D variant="auth" className="h-full w-full" />
            <div className="pointer-events-none absolute bottom-1.5 left-4 inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-[#07080d]/35 px-3 py-1 text-[10px] font-medium tracking-wide text-slate-300 backdrop-blur-md">
              <span className="live-pulse h-1.5 w-1.5 rounded-full bg-[#c4b5fd]" />
              {t.authOrbHint}
            </div>
          </div>

          {/* 3 Airy Translucent Step Pills — Always 100% Visible Above the Fold */}
          <div className="grid grid-cols-3 gap-3">
            {steps.map(({ idx, title, desc }) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/[0.09] bg-white/[0.035] px-3.5 py-3 backdrop-blur-xl transition duration-200 hover:border-white/[0.2] hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold text-[#c4b5fd]">{idx}</span>
                  <span className="h-px flex-1 bg-gradient-to-r from-[#c4b5fd]/40 to-transparent" />
                </div>
                <div className="mt-1.5 text-[13px] font-semibold text-white">{title}</div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Right Floating VisionOS Frosted Glass Auth Card */}
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="glass-auth-card mx-auto w-full max-w-md overflow-hidden p-6 sm:p-7 lg:col-span-5"
        >
          {/* Specular liquid-pearl top rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
          />

          {/* Mobile Header + Language Switch */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="text-[15px] font-bold tracking-[-0.02em] text-white">
                EchoSight
              </span>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language between English and Hinglish"
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-slate-100"
            >
              <Globe className="h-3 w-3 text-[#c4b5fd]" aria-hidden="true" />
              {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
            </button>
          </div>

          <div className="mb-4">
            <div className="eyebrow-soft mb-1 text-[#c4b5fd]">
              {mode === 'login' ? t.authCardLoginTag : t.authCardSignupTag}
            </div>
            <h2 className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-white">
              {mode === 'login' ? t.authCardLoginTitle : t.authCardSignupTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-[13px]">
              {mode === 'login' ? t.authCardLoginSub : t.authCardSignupSub}
            </p>
          </div>

          {/* Sliding Login / Sign Up Switch — Liquid Pearl Pill */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-4 grid grid-cols-2 rounded-xl border border-white/[0.1] bg-black/30 p-1"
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
                  className={`relative z-10 rounded-lg py-2 text-xs font-bold tracking-wide transition ${
                    active ? 'text-[#090b12]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-b from-white to-[#e6ebf5] shadow-[0_6px_18px_-6px_rgba(255,255,255,0.45)]"
                    />
                  )}
                  {tab === 'login' ? t.tabLogin : t.tabSignup}
                </button>
              );
            })}
          </div>

          {/* Show-Stopping 1-Click Iridescent Aurora Demo Button */}
          <button
            type="button"
            disabled={authBusy}
            onClick={handleDemo}
            className="btn-aurora group mb-4 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-[13px] tracking-wide"
          >
            {authBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 transition duration-300 group-hover:rotate-12" aria-hidden="true" />
            )}
            {t.demoBtn}
          </button>

          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.1]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {mode === 'login' ? 'OR USE EMAIL' : 'OR CREATE WITH EMAIL'}
            </span>
            <span className="h-px flex-1 bg-white/[0.1]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <AnimatePresence initial={false}>
              {mode === 'signup' && (
                <motion.div
                  key="full-name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-slate-300">
                    {t.fullNameLabel}
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={authBusy}
                      placeholder={t.fullNamePlaceholder}
                      className="glass-input w-full py-2.5 pl-10 pr-4 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-300">
                {t.emailLabel}
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={authBusy}
                  placeholder={t.emailPlaceholder}
                  className="glass-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-300">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authBusy}
                  placeholder={mode === 'signup' ? t.passwordPlaceholderSignup : t.passwordPlaceholderLogin}
                  className="glass-input w-full py-2.5 pl-10 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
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
                              ? 'bg-[#fb7185]'
                              : pwStrength === 2
                                ? 'bg-[#fbbf24]'
                                : 'bg-[#34d399]'
                            : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">
                    {pwStrength === 1 ? t.pwWeak : pwStrength === 2 ? t.pwFair : t.pwStrong}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-3.5 py-2 text-xs font-medium text-rose-100"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="btn-pearl inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
              {mode === 'login' ? t.submitLogin : t.submitSignup}
            </button>
          </form>

          {/* Compact Demo Credentials Copy Bar */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/[0.09] bg-black/25 px-3 py-2 font-mono text-[10px] text-slate-300">
            <span className="truncate">demo@echosight.ai · EchoSight@2026!</span>
            <button
              type="button"
              onClick={handleCopyCreds}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.14] bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-white transition hover:border-[#c4b5fd]/55 hover:bg-white/[0.12]"
            >
              {copied ? (
                <Check className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3 text-[#c4b5fd]" aria-hidden="true" />
              )}
              {copied ? t.copiedCreds : t.copyCreds}
            </button>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
