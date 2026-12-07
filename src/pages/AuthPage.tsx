import React, { useState } from 'react';
import { Leaf, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  requestPasswordReset,
} from '../services/auth/authService';
import { getFriendlyErrorMessage } from '../services/firebase/errorHandler';
import { Button, Input, Label } from '../components/ui/primitives';

type AuthTab = 'login' | 'signup' | 'reset';

export function AuthPage() {
  const { enterDemoMode, pushToast } = useApp();
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    if (tab !== 'reset' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        await loginWithEmail(email, password);
        pushToast('Welcome back', 'Your cloud workspace is syncing.', 'success');
      } else if (tab === 'signup') {
        await registerWithEmail(email, password, displayName || email.split('@')[0]);
        pushToast(
          'Account created',
          'Check your email to verify your address for cloud sync.',
          'success'
        );
      } else {
        await requestPasswordReset(email);
        setInfoMsg('Password reset link sent. Check your inbox and spam folder.');
      }
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      pushToast('Signed in with Google', 'Syncing your personal workspace.', 'success');
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl rounded-3xl bg-[#FCFBF6] border border-[#E4DFCF] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_8px_32px_rgba(34,48,39,0.06)]">
        {/* Editorial Botanical Artwork Panel */}
        <div className="lg:col-span-5 relative bg-[#EFECE0] min-h-[220px] lg:min-h-[600px] flex flex-col justify-between overflow-hidden">
          {!imgError ? (
            <img
              src="/src/assets/images/botanical_auth_stilllife_1796611505703.jpg"
              alt="Minimalist botanical still life with eucalyptus, sprouting seedling, and linen notebook"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#E8F0E5] via-[#F7F4EA] to-[#F9ECE4]" />
          )}
          <div className="relative z-10 p-6 sm:p-8 bg-gradient-to-b from-[#223027]/65 via-[#223027]/25 to-transparent">
            <div className="flex items-center gap-2.5 text-[#F7F4EA]">
              <div className="h-8 w-8 rounded-xl bg-[#34483C] flex items-center justify-center">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="font-display font-bold text-lg tracking-tight">Verdant</span>
            </div>
          </div>
          <div className="relative z-10 p-6 sm:p-8 bg-gradient-to-t from-[#1E2B22]/95 via-[#1E2B22]/70 to-transparent text-[#F7F4EA]">
            <h1 className="font-display text-2xl font-bold leading-snug text-balance">
              Steady daily habits, calm focus, and a garden that grows with you.
            </h1>
            <p className="text-xs sm:text-sm text-[#F7F4EA]/85 mt-2 leading-relaxed">
              Personal cloud sync across your Android phone and laptop, built for zero guilt and offline reliability.
            </p>
          </div>
        </div>

        {/* Auth Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] mb-6">
              {(
                [
                  ['login', 'Sign In'],
                  ['signup', 'Create Account'],
                  ['reset', 'Reset Password'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tab === key
                      ? 'bg-[#FCFBF6] text-[#223027] shadow-xs font-semibold'
                      : 'text-[#5C6B61] hover:text-[#223027]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <h2 className="font-display text-2xl font-bold text-[#223027]">
              {tab === 'login' && 'Welcome back'}
              {tab === 'signup' && 'Start your personal workspace'}
              {tab === 'reset' && 'Reset your password'}
            </h2>
            <p className="text-sm text-[#5C6B61] mt-1 mb-6">
              {tab === 'login' && 'Sign in with your personal Firebase account to sync across devices.'}
              {tab === 'signup' && 'Your habits, tasks, goals, and private journal remain strictly yours.'}
              {tab === 'reset' && 'Enter your account email and we will send a password reset link.'}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-[#FDF2F0] border border-[#E9BDB7] px-4 py-3 text-xs text-[#7D2F26] leading-relaxed"
              >
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="mb-4 rounded-xl bg-[#E8F0E5] border border-[#A8BFA0] px-4 py-3 text-xs text-[#223027]"
              >
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'signup' && (
                <div>
                  <Label htmlFor="auth-name">Your name</Label>
                  <div className="relative">
                    <UserIcon className="h-4 w-4 text-[#7D8C82] absolute left-3.5 top-3" />
                    <Input
                      id="auth-name"
                      type="text"
                      placeholder="e.g. Aman"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="auth-email">Email address</Label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#7D8C82] absolute left-3.5 top-3" />
                  <Input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {tab !== 'reset' && (
                <div>
                  <Label htmlFor="auth-password">Password</Label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#7D8C82] absolute left-3.5 top-3" />
                    <Input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" disabled={submitting} className="w-full h-11">
                {submitting
                  ? 'Please wait...'
                  : tab === 'login'
                  ? 'Sign In'
                  : tab === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E6E1D3]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[#FCFBF6] px-3 text-[#7D8C82]">or continue with</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogle}
                disabled={submitting}
                className="w-full h-11"
              >
                Continue with Google (Cloud Sync)
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => enterDemoMode(true)}
                className="w-full h-10 text-xs"
              >
                Explore Local Sample Workspace (Offline Preview)
              </Button>
            </div>

            <p className="text-[11px] text-[#7A897F] mt-5 leading-relaxed">
              Tip: Google Sign-In works immediately. To use Email & Password with your Firebase project, make sure Email/Password is toggled on under Firebase Console &rarr; Authentication &rarr; Sign-in method.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
