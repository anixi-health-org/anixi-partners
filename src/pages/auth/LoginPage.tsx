import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { Banner, FormError } from '../../components/Feedback';
import { safeNext } from '../../lib/routing';

export function LoginPage() {
  const { status, signIn, signOutReason } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (status === 'signedIn' && !busy) return <Navigate to={next ?? '/'} replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      navigate(next ?? '/', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const signupHref = `/signup${params.toString() ? `?${params.toString()}` : ''}`;

  return (
    <AuthLayout
      title="Sign in to Anixi for Partners"
      subtitle="For medical schemes, insurers and employers who sponsor care for the people they cover."
    >
      {signOutReason === 'expired' ? (
        <div className="mb-4">
          <Banner tone="info" role="status">
            Your session ended. Please sign in again.
          </Banner>
        </div>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">
            Work email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <FormError error={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy || !email || !password}>
          {busy ? 'Signing in' : 'Sign in'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-anixi-muted">
        New partner?{' '}
        <Link to={signupHref} className="font-medium text-anixi-teal underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
