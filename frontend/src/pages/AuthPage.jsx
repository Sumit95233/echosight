import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import Scene3D from '../components/Scene3D';
import { useAuth } from '../context/AuthContext';

const SPECS = [
  {
    idx: '01',
    title: 'HYBRID ENGINE',
    desc: '55% TF-IDF LogReg fused with 45% NLTK VADER.',
  },
  {
    idx: '02',
    title: '4 INGEST MODES',
    desc: 'Product URLs, Reddit/X, raw text & CSV uploads.',
  },
  {
    idx: '03',
    title: 'SESSION VAULT',
    desc: 'scrypt hashes, HS256 JWTs & SQLite revocation.',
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
      <div className="pointer-events-none fixed inset-0 z-0 opacity-50 lg:hidden">
        <Scene3D variant="backdrop" className="h-full w-full" />
      </div>

      <main className="relative z-10 grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="hidden flex-col justify-between space-y-6 lg:col-span-7 lg:flex"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#c6ff00] text-[#09090b] shadow-[0_0_28px_rgba(198,255,0,0.3)]">
                <Activity className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <div>
                <div className="font-display text-xl font-extrabold tracking-tight text-[#fafaf9]">
                  ECHOSIGHT
                </div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c6ff00]">
                  Signal Lab // v2.0
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0d0d11]/90 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === null
                      ? 'bg-[#fbbf24]'
                      : apiOnline
                        ? 'beacon-dot bg-[#22f295] shadow-[0_0_8px_rgba(34,242,149,0.9)]'
                        : 'bg-[#ff3b6b]'
                  }`}
                />
                {apiOnline === null ? 'SYNCING' : apiOnline ? 'API LIVE' : 'OFFLINE'}
              </span>
              <span className="rounded-full border border-[#c6ff00]/30 bg-[#c6ff00]/10 px-3 py-1 font-mono text-[11px] font-bold text-[#c6ff00]">
                ACC {accuracyPct}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="eyebrow text-[#c6ff00]">// SENTIMENT TELEMETRY ENGINE</div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.03] tracking-[-0.03em] text-[#fafaf9] xl:text-[3.5rem]">
              Raw voices in.
              <br />
              <span className="volt-glow-text">Pure signal out.</span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-zinc-400 xl:text-base">
              Scrape live product reviews and social chatter, inspect 3D polarity vectors,
              and isolate complaint drivers inside one razor-sharp analyst console.
            </p>
          </div>

          <div className="signal-hero reticle h-64 w-full overflow-hidden">
            <Scene3D variant="orb" className="h-full w-full" />
            <div className="pointer-events-none absolute left-6 top-4 font-mono text-[10px] tracking-[0.18em] text-zinc-500">
              SYS.WEBGL // GYRO-CORE
            </div>
            <div className="pointer-events-none absolute bottom-4 left-6 font-mono text-[10px] tracking-[0.14em] text-zinc-500">
              MOVE CURSOR TO ORBIT
            </div>
            <div className="pointer-events-none absolute bottom-4 right-8 font-mono text-[10px] tracking-[0.14em] text-[#c6ff00]/80">
              60 FPS
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {SPECS.map(({ idx, title, desc }) => (
              <div
                key={idx}
                className="signal-card border-white/[0.09] p-4 transition hover:border-[#c6ff00]/35"
              >
                <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#c6ff00]">
                  {idx} //
                </div>
                <div className="mt-1 font-mono text-xs font-bold text-[#fafaf9]">{title}</div>
                <p className="mt-1.5 text-[11px] leading-snug text-zinc-400">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="signal-hero reticle mx-auto w-full max-w-md p-6 sm:p-8 lg:col-span-5"
        >
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#c6ff00] text-[#09090b]">
                <Activity className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#fafaf9]">
                ECHOSIGHT
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold text-[#c6ff00]">ACC {accuracyPct}</span>
          </div>

          <div className="mb-6">
            <div className="eyebrow mb-1.5 text-[#c6ff00]">
              {mode === 'login' ? '// ACCESS CONTROL' : '// NEW ANALYST'}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#fafaf9]">
              {mode === 'login' ? 'Enter Signal Lab' : 'Claim your console'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {mode === 'login'
                ? 'Sign in to access saved reports, exports, and live feeds.'
                : 'Create a private workspace secured with JWT sessions.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#060608] p-1"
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
                  <label htmlFor="auth-fullname" className="eyebrow mb-1.5 block">
                    Full Name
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
                      placeholder="Alex Mercer"
                      className="signal-input w-full py-2.5 pl-10 pr-4 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="auth-email" className="eyebrow mb-1.5 block">
                Email Address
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
                  placeholder="you@company.com"
                  className="signal-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="eyebrow mb-1.5 block">
                Password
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
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter password'}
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
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-[#ff3b6b]/45 bg-[#ff3b6b]/10 px-3.5 py-2.5 text-xs font-medium text-[#ffd1dc]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="btn-volt inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm"
            >
              {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              {mode === 'login' ? 'Launch Console' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <span className="eyebrow">Instant Access</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleDemo}
            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#22f295]/40 bg-[#22f295]/[0.08] px-4 py-3 text-sm font-bold text-[#22f295] transition hover:border-[#22f295]/75 hover:bg-[#22f295]/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4 transition group-hover:rotate-12" aria-hidden="true" />}
            1-Click Demo Login
          </button>

          <p className="mt-4 text-center font-mono text-[11px] text-zinc-500">
            demo@echosight.ai · EchoSight@2026!
          </p>
        </motion.section>
      </main>
    </div>
  );
}
