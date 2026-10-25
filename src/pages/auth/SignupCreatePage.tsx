import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { JoinAuthCard } from '../../components/auth/JoinAuthCard';
import { PartnerPathPreview } from '../../components/auth/PartnerKindHint';
import { FormError } from '../../components/Feedback';
import { authInputClassName, authLabelClassName, authPrimaryButtonClassName } from '../../lib/authStyles';
import { rememberPartnerKind } from '../../lib/partnerKind';
import { getPartnerJoinConfig, parseOrgKind } from '../../lib/partnerJoinConfig';
import { safeNext } from '../../lib/routing';

export function SignupCreatePage() {
  const { status, signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const parsedKind = parseOrgKind(params.get('kind'));
  const orgKind = parsedKind;
  const next = safeNext(params.get('next'));

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (!orgKind) return <Navigate to={`/signup${params.toString() ? `?${params.toString()}` : ''}`} replace />;
  const kind = orgKind;
  if (status === 'signedIn' && !busy) return <Navigate to={next ?? '/'} replace />;

  const config = getPartnerJoinConfig(kind);
  const tooShort = password.length > 0 && password.length < 10;
  const ready = Boolean(displayName.trim() && email.trim() && password.length >= 10 && consent);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setError(null);
    setBusy(true);
    try {
      await signUp({ email, password, displayName, kind, popiaConsent: consent });
      rememberPartnerKind(kind);
      navigate(next ?? '/apply', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const loginHref = `/login${params.toString() ? `?${params.toString()}` : ''}`;
  const changeKindHref = `/signup${params.toString() ? `?${params.toString()}` : ''}`;

  return (
    <AuthLayout
      title={config.layoutTitle}
      subtitle={config.layoutSubtitle}
      maxWidth="lg"
      heroSlides={config.heroSlides}
    >
      <JoinAuthCard>
        <div className="mb-1 text-center">
          <h2 className="text-lg font-semibold text-gray-900">{config.cardTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">{config.cardDescription}</p>
        </div>

        <PartnerPathPreview kind={kind} />

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="name" className={authLabelClassName}>
              {config.nameLabel}
            </label>
            <input
              id="name"
              autoComplete="name"
              required
              className={authInputClassName}
              placeholder={config.namePlaceholder}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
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
              placeholder={config.emailPlaceholder}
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
                autoComplete="new-password"
                required
                className={`${authInputClassName} pr-12`}
                placeholder="Create a password"
                aria-describedby="password-help"
                aria-invalid={tooShort}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-2 mt-1.5 flex items-center px-2 text-[#8a9690] hover:text-anixi-green"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <p id="password-help" className={`mt-1 text-xs text-gray-500 ${tooShort ? 'text-red-700' : ''}`}>
              At least 10 characters.
            </p>
          </div>
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-1 accent-anixi-green"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              I agree that Anixi Health may process my work contact details to run this partner account, as described
              in the POPIA privacy notice.
            </span>
          </label>
          <FormError error={error} />
          <button type="submit" className={`${authPrimaryButtonClassName} rounded-full`} disabled={busy || !ready}>
            {busy ? 'Creating your account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to={loginHref} className="font-semibold text-anixi-green hover:underline">
            Sign in
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-gray-500">
          <Link to={changeKindHref} className="font-medium text-anixi-green hover:underline">
            Choose a different partner type
          </Link>
        </p>
      </JoinAuthCard>
    </AuthLayout>
  );
}
