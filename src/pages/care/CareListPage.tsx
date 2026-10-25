import { Link, useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/Feedback';
import { CareConsentBanner } from '../../components/CareConsentBanner';
import { FlagChip } from '../../components/FlagChip';
import { fetchCareMembers } from '../../services/careManagement';
import { fetchProgrammes } from '../../services/programmes';
import { CARE_FLAGS, flagLabel } from '../../lib/flags';
import { formatDate } from '../../lib/format';
import type { CareFlag } from '../../services/types';

export function CareListPage() {
  const org = useOrg();
  const [params, setParams] = useSearchParams();
  const flag = (params.get('flag') ?? '') as CareFlag | '';
  const programmeId = params.get('programmeId') ?? '';
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const members = useQuery({
    queryKey: ['care', org.id, flag, programmeId],
    queryFn: () => fetchCareMembers(org.id, { flag, programmeId: programmeId || undefined }),
    placeholderData: keepPreviousData,
  });
  const careProgrammes = (programmes.data ?? []).filter((p) => p.offersCareManagement && p.status !== 'draft');

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const filtered = Boolean(flag || programmeId);

  return (
    <div>
      <PageHeader title="Care management" description="Members who asked your care team to follow up, most at risk first." />
      <div className="space-y-6">
        <CareConsentBanner />
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:w-64">
            <label htmlFor="care-flag" className="label">
              Warning sign
            </label>
            <select id="care-flag" className="input" value={flag} onChange={(e) => setFilter('flag', e.target.value)}>
              <option value="">Any</option>
              {CARE_FLAGS.map((item) => (
                <option key={item} value={item}>
                  {flagLabel(item)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:w-64">
            <label htmlFor="care-programme" className="label">
              Programme
            </label>
            <select id="care-programme" className="input" value={programmeId} onChange={(e) => setFilter('programmeId', e.target.value)}>
              <option value="">All programmes</option>
              {careProgrammes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {members.isPending ? <LoadingBlock /> : null}
        {members.isError ? <ErrorState error={members.error} onRetry={() => members.refetch()} /> : null}
        {members.data && members.data.length === 0 ? (
          <EmptyState title={filtered ? 'Nobody matches these filters' : 'No members are sharing with your care team yet'}>
            {filtered
              ? 'Clear the filters to see everyone who is sharing.'
              : 'Members appear here when they join a programme that offers care management and choose to share. Make sure your active programmes offer it.'}
          </EmptyState>
        ) : null}
        {members.data && members.data.length > 0 ? (
          <ul className={`space-y-3 ${members.isFetching ? 'opacity-60' : ''}`} aria-busy={members.isFetching}>
            {members.data.map((member) => (
              <li key={member.enrolmentId}>
                <Link
                  to={`/o/${org.id}/care/${member.enrolmentId}`}
                  className="block rounded-2xl border border-anixi-line bg-white p-4 transition hover:border-anixi-teal hover:shadow-card"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold text-anixi-green">{member.displayName}</p>
                      <p className="text-xs text-anixi-muted">
                        {member.programme.name}
                        {member.memberNumber ? ` · Member ${member.memberNumber}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {member.signals.flags.length ? (
                        member.signals.flags.map((item) => <FlagChip key={item} flag={item} />)
                      ) : (
                        <span className="text-xs text-anixi-muted">No warning signs</span>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-anixi-muted">
                    Last active {formatDate(member.signals.lastActivityAt, 'never')} · Last outreach{' '}
                    {formatDate(member.lastOutreachAt, 'none yet')}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
