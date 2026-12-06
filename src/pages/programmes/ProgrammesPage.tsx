import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/Feedback';
import { ProgrammeStatusChip } from '../../components/Chip';
import { fetchProgrammes } from '../../services/programmes';
import { can } from '../../lib/permissions';
import { ENROLMENT_MODE_LABELS, PROGRAMME_KIND_LABELS, PROGRAMME_STATUS_LABELS } from '../../lib/labels';
import { formatDate } from '../../lib/format';
import type { ProgrammeStatus } from '../../services/types';

const ORDER: ProgrammeStatus[] = ['active', 'pending_activation', 'draft', 'closed'];

export function ProgrammesPage() {
  const org = useOrg();
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const canManage = can(org, 'manageProgrammes');
  const newButton = canManage ? (
    <Link to={`/o/${org.id}/programmes/new`} className="btn-primary">
      New programme
    </Link>
  ) : null;

  return (
    <div>
      <PageHeader
        title="Programmes"
        description="What you sponsor, who it is for and how Patients join. Anixi activates a programme once your contract covers it."
        actions={newButton}
      />
      {programmes.isPending ? <LoadingBlock /> : null}
      {programmes.isError ? <ErrorState error={programmes.error} onRetry={() => programmes.refetch()} /> : null}
      {programmes.data && programmes.data.length === 0 ? (
        <EmptyState title="No programmes yet" action={newButton}>
          {canManage
            ? 'Create your first programme: choose the conditions, say what is covered, then submit it for activation.'
            : 'An owner or admin can create the first programme.'}
        </EmptyState>
      ) : null}
      {programmes.data && programmes.data.length > 0 ? (
        <div className="space-y-6">
          {ORDER.map((status) => {
            const rows = programmes.data.filter((p) => p.status === status);
            if (!rows.length) return null;
            return (
              <section key={status} aria-labelledby={`status-${status}`}>
                <h2 id={`status-${status}`} className="mb-2 text-sm font-semibold uppercase tracking-wide text-anixi-muted">
                  {PROGRAMME_STATUS_LABELS[status]} ({rows.length})
                </h2>
                <ul className="grid gap-3 md:grid-cols-2">
                  {rows.map((programme) => (
                    <li key={programme.id}>
                      <Link
                        to={`/o/${org.id}/programmes/${programme.id}`}
                        className="block h-full rounded-2xl border border-anixi-line bg-white p-4 transition hover:border-anixi-teal hover:shadow-card"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-semibold text-anixi-green">{programme.name}</span>
                          <ProgrammeStatusChip status={programme.status} />
                        </div>
                        <p className="mt-1 text-xs text-anixi-muted">
                          {PROGRAMME_KIND_LABELS[programme.kind]} · {ENROLMENT_MODE_LABELS[programme.enrolmentMode]}
                        </p>
                        {programme.joinCode ? (
                          <p className="mt-2 text-sm">
                            Join code <span className="font-mono font-semibold tracking-wider">{programme.joinCode}</span>
                          </p>
                        ) : null}
                        <p className="mt-2 text-xs text-anixi-muted">
                          {programme.startsOn || programme.endsOn
                            ? `${formatDate(programme.startsOn, 'No start date')} to ${formatDate(programme.endsOn, 'no end date')}`
                            : `Created ${formatDate(programme.createdAt)}`}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
