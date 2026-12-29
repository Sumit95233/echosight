import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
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
      setError(lang === 'hi' ? 'Apna naam likhein (kam se kam 2 letters).' : 'Please enter your name (at least 2 letters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError(lang === 'hi' ? 'Sahi email address daalein.' : 'Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError(lang === 'hi' ? 'Password kam se kam 8 letters ka hona chahiye.' : 'Password must be at least 8 characters.');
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
      setError(err.message || (lang === 'hi' ? 'Login nahi hua. Email aur password check karein.' : 'Could not sign in. Please check your email and password.'));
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
    { idx: '01', title: t.authStep1Title, desc: t.authStep1Desc },
    { idx: '02', title: t.authStep2Title, desc: t.authStep2Desc },
    { idx: '03', title: t.authStep3Title, desc: t.authStep3Desc },
  ];

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden px-4 py-4 sm:px-6 lg:py-5">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-45 lg:hidden">
        <Scene3D variant="backdrop" className="h-full w-full" />
      </div>

      <main className="relative z-10 grid w-full max-w-6xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Brand + 3D Orb (sized cleanly to fit 1280x720 & 1366x768 without cutting off!) */}
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="hidden flex-col space-y-4 lg:col-span-7 lg:flex"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c6ff00] text-[#09090b] shadow-[0_0_24px_rgba(198,255,0,0.3)]">
                <Activity className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold leading-tight tracking-tight text-[#fafaf9]">
                  ECHOSIGHT
                </div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6ff00]">
                  {t.brandSub}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0d0d11]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === null
                      ? 'bg-[#fbbf24]'
                      : apiOnline
                        ? 'beacon-dot bg-[#22f295] shadow-[0_0_8px_rgba(34,242,149,0.9)]'
                        : 'bg-[#ff3b6b]'
                  }`}
                />
                {apiOnline === null ? t.apiSyncing : apiOnline ? t.apiLive : t.apiOffline}
              </span>
              <span className="rounded-full border border-[#c6ff00]/30 bg-[#c6ff00]/10 px-2.5 py-1 font-mono text-[10px] font-bold text-[#c6ff00]">
                AI {accuracyPct}
              </span>
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Switch language"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0d0d11] px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-200 transition hover:border-[#c6ff00]/60 hover:text-[#c6ff00]"
              >
                <Globe className="h-3 w-3" aria-hidden="true" />
                {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="eyebrow text-[#c6ff00]">// {t.authTag}</div>
            <h1 className="font-display text-[2.15rem] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#fafaf9] xl:text-[2.7rem]">
              {t.authTitleLine1}
              <br />
              <span className="volt-glow-text">{t.authTitleLine2}</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-300">
              {t.authDesc}
            </p>
          </div>

          {/* Compact 3D Gyroscope Showcase — leaves full room for the 3 steps below */}
          <div className="signal-hero reticle h-44 w-full overflow-hidden xl:h-48">
            <Scene3D variant="orb" className="h-full w-full" />
            <div className="pointer-events-none absolute left-5 bottom-3 font-mono text-[10px] tracking-[0.14em] text-zinc-400">
              {t.authOrbHint.toUpperCase()}
            </div>
            <div className="pointer-events-none absolute right-6 bottom-3 font-mono text-[10px] tracking-[0.14em] text-[#c6ff00]/80">
              3D LIVE
            </div>
          </div>

          {/* 3 Crystal-Clear Steps (always 100% visible above the fold!) */}
          <div className="grid grid-cols-3 gap-3">
            {steps.map(({ idx, title, desc }) => (
              <div
                key={idx}
                className="signal-card border-white/[0.1] p-3.5 transition hover:border-[#c6ff00]/40"
              >
                <div className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#c6ff00]">
                  STEP {idx}
                </div>
                <div className="mt-1 text-xs font-bold text-[#fafaf9]">{title}</div>
                <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Right Easy Login / Sign Up Card */}
        <motion.section
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="signal-hero reticle mx-auto w-full max-w-md p-5 sm:p-7 lg:col-span-5"
        >
          {/* Mobile Header + Language Switch */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#c6ff00] text-[#09090b]">
                <Activity className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <span className="font-display text-base font-extrabold tracking-tight text-[#fafaf9]">
                ECHOSIGHT
              </span>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0d0d11] px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-200"
            >
              <Globe className="h-3 w-3" aria-hidden="true" />
              {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
            </button>
          </div>

          <div className="mb-4">
            <div className="eyebrow mb-1 text-[#c6ff00]">
              {mode === 'login' ? t.authCardLoginTag : t.authCardSignupTag}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#fafaf9]">
              {mode === 'login' ? t.authCardLoginTitle : t.authCardSignupTitle}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
              {mode === 'login' ? t.authCardLoginSub : t.authCardSignupSub}
            </p>
          </div>

          {/* Sliding Login / Sign Up Switch */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-4 grid grid-cols-2 rounded-xl border border-white/10 bg-[#060608] p-1"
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
                  className={`relative z-10 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
                    active ? 'text-[#09090b]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-[#c6ff00] shadow-[0_0_20px_rgba(198,255,0,0.3)]"
                    />
                  )}
                  {tab === 'login' ? t.tabLogin : t.tabSignup}
                </button>
              );
            })}
          </div>

          {/* Highlighted 1-Click Demo Button — easiest path right at top! */}
          <button
            type="button"
            disabled={authBusy}
            onClick={handleDemo}
            className="group mb-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#22f295]/50 bg-[#22f295]/12 px-4 py-2.5 text-sm font-bold text-[#22f295] shadow-[0_0_20px_rgba(34,242,149,0.12)] transition hover:border-[#22f295] hover:bg-[#22f295]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 transition group-hover:rotate-12" aria-hidden="true" />
            )}
            {t.demoBtn}
          </button>

          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              {mode === 'login' ? 'OR USE EMAIL' : 'OR CREATE WITH EMAIL'}
            </span>
            <span className="h-px flex-1 bg-white/10" />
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
                  <label htmlFor="auth-fullname" className="mb-1 block text-xs font-semibold text-zinc-300">
                    {t.fullNameLabel}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={authBusy}
                      placeholder={t.fullNamePlaceholder}
                      className="signal-input w-full py-2.5 pl-10 pr-4 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-zinc-300">
                {t.emailLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={authBusy}
                  placeholder={t.emailPlaceholder}
                  className="signal-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-xs font-semibold text-zinc-300">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authBusy}
                  placeholder={mode === 'signup' ? t.passwordPlaceholderSignup : t.passwordPlaceholderLogin}
                  className="signal-input w-full py-2.5 pl-10 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 transition hover:text-[#c6ff00]"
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
                              ? 'bg-[#ff3b6b]'
                              : pwStrength === 2
                                ? 'bg-[#fbbf24]'
                                : 'bg-[#22f295]'
                            : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {pwStrength === 1 ? t.pwWeak : pwStrength === 2 ? t.pwFair : t.pwStrong}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-3.5 py-2 text-xs font-medium text-[#ffd1dc]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="btn-volt inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm"
            >
              {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              {mode === 'login' ? t.submitLogin : t.submitSignup}
            </button>
          </form>

          {/* Demo credentials box with 1-click Copy */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060608]/80 px-3 py-2 font-mono text-[10px] text-zinc-400">
            <span className="truncate">
              demo@echosight.ai · EchoSight@2026!
            </span>
            <button
              type="button"
              onClick={handleCopyCreds}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/[0.05] px-2 py-1 text-[10px] font-bold text-zinc-200 transition hover:border-[#c6ff00]/50 hover:text-[#c6ff00]"
            >
              {copied ? <Check className="h-3 w-3 text-[#22f295]" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
              {copied ? t.copiedCreds : t.copyCreds}
            </button>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
