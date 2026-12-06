import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, LoadingBlock } from '../../components/Feedback';
import { NoUnderwritingNotice } from '../../components/Notices';
import { fetchProgrammes } from '../../services/programmes';
import { ScreeningDays } from './ScreeningDays';

export function ScreeningsPage() {
  const org = useOrg();
  const [programmeId, setProgrammeId] = useState('');
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });

  return (
    <div>
      <PageHeader
        title="Screening days"
        description="Plan health screening at your workplace with a clinic. Patients in the programme are invited in the app. You see totals only, never who took part."
      />
      <div className="space-y-6">
        <NoUnderwritingNotice />
        {programmes.isPending ? <LoadingBlock /> : null}
        {programmes.isError ? <ErrorState error={programmes.error} onRetry={() => programmes.refetch()} /> : null}
        {programmes.data ? (
          <>
            {programmes.data.length > 1 ? (
              <div className="max-w-sm">
                <label htmlFor="screening-programme" className="label">
                  Programme
                </label>
                <select
                  id="screening-programme"
                  className="input"
                  value={programmeId}
                  onChange={(e) => setProgrammeId(e.target.value)}
                >
                  <option value="">All programmes</option>
                  {programmes.data.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <ScreeningDays
              programmes={programmes.data}
              programmeId={programmeId}
              fixedProgrammeId={programmeId || null}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
