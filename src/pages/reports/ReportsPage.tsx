import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { Banner, FormError } from '../../components/Feedback';
import { NoUnderwritingNotice } from '../../components/Notices';
import { OutcomesFilters } from '../../components/OutcomesFilters';
import { fetchProgrammes } from '../../services/programmes';
import { useOutcomesExport } from '../../lib/useOutcomesExport';

export function ReportsPage() {
  const org = useOrg();
  const [programmeId, setProgrammeId] = useState('');
  const [days, setDays] = useState(90);
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const exporter = useOutcomesExport(org.id);

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Download de-identified outcomes as a CSV for your board, wellness committee or actuarial reporting on programme value."
      />
      <div className="space-y-6">
        <NoUnderwritingNotice />
        <section className="card space-y-4" aria-labelledby="export-heading">
          <h2 id="export-heading" className="text-base font-semibold text-anixi-green">
            Outcomes report
          </h2>
          <p className="text-sm text-anixi-muted">
            Enrolment, engagement, clinical and care measures, plus the monthly trend. Groups smaller than{' '}
            {org.minCohortSize} people show as hidden. The file starts with the same notice shown above, and every
            export is recorded in your audit log.
          </p>
          <OutcomesFilters
            programmes={programmes.data ?? []}
            programmeId={programmeId}
            days={days}
            onProgramme={setProgrammeId}
            onDays={setDays}
          />
          <FormError error={exporter.error} />
          {exporter.isSuccess ? (
            <Banner tone="success" role="status">
              Your download has started{exporter.data ? `: ${exporter.data}` : ''}.
            </Banner>
          ) : null}
          <button
            type="button"
            className="btn-primary"
            disabled={exporter.isPending}
            onClick={() => exporter.mutate({ programmeId: programmeId || undefined, days })}
          >
            {exporter.isPending ? 'Preparing CSV' : 'Download CSV'}
          </button>
        </section>
      </div>
    </div>
  );
}
