import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { JoinAuthCard } from '../../components/auth/JoinAuthCard';
import { FormError } from '../../components/Feedback';
import { authInputClassName, authLabelClassName, authPrimaryButtonClassName } from '../../lib/authStyles';
import { safeNext } from '../../lib/routing';

export function LoginPage() {
  const { status, signIn, completeMfa, signOutReason } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState('');

  if (status === 'signedIn' && !busy) return <Navigate to={next ?? '/'} replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mfaToken) {
        await completeMfa(mfaToken, code);
      } else {
        const result = await signIn(email, password);
        if ('mfaToken' in result) {
          setMfaToken(result.mfaToken);
          setBusy(false);
          return;
        }
      }
      navigate(next ?? '/', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const signupHref = `/signup${params.toString() ? `?${params.toString()}` : ''}`;

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to Anixi for Partners">
      <JoinAuthCard>
        {signOutReason === 'expired' ? (
          <div
            className="mb-4 rounded-xl bg-[#eef6f1] px-3.5 py-2.5 text-sm text-[#2f5a46]"
            role="status"
          >
            Your session ended. Please sign in again.
          </div>
        ) : null}
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {mfaToken ? (
            <div>
              <label htmlFor="mfa-code" className={authLabelClassName}>
                Code from your authenticator app
              </label>
              <input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
                className={authInputClassName}
                placeholder="6-digit code or a recovery code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button
                type="button"
                className="mt-2 text-sm text-anixi-green hover:underline"
                onClick={() => {
                  setMfaToken(null);
                  setCode('');
                  setError(null);
                }}
              >
                Use a different account
              </button>
            </div>
          ) : (
            <>
          <div>
            <label htmlFor="email" className={authLabelClassName}>
              Work email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className={authInputClassName}
              placeholder="you@scheme.co.za"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className={authLabelClassName}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className={`${authInputClassName} pr-12`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-2 mt-1.5 flex items-center px-2 text-[#8a9690] hover:text-anixi-green"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg aria-hidden className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg aria-hidden className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
            </>
          )}
          <FormError error={error} />
          <button type="submit" className={authPrimaryButtonClassName} disabled={busy || (mfaToken ? !code.trim() : !email || !password)}>
            {busy ? 'Signing in…' : mfaToken ? 'Verify code' : 'Sign in'}
          </button>
        </form>
        <div className="mt-6 border-t border-[#eef2ef] pt-5 text-center text-sm text-gray-600">
          New partner?{' '}
          <Link to={signupHref} className="font-semibold text-anixi-green hover:underline">
            Create an account
          </Link>
        </div>
      </JoinAuthCard>
    </AuthLayout>
  );
}
