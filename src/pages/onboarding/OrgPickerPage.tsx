import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchMyOrganizations } from '../../services/organizations';
import { AuthLayout } from '../../components/AuthLayout';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/Feedback';
import { KIND_LABELS, ORG_STATUS_LABELS, ROLE_LABELS } from '../../lib/labels';

export function OrgPickerPage() {
  const mine = useQuery({ queryKey: ['mine'], queryFn: fetchMyOrganizations });
  return (
    <AuthLayout
      title="Choose an organisation"
      subtitle={mine.data && mine.data.length > 1 ? 'You are a member of more than one partner organisation.' : undefined}
    >
      {mine.isPending ? <LoadingBlock /> : null}
      {mine.isError ? <ErrorState error={mine.error} onRetry={() => mine.refetch()} /> : null}
      {mine.data && mine.data.length === 0 ? (
        <EmptyState title="No organisations yet" action={<Link to="/apply" className="btn-primary">Apply to partner with Anixi</Link>}>
          Apply for your organisation, or ask a colleague to invite you to theirs.
        </EmptyState>
      ) : null}
      <ul className="space-y-3">
        {(mine.data ?? []).map((org) => (
          <li key={org.id}>
            <Link
              to={`/o/${org.id}`}
              className="block rounded-xl border border-anixi-line bg-white p-4 transition hover:border-anixi-teal hover:shadow-card"
            >
              <span className="block font-semibold text-anixi-green">{org.name}</span>
              <span className="mt-1 block text-xs text-anixi-muted">
                {KIND_LABELS[org.kind]} · {ROLE_LABELS[org.myRole]} · {ORG_STATUS_LABELS[org.status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </AuthLayout>
  );
}
