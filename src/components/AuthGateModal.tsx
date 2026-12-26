import { useState } from 'react';
import { ArrowRight, Lock, Mail, Scale, User, X } from 'lucide-react';
import { registerWithEmail, resetPassword, signInWithEmail, signInWithGoogle } from '../lib/firebase.ts';

interface AuthGateModalProps {
  onClose?: () => void;
  fullPage?: boolean;
  initialMode?: 'login' | 'register' | 'reset';
}

export function AuthGateModal({ onClose, fullPage = false, initialMode = 'login' }: AuthGateModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
        onClose?.();
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        await registerWithEmail(fullName.trim(), email.trim(), password);
        setInfo('Account created. A verification email has been sent to your inbox.');
        onClose?.();
      } else {
        await resetPassword(email.trim());
        setInfo('Password reset link sent. Please check your email inbox.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Use Continue with Google, or enable Email/Password under Firebase Console > Authentication.'
        );
      } else {
        setError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <div
      className={`grid w-full overflow-hidden bg-white dark:bg-[#0F1A2C] ${
        fullPage
          ? 'min-h-screen lg:grid-cols-12'
          : 'max-w-4xl rounded-xl border border-slate-200 shadow-2xl dark:border-[#1E2D45] md:grid-cols-12'
      }`}
    >
      {/* Editorial Imagery Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1F3A] p-10 text-white md:col-span-5 md:flex lg:col-span-6">
        <img
          src="/src/assets/images/lawpath_hero_courthouse_1798275707701.jpg"
          alt="International law library and modern courthouse atrium at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09111E] via-[#0B1F3A]/65 to-[#0B1F3A]/40" />

        <div className="relative z-10 flex items-center gap-2.5">
          <Scale className="h-6 w-6 text-[#D4B05E]" strokeWidth={1.75} />
          <span className="font-display text-2xl font-semibold tracking-tight text-white">LawPath AI</span>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="font-display text-3xl font-semibold leading-tight text-balance text-white lg:text-4xl">
            Discover Opportunities. Build Your Legal Career.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200/90">
            Verified scholarships, international court internships, and legal fellowships curated daily from the United
            Nations, ICJ, Chevening, Fulbright, DAAD, RSIL Pakistan, and global law schools.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-300">
            <span>Official sources only</span>
            <span aria-hidden="true">·</span>
            <span>AI eligibility checks</span>
            <span aria-hidden="true">·</span>
            <span>Pakistan & global focus</span>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="relative flex flex-col justify-center p-8 sm:p-10 md:col-span-7 lg:col-span-6 lg:p-14">
        {!fullPage && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in modal"
            className="absolute right-5 top-5 rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 md:hidden">
            <Scale className="h-5 w-5 text-[#B08D3B]" />
            <span className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">LawPath AI</span>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] dark:text-white">
            {mode === 'login'
              ? 'Sign in to LawPath AI'
              : mode === 'register'
                ? 'Create your scholar account'
                : 'Recover your password'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'login'
              ? 'Access personalized matches, saved lists, and your AI application advisor.'
              : mode === 'register'
                ? 'Build your legal profile to unlock eligibility analysis and daily alerts.'
                : 'Enter your email address and we will send a password reset link.'}
          </p>

          {error && (
            <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}
          {info && (
            <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
              {info}
            </div>
          )}

          {mode !== 'reset' && (
            <div className="mt-6">
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2.5 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#B08D3B] disabled:opacity-60 dark:border-slate-700 dark:bg-[#132238] dark:text-slate-100 dark:hover:bg-[#192c47]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span>or use email</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ayesha Siddiqui"
                    className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('reset')}
                      className="text-xs font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0B1F3A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#d4b05e]"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign in'
                    : mode === 'register'
                      ? 'Create account'
                      : 'Send reset link'}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
            {mode === 'login' ? (
              <>
                New to LawPath AI?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfo('');
                  }}
                  className="font-semibold text-[#0B1F3A] hover:underline dark:text-[#D4B05E]"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                  className="font-semibold text-[#0B1F3A] hover:underline dark:text-[#D4B05E]"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (fullPage) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09111E]/70 p-4 backdrop-blur-sm">
      {content}
    </div>
  );
}
