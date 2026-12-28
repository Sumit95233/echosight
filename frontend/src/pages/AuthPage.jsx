import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import Scene3D from '../components/Scene3D';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Cpu,
    title: 'Hybrid ML Engine',
    desc: '55% TF-IDF Logistic Regression blended with 45% NLTK VADER.',
  },
  {
    icon: Zap,
    title: '4 Live Ingestion Modes',
    desc: 'Product URLs, Reddit/X chatter, raw text batches, and CSV uploads.',
  },
  {
    icon: ShieldCheck,
    title: 'Session-Secured History',
    desc: 'scrypt password hashing, HS256 JWTs, and SQLite token revocation.',
  },
];

export default function AuthPage({ apiOnline, modelMetrics }) {
  const { login, signup, demoLogin, authBusy } = useAuth();
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const accuracyPct =
    modelMetrics?.accuracy != null ? `${Math.round(modelMetrics.accuracy * 100)}%` : '90%';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    try {
      if (mode === 'signup') {
        await signup({ fullName: fullName.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    }
  };

  const handleDemo = async () => {
    setError('');
    try {
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Could not start demo session. Verify the backend is running.');
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      {/* Subtle 3D atmospheric canvas */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-60 lg:hidden">
        <Scene3D variant="backdrop" className="h-full w-full" />
      </div>

      <main className="relative z-10 grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left 3D Brand Showcase (Desktop) */}
        <motion.section
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="hidden flex-col justify-between space-y-6 lg:col-span-7 lg:flex"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/35">
              <Activity className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl font-extrabold tracking-tight text-slate-50">
                EchoSight
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300/90">
                AI Sentiment Intelligence
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-400/20 bg-slate-900/75 px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === null
                      ? 'bg-amber-400'
                      : apiOnline
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                        : 'bg-rose-500'
                  }`}
                />
                {apiOnline === null ? 'Connecting API' : apiOnline ? 'Backend Online' : 'Backend Offline'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 font-mono text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Model Accuracy: {accuracyPct}
              </span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-50 xl:text-5xl">
              See the emotion behind{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                every voice
              </span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 xl:text-base">
              Scrape live product reviews and social chatter, visualize 3D polarity signals,
              and track emotion drivers inside a secure analyst workspace.
            </p>
          </div>

          {/* Embedded 3D Neural Orb Showcase */}
          <div className="echo-card relative h-64 w-full overflow-hidden">
            <Scene3D variant="orb" className="h-full w-full" />
            <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>INTERACTIVE WEBGL TELEMETRY</span>
              <span>MOVE CURSOR TO ORBIT</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="echo-card p-3.5">
                <Icon className="mb-2 h-4 w-4 text-cyan-400" aria-hidden="true" />
                <div className="text-xs font-bold text-slate-100">{title}</div>
                <p className="mt-1 text-[11px] leading-snug text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Right Glassmorphic Auth Card */}
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="echo-glass-strong mx-auto w-full max-w-md p-6 sm:p-8 lg:col-span-5"
        >
          {/* Mobile Brand Header */}
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-50">
                EchoSight
              </span>
            </div>
            <span className="font-mono text-[11px] text-indigo-300">{accuracyPct} Acc</span>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-50">
              {mode === 'login' ? 'Sign in to workspace' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {mode === 'login'
                ? 'Access your saved sentiment runs, exports, and analytics.'
                : 'Start tracking products and social conversations in seconds.'}
            </p>
          </div>

          {/* Animated Sliding Mode Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-6 grid grid-cols-2 rounded-xl border border-slate-400/15 bg-[#080c15] p-1"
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
                  className={`relative z-10 rounded-lg py-2 text-sm font-semibold transition ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 shadow-md shadow-indigo-500/30"
                    />
                  )}
                  {tab === 'login' ? 'Login' : 'Sign Up'}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
                  <label
                    htmlFor="auth-fullname"
                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={authBusy}
                      placeholder="Alex Mercer"
                      className="echo-input w-full py-2.5 pl-10 pr-4 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={authBusy}
                  placeholder="you@company.com"
                  className="echo-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authBusy}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                  className="echo-input w-full py-2.5 pl-10 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-slate-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-400/15" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              or instant preview
            </span>
            <span className="h-px flex-1 bg-slate-400/15" />
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleDemo}
            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-200 transition hover:border-emerald-400/70 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles
                className="h-4 w-4 text-emerald-400 transition group-hover:rotate-12"
                aria-hidden="true"
              />
            )}
            1-Click Demo Login
          </button>

          <p className="mt-4 text-center font-mono text-[11px] text-slate-500">
            Demo: demo@echosight.ai · EchoSight@2026!
          </p>
        </motion.section>
      </main>
    </div>
  );
}
