import { Link, Navigate, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PopiaFooter } from '../../components/PopiaFooter';
import { ErrorState, LoadingBlock } from '../../components/Feedback';
import { OnboardingPanel, PartnerOnboardingShell } from '../../components/onboarding/PartnerOnboardingShell';
import { PARTNER_APPLY_STEP_COUNT } from '../../components/onboarding/partnerApplySteps';
import { fetchMyApplication } from '../../services/applications';
import { fetchMyOrganizations } from '../../services/organizations';
import type { Application } from '../../services/types';
import { APPLICATION_STATUS_LABELS, KIND_LABELS, conditionLabel } from '../../lib/labels';
import { formatDate } from '../../lib/format';
import { landingPath, lastOrg } from '../../lib/routing';
import { formatNumber } from '../../lib/suppression';

export function ApplicationStatusPage() {
  const application = useQuery({ queryKey: ['application'], queryFn: fetchMyApplication });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  if (application.isPending) {
    return (
      <PartnerOnboardingShell
        currentStep={PARTNER_APPLY_STEP_COUNT}
        applicationComplete
        title="Your application"
        subtitle="Loading…"
      >
        <OnboardingPanel>
          <LoadingBlock />
        </OnboardingPanel>
      </PartnerOnboardingShell>
    );
  }
  if (application.isError) {
    return (
      <PartnerOnboardingShell
        currentStep={PARTNER_APPLY_STEP_COUNT}
        applicationComplete
        title="Your application"
        subtitle="We could not load your submission."
      >
        <OnboardingPanel>
          <ErrorState error={application.error} onRetry={() => application.refetch()} />
        </OnboardingPanel>
      </PartnerOnboardingShell>
    );
  }
  const app = application.data;
  if (!app) return <Navigate to="/apply" replace />;

  async function openOrganisation() {
    const orgs = await queryClient.fetchQuery({ queryKey: ['mine'], queryFn: fetchMyOrganizations, staleTime: 0 });
    navigate(landingPath({ orgs, application: null, lastOrgId: lastOrg() }));
  }

  const subtitle = `${app.organizationName} · ${KIND_LABELS[app.kind]}`;

  return (
    <PartnerOnboardingShell
      currentStep={PARTNER_APPLY_STEP_COUNT}
      applicationComplete
      title="Your application"
      subtitle={subtitle}
    >
      <OnboardingPanel>
        <StatusHeader app={app} />

        {app.status === 'pending' ? (
          <div
            role="status"
            className="mt-6 rounded-xl border border-[#c5ddd3] bg-[#eef7f2] px-4 py-4 text-sm text-[#1e4d3a]"
          >
            <p className="font-semibold">We are reviewing your application</p>
            <p className="mt-2 leading-relaxed text-[#2d5a47]">
              Our partnerships team checks your registration and sends you a data processing agreement to sign. We email{' '}
              <span className="font-medium">{app.contactEmail}</span> as soon as there is news. You can close this page
              and come back anytime.
            </p>
          </div>
        ) : null}

        {app.status === 'rejected' ? (
          <div className="mt-6 space-y-4">
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
              <p className="font-semibold">We could not approve this application</p>
              <p className="mt-2">{app.rejectionReason ?? 'No reason was recorded.'}</p>
            </div>
            <p className="text-sm text-[#65758b]">
              Fix what is mentioned above and apply again. Your previous answers are filled in for you.
            </p>
            <Link to="/apply" className="btn-primary inline-flex">
              Apply again
            </Link>
          </div>
        ) : null}

        {app.status === 'approved' ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-950">
              <p className="font-semibold">You are approved</p>
              <p className="mt-2">Your organisation is set up on Anixi for Partners and you are its owner.</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => void openOrganisation()}>
              Open my organisation
            </button>
            <p className="text-xs text-[#65758b]">
              If your organisation does not open, contact partners@anixihealth.com.
            </p>
          </div>
        ) : null}

        <ApplicationSummary app={app} />
      </OnboardingPanel>

      <PopiaFooter className="mx-auto mt-6 max-w-2xl" variant="app" />
    </PartnerOnboardingShell>
  );
}

function StatusHeader({ app }: { app: Application }) {
  const tone =
    app.status === 'approved'
      ? 'bg-emerald-100 text-emerald-800 ring-emerald-200'
      : app.status === 'rejected'
        ? 'bg-amber-100 text-amber-900 ring-amber-200'
        : 'bg-[#e8f0ec] text-anixi-green ring-[#c5ddd3]';

  return (
    <div className="flex flex-col gap-4 border-b border-[#eef2f6] pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-anixi-green/10 text-anixi-green"
          aria-hidden
        >
          {app.status === 'approved' ? (
            <span className="text-xl font-bold">✓</span>
          ) : app.status === 'rejected' ? (
            <span className="text-xl">!</span>
          ) : (
            <PendingIcon />
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#65758b]">Application status</p>
          <p className="mt-1 text-lg font-semibold text-[#344256]">{APPLICATION_STATUS_LABELS[app.status]}</p>
          <p className="mt-1 text-sm text-[#65758b]">Submitted {formatDate(app.createdAt)}</p>
        </div>
      </div>
      <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${tone}`}>
        {APPLICATION_STATUS_LABELS[app.status]}
      </span>
    </div>
  );
}

function ApplicationSummary({ app }: { app: Application }) {
  const rows: { label: string; value: string | null | undefined }[] = [
    { label: 'Organisation', value: app.organizationName },
    { label: 'Partner type', value: KIND_LABELS[app.kind] },
    { label: 'Legal name', value: app.legalName },
    { label: 'Registration number', value: app.registrationNumber },
    app.kind === 'insurer'
      ? { label: 'Medical scheme', value: app.medicalSchemeName }
      : { label: 'Industry', value: app.industry },
    {
      label: app.kind === 'insurer' ? 'Members covered' : 'Employees covered',
      value: app.coveredLives != null ? formatNumber(app.coveredLives) : null,
    },
    { label: 'Province', value: app.province },
    { label: 'City', value: app.city },
    {
      label: 'Contact',
      value: [app.contactName, app.contactEmail, app.contactPhone].filter(Boolean).join(' · '),
    },
    {
      label: 'Programme interests',
      value: app.interests.length ? app.interests.map(conditionLabel).join(', ') : null,
    },
  ];
  if (app.reviewedAt) {
    rows.splice(2, 0, { label: 'Reviewed', value: formatDate(app.reviewedAt) });
  }

  return (
    <div className="mt-8">
      <h2 className="text-sm font-semibold text-[#344256]">What you sent us</h2>
      <dl className="mt-3 divide-y divide-[#eef2f6] overflow-hidden rounded-xl border border-[#e1e7ef] bg-[#fafbfc]">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-[#94a3b8]">{row.label}</dt>
            <dd className="text-sm font-medium text-[#344256]">{row.value?.trim() ? row.value : 'Not given'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PendingIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden className="text-anixi-green">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
