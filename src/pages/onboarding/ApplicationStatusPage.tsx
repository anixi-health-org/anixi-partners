import { Link, Navigate, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AuthLayout } from '../../components/AuthLayout';
import { Banner, ErrorState, LoadingBlock } from '../../components/Feedback';
import { fetchMyApplication } from '../../services/applications';
import { fetchMyOrganizations } from '../../services/organizations';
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
      <AuthLayout title="Your application" wide>
        <LoadingBlock />
      </AuthLayout>
    );
  }
  if (application.isError) {
    return (
      <AuthLayout title="Your application" wide>
        <ErrorState error={application.error} onRetry={() => application.refetch()} />
      </AuthLayout>
    );
  }
  const app = application.data;
  if (!app) return <Navigate to="/apply" replace />;

  async function openOrganisation() {
    const orgs = await queryClient.fetchQuery({ queryKey: ['mine'], queryFn: fetchMyOrganizations, staleTime: 0 });
    navigate(landingPath({ orgs, application: null, lastOrgId: lastOrg() }));
  }

  return (
    <AuthLayout wide title="Your application" subtitle={`${app.organizationName} · ${KIND_LABELS[app.kind]}`}>
      {app.status === 'pending' ? (
        <Banner tone="info" title="We are reviewing your application" role="status">
          Our partnerships team checks your registration and sends you a data processing agreement to sign. We email{' '}
          {app.contactEmail} as soon as there is news. You can close this page.
        </Banner>
      ) : null}
      {app.status === 'rejected' ? (
        <div className="space-y-4">
          <Banner tone="warning" title="We could not approve this application">
            <p>{app.rejectionReason ?? 'No reason was recorded.'}</p>
          </Banner>
          <p className="text-sm text-anixi-muted">Fix what is mentioned above and apply again. Your previous answers are filled in for you.</p>
          <Link to="/apply" className="btn-primary">
            Apply again
          </Link>
        </div>
      ) : null}
      {app.status === 'approved' ? (
        <div className="space-y-4">
          <Banner tone="success" title="You are approved">
            Your organisation is set up on Anixi for Partners and you are its owner.
          </Banner>
          <button type="button" className="btn-primary" onClick={() => void openOrganisation()}>
            Open my organisation
          </button>
          <p className="text-xs text-anixi-muted">
            If your organisation does not open, contact partners@anixihealth.com.
          </p>
        </div>
      ) : null}

      <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-xl bg-anixi-beige p-4 text-sm sm:grid-cols-2">
        <Row label="Status" value={APPLICATION_STATUS_LABELS[app.status]} />
        <Row label="Sent" value={formatDate(app.createdAt)} />
        {app.reviewedAt ? <Row label="Reviewed" value={formatDate(app.reviewedAt)} /> : null}
        <Row label="Legal name" value={app.legalName} />
        <Row label="Registration number" value={app.registrationNumber} />
        {app.kind === 'insurer' ? <Row label="Medical scheme" value={app.medicalSchemeName} /> : <Row label="Industry" value={app.industry} />}
        <Row label="People covered" value={app.coveredLives != null ? formatNumber(app.coveredLives) : null} />
        <Row label="Contact" value={[app.contactName, app.contactEmail, app.contactPhone].filter(Boolean).join(', ')} />
        <Row label="Interests" value={app.interests.length ? app.interests.map(conditionLabel).join(', ') : null} />
      </dl>
    </AuthLayout>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="font-medium text-anixi-ink">{value || 'Not given'}</dd>
    </div>
  );
}
