import { useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/Feedback';
import { fetchAudit } from '../../services/audit';
import { auditActor, auditLabel } from '../../lib/audit';
import { formatDateTime } from '../../lib/format';

export function AuditPage() {
  const org = useOrg();
  const audit = useQuery({ queryKey: ['audit', org.id], queryFn: () => fetchAudit(org.id) });
  return (
    <div>
      <PageHeader
        title="Audit log"
        description="Every change and every look at member-level data in your organisation, newest first. Anixi operations can see this log too."
      />
      {audit.isPending ? <LoadingBlock /> : null}
      {audit.isError ? <ErrorState error={audit.error} onRetry={() => audit.refetch()} /> : null}
      {audit.data && audit.data.length === 0 ? (
        <EmptyState title="Nothing recorded yet">Actions your team takes in the portal will appear here.</EmptyState>
      ) : null}
      {audit.data && audit.data.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="min-w-full divide-y divide-anixi-line">
            <caption className="sr-only">Audit events, newest first</caption>
            <thead>
              <tr>
                <th scope="col" className="table-head">What happened</th>
                <th scope="col" className="table-head">Who</th>
                <th scope="col" className="table-head">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-anixi-line">
              {audit.data.map((event) => {
                const actor = auditActor(event);
                return (
                <tr key={event.id}>
                  <td className="table-cell">
                    <div className="font-medium">{auditLabel(event.action)}</div>
                    <div className="font-mono text-[11px] text-anixi-muted">{event.action}</div>
                  </td>
                  <td className="table-cell">
                    <div className={actor.hidden ? 'text-anixi-muted' : undefined}>{actor.name}</div>
                    {actor.email ? <div className="text-xs text-anixi-muted">{actor.email}</div> : null}
                  </td>
                  <td className="table-cell whitespace-nowrap text-xs text-anixi-muted">{formatDateTime(event.createdAt)}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
          {audit.data.length >= 200 ? (
            <p className="border-t border-anixi-line px-4 py-3 text-xs text-anixi-muted">Showing the latest 200 events.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
