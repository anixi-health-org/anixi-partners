import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { Banner, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { MetricTile } from '../../components/Metric';
import { TrendChart } from '../../components/TrendChart';
import { NoUnderwritingNotice } from '../../components/Notices';
import { OutcomesFilters } from '../../components/OutcomesFilters';
import { fetchOutcomes } from '../../services/outcomes';
import { fetchProgrammes } from '../../services/programmes';
import { can } from '../../lib/permissions';
import { SECTION_FEATURE, SECTION_TITLES, metricsFor, sectionNotInPlan, type OutcomeSection } from '../../lib/outcomeMetrics';
import { hiddenLabel, suppressionExplainer } from '../../lib/suppression';
import { formatDateTime } from '../../lib/format';
import { useOutcomesExport } from '../../lib/useOutcomesExport';
import type { OutcomesReport } from '../../services/types';
import { FEATURE_MIN_TIER, upgradeHint } from '../../lib/plan';

const SECTIONS: OutcomeSection[] = ['enrolment', 'engagement', 'clinical', 'care', 'prevention'];

export function OutcomesPage() {
  const org = useOrg();
  const [programmeId, setProgrammeId] = useState('');
  const [days, setDays] = useState(90);
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const report = useQuery({
    queryKey: ['outcomes', org.id, programmeId, days],
    queryFn: () => fetchOutcomes(org.id, { programmeId: programmeId || undefined, days }),
    placeholderData: keepPreviousData,
  });
  const exporter = useOutcomesExport(org.id);
  const canExport = can(org, 'exportReports');

  return (
    <div>
      <PageHeader
        title="Outcomes"
        description="De-identified totals for Warriors in your programmes. Small groups are hidden to protect privacy."
        actions={
          canExport ? (
            <button
              type="button"
              className="btn-secondary"
              disabled={exporter.isPending}
              onClick={() => exporter.mutate({ programmeId: programmeId || undefined, days })}
            >
              {exporter.isPending ? 'Preparing CSV' : 'Export CSV'}
            </button>
          ) : null
        }
      />
      <div className="space-y-6">
        <NoUnderwritingNotice />
        <FormError error={exporter.error} />
        <OutcomesFilters
          programmes={programmes.data ?? []}
          programmeId={programmeId}
          days={days}
          onProgramme={setProgrammeId}
          onDays={setDays}
        />
        {report.isPending ? <LoadingBlock /> : null}
        {report.isError ? <ErrorState error={report.error} onRetry={() => report.refetch()} /> : null}
        {report.data ? <Report report={report.data} fetching={report.isFetching} /> : null}
      </div>
    </div>
  );
}

function Report({ report, fetching }: { report: OutcomesReport; fetching: boolean }) {
  const k = report.minCohortSize;
  const activeCell = report.enrolment.active;
  const nobody = activeCell && !activeCell.suppressed && activeCell.value === 0;
  return (
    <div className={`space-y-6 transition-opacity ${fetching ? 'opacity-60' : ''}`} aria-busy={fetching}>
      {report.programmes.length === 0 ? (
        <Banner tone="info" title="No programmes to report on yet">
          Outcomes start once Anixi activates one of your programmes and Warriors join.
        </Banner>
      ) : null}
      {report.cohortSuppressed && !nobody ? (
        <Banner tone="info" title={`Fewer than ${k} Warriors are active`}>
          {suppressionExplainer(k)} Health measures appear once at least {k} people are active.
        </Banner>
      ) : null}
      {SECTIONS.map((section) => {
        const block = report[section] ?? null;
        const feature = SECTION_FEATURE[section];
        return (
          <section key={section} aria-labelledby={`section-${section}`} className="card">
            <h2 id={`section-${section}`} className="text-base font-semibold text-anixi-green">
              {SECTION_TITLES[section]}
            </h2>
            {section === 'prevention' ? (
              <p className="mt-1 text-xs text-anixi-muted">
                Health checks, screening days and referrals across the group. Never about any one person.
              </p>
            ) : null}
            {block ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {metricsFor(section, Object.keys(block)).map((metric) => (
                  <MetricTile
                    key={metric.key}
                    label={metric.label}
                    cell={block[metric.key]}
                    format={metric.format}
                    minCohortSize={k}
                    help={metric.help}
                    unit={metric.unit}
                  />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-anixi-muted">
                {feature && sectionNotInPlan(report, section)
                  ? upgradeHint(FEATURE_MIN_TIER[feature])
                  : nobody
                    ? 'No Warriors are active in this selection yet.'
                    : `${hiddenLabel(k)}.`}
              </p>
            )}
          </section>
        );
      })}
      <section aria-labelledby="section-trend" className="card">
        <h2 id="section-trend" className="text-base font-semibold text-anixi-green">
          Trend
        </h2>
        <div className="mt-3">
          {report.trend.length ? (
            <TrendChart points={report.trend} minCohortSize={k} />
          ) : (
            <p className="text-sm text-anixi-muted">
              {report.notInPlan?.includes('trendReporting')
                ? upgradeHint(FEATURE_MIN_TIER.trendReporting)
                : nobody
                  ? 'No Warriors are active in this selection yet.'
                  : `${hiddenLabel(k)}.`}
            </p>
          )}
        </div>
      </section>
      <p className="text-xs text-anixi-muted">
        Generated {formatDateTime(report.generatedAt)}. Minimum group size {k}.
      </p>
    </div>
  );
}
