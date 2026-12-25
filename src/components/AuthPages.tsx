import { useState } from 'react';
import { ArrowLeft, Loader2, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PageId, UserProfile, UserSettings } from '../types/khan.ts';
import { api } from '../services/api.ts';
import { KhanLogo } from './BrandAssets.tsx';

interface AuthPagesProps {
  mode: 'login' | 'register' | 'forgot-password' | 'reset-password';
  onNavigate: (page: PageId) => void;
  onAuthenticated: (token: string, user: UserProfile, settings: UserSettings) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export function AuthPages({ mode, onNavigate, onAuthenticated, onToast }: AuthPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      if (mode === 'login') {
        const res = await api.login({ email, password });
        onAuthenticated(res.token, res.user, res.settings);
        onToast('success', 'Welcome Back', `Signed in as ${res.user.name}.`);
        onNavigate('dashboard');
      } else if (mode === 'register') {
        const res = await api.register({ name, email, password });
        onAuthenticated(res.token, res.user, res.settings);
        onToast('success', 'Account Created', `Welcome to Khan Downloaders, ${res.user.name}.`);
        onNavigate('dashboard');
      } else if (mode === 'forgot-password') {
        const res = await api.forgotPassword(email);
        setInfoMsg(res.message);
        if (res.resetToken) {
          setResetToken(res.resetToken);
        }
      } else if (mode === 'reset-password') {
        const res = await api.resetPassword({ token: resetToken, newPassword: password });
        onToast('success', 'Password Reset', res.message);
        onNavigate('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[26px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-6 sm:p-8 khan-shadow-soft">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777B91] hover:text-[#7047E8] dark:text-slate-400 dark:hover:text-[#BBA7FF] mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex justify-center mb-5">
          <KhanLogo size="lg" />
        </div>

        <div className="text-center mb-6">
          <h1 className="text-xl font-extrabold text-[#18213D] dark:text-white font-display">
            {mode === 'login' && 'Sign In to Your Account'}
            {mode === 'register' && 'Create Your Account'}
            {mode === 'forgot-password' && 'Forgot Password'}
            {mode === 'reset-password' && 'Reset Password'}
          </h1>
          <p className="text-xs text-[#777B91] dark:text-slate-400 mt-1">
            {mode === 'login' && 'Access your saved history and workspace preferences.'}
            {mode === 'register' && 'Start organizing your media detections and downloads.'}
            {mode === 'forgot-password' && 'Enter your email to generate a one-time reset token.'}
            {mode === 'reset-password' && 'Enter your reset token and choose a new password.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 space-y-2 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
            {resetToken && mode === 'forgot-password' && (
              <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-800">
                <p className="text-[11px] font-semibold mb-1">One-time Reset Token:</p>
                <p className="font-mono text-[10.5px] break-all bg-white/80 dark:bg-black/25 p-2 rounded-lg">
                  {resetToken}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('reset-password')}
                  className="mt-2 font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:underline cursor-pointer"
                >
                  Proceed to Reset Password →
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rehan Nawaz"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot-password') && (
            <div>
              <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
              />
            </div>
          )}

          {mode === 'reset-password' && (
            <div>
              <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste your one-time token"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs font-mono text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'reset-password') && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#5B6075] dark:text-slate-300">
                  {mode === 'reset-password' ? 'New Password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      onNavigate('forgot-password');
                    }}
                    className="text-xs font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={mode === 'login' ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777B91] hover:text-[#18213D] dark:hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl text-sm font-semibold text-white khan-gradient-btn disabled:opacity-55 inline-flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {mode === 'login' && 'Sign In'}
              {mode === 'register' && 'Create Account'}
              {mode === 'forgot-password' && 'Generate Reset Token'}
              {mode === 'reset-password' && 'Update Password'}
            </span>
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#777B91] dark:text-slate-400">
          {mode === 'login' ? (
            <>
              New to Khan Downloaders?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onNavigate('register');
                }}
                className="font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:underline cursor-pointer"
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
                  setError(null);
                  onNavigate('login');
                }}
                className="font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
