import { useState, type ComponentType } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { JoinAuthCard } from '../../components/auth/JoinAuthCard';
import { PartnerKindHint } from '../../components/auth/PartnerKindHint';
import { getPartnerJoinConfig, parseOrgKind } from '../../lib/partnerJoinConfig';
import { safeNext } from '../../lib/routing';
import type { OrgKind } from '../../services/types';

const KINDS: {
  kind: OrgKind;
  label: string;
  description: string;
  Icon: ComponentType<{ className?: string }>;
}[] = [
  {
    kind: 'insurer',
    label: 'Insurance partner',
    description: 'Medical schemes, administrators and health insurers',
    Icon: ShieldIcon,
  },
  {
    kind: 'employer',
    label: 'Corporate partner',
    description: 'Employers, unions and wellness programmes',
    Icon: BuildingIcon,
  },
];

function ShieldIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

function BuildingIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M5 21V7l8-4v18M13 21V11l6-3v13M9 9h.01M9 13h.01M9 17h.01" />
    </svg>
  );
}

export function SignupKindPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const preset = parseOrgKind(params.get('kind'));
  const [selected, setSelected] = useState<OrgKind | null>(preset);

  if (status === 'signedIn') return <Navigate to={next ?? '/'} replace />;

  const heroSlides = selected ? getPartnerJoinConfig(selected).heroSlides : undefined;

  function continueToCreate() {
    if (!selected) return;
    const qs = new URLSearchParams(params);
    qs.set('kind', selected);
    navigate(`/signup/create?${qs.toString()}`, { replace: true });
  }

  const loginHref = `/login${params.toString() ? `?${params.toString()}` : ''}`;

  return (
    <AuthLayout title="Join Anixi Health" maxWidth="2xl" compact heroSlides={heroSlides}>
      <JoinAuthCard>
        <div className="mb-4 text-center">
          <p className="mt-1.5 text-sm text-gray-500">
            We&apos;ll tailor onboarding to your organisation. No extra steps you don&apos;t need.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
          {KINDS.map(({ kind, label, description, Icon }) => {
            const isSelected = selected === kind;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => setSelected(kind)}
                className={[
                  'group flex flex-row items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all duration-200 sm:flex-col sm:gap-0 sm:p-4',
                  isSelected
                    ? 'border-anixi-green bg-anixi-green/[0.04] shadow-md'
                    : 'border-gray-200 bg-white hover:border-anixi-green/40 hover:shadow-sm',
                ].join(' ')}
              >
                <div
                  className={[
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors sm:mb-2.5',
                    isSelected
                      ? 'bg-anixi-green text-white'
                      : 'bg-gray-100 text-gray-600 group-hover:bg-anixi-green/10 group-hover:text-anixi-green',
                  ].join(' ')}
                >
                  <Icon />
                </div>
                <div className="min-w-0">
                  <span className="block text-[15px] font-semibold text-gray-900">{label}</span>
                  <span className="mt-1 block text-sm leading-snug text-gray-500">{description}</span>
                </div>
              </button>
            );
          })}
        </div>

        {selected ? <PartnerKindHint kind={selected} /> : null}

        <button
          type="button"
          onClick={continueToCreate}
          disabled={!selected}
          className="mt-5 w-full rounded-full py-3 text-[15px] font-semibold text-white transition-all duration-200 disabled:cursor-not-allowed disabled:bg-gray-300 enabled:bg-anixi-green enabled:hover:opacity-90 enabled:hover:shadow-md"
        >
          Continue
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to={loginHref} className="font-semibold text-anixi-green hover:underline">
            Sign in
          </Link>
        </p>
      </JoinAuthCard>
    </AuthLayout>
  );
}
