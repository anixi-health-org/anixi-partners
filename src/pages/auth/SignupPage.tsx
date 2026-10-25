import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { FormError } from '../../components/Feedback';
import { safeNext } from '../../lib/routing';
import type { OrgKind } from '../../services/types';

const KINDS: { kind: OrgKind; title: string; body: string }[] = [
  {
    kind: 'insurer',
    title: 'Insurance partner',
    body: 'Medical schemes, administrators and health insurers sponsoring chronic care for members.',
  },
  {
    kind: 'employer',
    title: 'Corporate partner',
    body: 'Employers, unions and wellness programmes sponsoring care for employees.',
  },
];

export function SignupPage() {
  const { status, signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const presetKind = params.get('kind');
  const [kind, setKind] = useState<OrgKind | null>(presetKind === 'insurer' || presetKind === 'employer' ? presetKind : null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (status === 'signedIn' && !busy) return <Navigate to={next ?? '/'} replace />;

  const tooShort = password.length > 0 && password.length < 10;
  const ready = Boolean(kind && displayName.trim() && email.trim() && password.length >= 10 && consent);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!kind || !ready) return;
    setError(null);
    setBusy(true);
    try {
      await signUp({ email, password, displayName, kind, popiaConsent: consent });
      navigate(next ?? '/apply', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const loginHref = `/login${params.toString() ? `?${params.toString()}` : ''}`;

  return (
    <AuthLayout title="Create your partner account" subtitle="Start here, then tell us about your organisation.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <fieldset>
          <legend className="label">What kind of partner are you?</legend>
          <div className="mt-2 grid gap-3">
            {KINDS.map((option) => (
              <label
                key={option.kind}
                className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-anixi-teal ${
                  kind === option.kind ? 'border-anixi-teal bg-anixi-mint' : 'border-anixi-line bg-white hover:border-anixi-teal/40'
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={option.kind}
                  checked={kind === option.kind}
                  onChange={() => setKind(option.kind)}
                  className="mt-1 accent-anixi-teal"
                />
                <span>
                  <span className="block text-sm font-semibold text-anixi-green">{option.title}</span>
                  <span className="block text-xs text-anixi-muted">{option.body}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="name" className="label">
            Your name
          </label>
          <input id="name" autoComplete="name" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className="label">
            Work email
          </label>
          <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="input"
            aria-describedby="password-help"
            aria-invalid={tooShort}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p id="password-help" className={`help ${tooShort ? 'text-red-700' : ''}`}>
            At least 10 characters.
          </p>
        </div>
        <label className="flex items-start gap-3 text-sm text-anixi-ink">
          <input type="checkbox" className="mt-1 accent-anixi-teal" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            I agree that Anixi Health may process my work contact details to run this partner account, as described
            in the POPIA privacy notice.
          </span>
        </label>
        <FormError error={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy || !ready}>
          {busy ? 'Creating your account' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-anixi-muted">
        Already have an account?{' '}
        <Link to={loginHref} className="font-medium text-anixi-teal underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
