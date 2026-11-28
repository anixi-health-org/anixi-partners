import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { MetricTile } from '../../components/Metric';
import { can } from '../../lib/permissions';
import {
  addSite,
  fetchEmployees,
  fetchFitness,
  fetchFitnessSummary,
  fetchIncidents,
  fetchSites,
  importEmployees,
} from '../../services/occupational';

const OUTCOME_LABELS: Record<string, string> = {
  fit: 'Fit',
  fit_with_restrictions: 'Fit with restrictions',
  unfit: 'Unfit',
  expired: 'Expired',
  due: 'Due',
};

export function OccupationalPage() {
  const org = useOrg();
  const queryClient = useQueryClient();
  const [practiceId, setPracticeId] = useState('');
  const [siteName, setSiteName] = useState('');
  const [message, setMessage] = useState('');
  const canManage = can(org, 'manageOccupational');
  const canSeeRegister = can(org, 'viewFitness');

  const summary = useQuery({ queryKey: ['occ-summary', org.id], queryFn: () => fetchFitnessSummary(org.id) });
  const fitness = useQuery({
    queryKey: ['occ-fitness', org.id],
    queryFn: () => fetchFitness(org.id),
    enabled: canSeeRegister,
  });
  const sites = useQuery({
    queryKey: ['occ-sites', org.id],
    queryFn: () => fetchSites(org.id),
    enabled: canManage,
  });
  const employees = useQuery({
    queryKey: ['occ-employees', org.id],
    queryFn: () => fetchEmployees(org.id),
    enabled: canManage,
  });
  const incidents = useQuery({
    queryKey: ['occ-incidents', org.id],
    queryFn: () => fetchIncidents(org.id),
    enabled: canSeeRegister,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['occ-summary', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-fitness', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-sites', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-employees', org.id] });
  };

  const siteMutation = useMutation({
    mutationFn: () => addSite(org.id, practiceId.trim(), siteName.trim()),
    onSuccess: () => {
      setPracticeId('');
      setSiteName('');
      setMessage('Clinic linked.');
      refresh();
    },
  });
  const importMutation = useMutation({
    mutationFn: (file: File) => importEmployees(org.id, file),
    onSuccess: (result) => {
      setMessage(`Import ${result.status}: ${result.created} added, ${result.updated} updated.`);
      refresh();
    },
  });

  if (summary.isLoading || (canSeeRegister && fitness.isLoading)) return <LoadingBlock />;
  if (summary.isError || (canSeeRegister && fitness.isError)) {
    return <ErrorState error={summary.error || fitness.error} />;
  }

  const counts = summary.data?.counts ?? {};
  const tiles = [
    ['fit', 'Fit'],
    ['fitWithRestrictions', 'Fit with restrictions'],
    ['unfit', 'Unfit'],
    ['expired', 'Expired'],
    ['due', 'Due'],
  ] as const;

  return (
    <div>
      <PageHeader
        title="Occupational health"
        description="Fitness outcomes for designated roles. Diagnoses, notes, and chronic programmes stay with the clinic."
      />
      {message ? <p className="mb-4 text-sm text-anixi-green">{message}</p> : null}
      <FormError error={siteMutation.error || importMutation.error} />
      {summary.data && !summary.data.active ? (
        <p className="mb-6 text-sm text-anixi-muted">This organisation does not have an active occupational health programme.</p>
      ) : null}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map(([key, label]) => {
          const value = counts[key] ?? null;
          return (
            <MetricTile
              key={key}
              label={label}
              format="count"
              minCohortSize={summary.data?.minCohortSize ?? 10}
              cell={{ value, suppressed: value === null }}
            />
          );
        })}
      </div>
      {summary.data?.suppressed ? (
        <p className="mb-4 text-sm text-anixi-muted">Small groups are hidden.</p>
      ) : null}

      {canManage ? (
        <section className="mb-8">
          <h2 className="mb-2 text-lg font-semibold">Clinics and employee master</h2>
          <form
            className="mb-3 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              siteMutation.mutate();
            }}
          >
            <input className="input" placeholder="Clinic id" value={practiceId} onChange={(event) => setPracticeId(event.target.value)} />
            <input className="input" placeholder="Site name" value={siteName} onChange={(event) => setSiteName(event.target.value)} />
            <button className="btn-primary" type="submit" disabled={siteMutation.isPending}>Link clinic</button>
          </form>
          <ul className="mb-3 text-sm">
            {(sites.data ?? []).map((site) => (
              <li key={site.id}>{site.name}</li>
            ))}
          </ul>
          <input
            type="file"
            accept=".csv,text/csv"
            className="text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importMutation.mutate(file);
              event.target.value = '';
            }}
          />
          <p className="mt-2 text-sm text-anixi-muted">
            {employees.data ? `${employees.data.total} employees on the master file.` : 'Employee list is loading.'}
          </p>
        </section>
      ) : null}

      {canSeeRegister ? (
      <section className="mb-8">
        <h2 className="mb-2 text-lg font-semibold">Fitness register</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2">Employee</th>
              <th>Outcome</th>
              <th>Restrictions</th>
              <th>Valid until</th>
              <th>Site</th>
            </tr>
          </thead>
          <tbody>
            {(fitness.data?.items ?? []).map((row) => (
              <tr key={row.certificateId} className="border-b">
                <td className="py-2">{row.displayName || row.employeeRef}</td>
                <td>{OUTCOME_LABELS[row.outcome] || row.outcome}</td>
                <td>{row.restrictions}</td>
                <td>{row.validUntil}</td>
                <td>{row.site}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {fitness.data?.total === 0 ? <p className="mt-2 text-sm text-anixi-muted">No released certificates yet.</p> : null}
      </section>
      ) : (
        <p className="mb-8 text-sm text-anixi-muted">Named fitness results are limited to owners, admins, and occupational health. You can see the counts above.</p>
      )}

      {canSeeRegister ? (
      <section>
        <h2 className="mb-2 text-lg font-semibold">Incidents</h2>
        <p className="mb-2 text-sm text-anixi-muted">Site and date only. Clinical notes stay at the clinic. Filing with a regulator is done by a person from the clinic report.</p>
        <ul className="text-sm">
          {(incidents.data?.items ?? []).map((row) => (
            <li key={row.id} className="border-b py-2">
              {row.displayName || row.employeeRef} · {row.kind} · {row.occurredOn} · {row.site}
            </li>
          ))}
        </ul>
      </section>
      ) : null}
    </div>
  );
}
