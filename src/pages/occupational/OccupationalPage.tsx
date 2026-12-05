import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { MetricTile } from '../../components/Metric';
import { can } from '../../lib/permissions';
import {
  addSite,
  fetchCaseSummary,
  fetchEmployees,
  fetchFitness,
  fetchFitnessSummary,
  fetchIncidentSummary,
  fetchSites,
  importEmployees,
  searchClinics,
  type ClinicOption,
  type CountSummary,
  type SiteLinkStatus,
} from '../../services/occupational';

const OUTCOME_LABELS: Record<string, string> = {
  fit: 'Fit',
  fit_with_restrictions: 'Fit with restrictions',
  unfit: 'Unfit',
  expired: 'Expired',
  due: 'Due',
};

const LINK_LABELS: Record<SiteLinkStatus, string> = {
  pending: 'Waiting for the clinic to accept',
  accepted: 'Linked',
  declined: 'Declined by the clinic',
};

function CountTiles({ summary, tiles }: { summary: CountSummary; tiles: ReadonlyArray<readonly [string, string]> }) {
  return (
    <div className="mb-2 grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map(([key, label]) => {
        const value = summary.counts[key] ?? null;
        return (
          <MetricTile
            key={key}
            label={label}
            format="count"
            minCohortSize={summary.minCohortSize}
            cell={{ value, suppressed: value === null }}
          />
        );
      })}
    </div>
  );
}

export function OccupationalPage() {
  const org = useOrg();
  const queryClient = useQueryClient();
  const [clinicQuery, setClinicQuery] = useState('');
  const [clinic, setClinic] = useState<ClinicOption | null>(null);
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
    queryFn: () => fetchIncidentSummary(org.id),
    enabled: canSeeRegister,
  });
  const cases = useQuery({
    queryKey: ['occ-cases', org.id],
    queryFn: () => fetchCaseSummary(org.id),
    enabled: canSeeRegister,
  });
  const clinicMatches = useQuery({
    queryKey: ['occ-clinic-search', org.id, clinicQuery.trim()],
    queryFn: () => searchClinics(org.id, clinicQuery.trim()),
    enabled: canManage && !clinic && clinicQuery.trim().length >= 2,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['occ-summary', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-fitness', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-sites', org.id] });
    void queryClient.invalidateQueries({ queryKey: ['occ-employees', org.id] });
  };

  const siteMutation = useMutation({
    mutationFn: () => addSite(org.id, clinic?.id ?? '', siteName.trim()),
    onSuccess: (site) => {
      setClinic(null);
      setClinicQuery('');
      setSiteName('');
      setMessage(
        site.linkStatus === 'accepted'
          ? 'Site name updated.'
          : `Request sent to ${site.practiceName}. The clinic sees your employees only after it accepts.`,
      );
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
          <p className="mb-2 text-sm text-anixi-muted">
            Find the clinic that runs your medicals. It must accept before it can see your employee master.
          </p>
          <form
            className="mb-3 flex flex-wrap items-start gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (clinic) siteMutation.mutate();
            }}
          >
            <div className="relative">
              <input
                className="input"
                placeholder="Search clinics by name"
                aria-label="Search clinics by name"
                value={clinic ? clinic.name : clinicQuery}
                onChange={(event) => {
                  setClinic(null);
                  setClinicQuery(event.target.value);
                }}
              />
              {!clinic && (clinicMatches.data?.length ?? 0) > 0 ? (
                <ul className="absolute z-10 mt-1 w-full rounded border bg-white text-sm shadow">
                  {(clinicMatches.data ?? []).map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-gray-50"
                        onClick={() => setClinic(option)}
                      >
                        {option.name}
                        {option.city ? <span className="text-anixi-muted"> · {option.city}</span> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {!clinic && clinicQuery.trim().length >= 2 && clinicMatches.data?.length === 0 ? (
                <p className="mt-1 text-xs text-anixi-muted">No clinic with that name is on Anixi yet.</p>
              ) : null}
            </div>
            <input
              className="input"
              placeholder="Site name"
              aria-label="Site name"
              value={siteName}
              onChange={(event) => setSiteName(event.target.value)}
            />
            <button className="btn-primary" type="submit" disabled={!clinic || !siteName.trim() || siteMutation.isPending}>
              Ask clinic to link
            </button>
          </form>
          <ul className="mb-3 text-sm">
            {(sites.data ?? []).map((site) => (
              <li key={site.id} className="border-b py-2">
                {site.name} · {site.practiceName}
                <span className="text-anixi-muted"> · {LINK_LABELS[site.linkStatus] ?? site.linkStatus}</span>
              </li>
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
          <h2 className="mb-2 text-lg font-semibold">Incidents and workplace cases</h2>
          <p className="mb-3 text-sm text-anixi-muted">
            Totals only. Names, dates and clinical notes stay with the clinic. Filing with a regulator is done by a
            person from the clinic report.
          </p>
          {incidents.data ? (
            <CountTiles
              summary={incidents.data}
              tiles={[
                ['injury', 'Injuries on duty, last 12 months'],
                ['disease', 'Occupational disease, last 12 months'],
              ]}
            />
          ) : null}
          {cases.data ? (
            <CountTiles
              summary={cases.data}
              tiles={[
                ['restrictedDuty', 'Open restricted duty'],
                ['returnToWork', 'Open return to work'],
              ]}
            />
          ) : null}
          {incidents.data?.suppressed || cases.data?.suppressed ? (
            <p className="text-sm text-anixi-muted">Small groups are hidden.</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
