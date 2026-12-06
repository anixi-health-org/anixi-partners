import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, LoadingBlock } from '../../components/Feedback';
import { MetricTile } from '../../components/Metric';
import { TrendChart } from '../../components/TrendChart';
import { fetchOverview } from '../../services/organizations';
import { fetchProgrammes } from '../../services/programmes';
import { fetchTeam } from '../../services/team';
import { formatNumber, hiddenLabel, suppressionExplainer } from '../../lib/suppression';
import { nextSteps } from '../../lib/nextSteps';
import { formatDateTime } from '../../lib/format';
import type { OutcomesReport } from '../../services/types';
import { FEATURE_MIN_TIER, upgradeHint } from '../../lib/plan';
import { metricsFor, sectionNotInPlan } from '../../lib/outcomeMetrics';
import { NoUnderwritingNotice } from '../../components/Notices';

export function OverviewPage() {
  const org = useOrg();
  const overview = useQuery({ queryKey: ['overview', org.id], queryFn: () => fetchOverview(org.id) });
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const team = useQuery({ queryKey: ['team', org.id], queryFn: () => fetchTeam(org.id) });

  const steps = nextSteps({ org, team: team.data, programmes: programmes.data, overview: overview.data });
  const openSteps = steps.filter((step) => !step.done);
  const k = org.minCohortSize;

  return (
    <div>
      <PageHeader
        title="Overview"
        description={`How ${org.name}'s programmes are doing. Numbers describe groups, never individuals.`}
      />
      {overview.isPending ? <LoadingBlock /> : null}
      {overview.isError ? <ErrorState error={overview.error} onRetry={() => overview.refetch()} /> : null}
      {overview.data ? (
        <div className="space-y-6">
          {steps.length && openSteps.length ? (
            <section aria-labelledby="next-steps" className="card">
              <h2 id="next-steps" className="text-base font-semibold text-anixi-green">
                Next steps
              </h2>
              <ol className="mt-3 divide-y divide-anixi-line">
                {steps.map((step) => (
                  <li key={step.key} className="flex items-start gap-3 py-3">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                        step.done ? 'border-anixi-teal bg-anixi-teal text-white' : 'border-anixi-line text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium ${step.done ? 'text-anixi-muted line-through' : 'text-anixi-ink'}`}>
                        {step.label}
                        <span className="sr-only">{step.done ? ' (done)' : ' (to do)'}</span>
                      </p>
                      <p className="text-xs text-anixi-muted">{step.detail}</p>
                    </div>
                    {!step.done ? (
                      <Link to={`/o/${org.id}/${step.path}`} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                        Start
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section aria-labelledby="programmes-heading">
            <h2 id="programmes-heading" className="mb-3 text-base font-semibold text-anixi-green">
              Programmes and lists
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              <CountTile label="Active" value={overview.data.programmes.active} />
              <CountTile label="Waiting for Anixi" value={overview.data.programmes.waitingForAnixi} />
              <CountTile label="Drafts" value={overview.data.programmes.draft} />
              <CountTile label="Closed" value={overview.data.programmes.closed} />
              <CountTile label="Eligible on your lists" value={overview.data.eligibleOnLists} />
              {overview.data.eligibleOnLists === 0 ? (
                <div className="rounded-xl border border-anixi-line bg-white p-4">
                  <p className="text-sm text-anixi-muted">Uptake from lists</p>
                  <p className="mt-1 text-sm font-medium text-anixi-muted">No list uploaded yet</p>
                </div>
              ) : (
                <MetricTile
                  label="Uptake from lists"
                  cell={overview.data.uptakeFromListsRate}
                  format="rate"
                  minCohortSize={k}
                  help="Share of listed people who joined."
                />
              )}
            </div>
          </section>

          <HeadlineOutcomes report={overview.data.outcomes} />

          <PreventionOutcomes report={overview.data.outcomes} />

          <section aria-labelledby="trend-heading" className="card">
            <h2 id="trend-heading" className="text-base font-semibold text-anixi-green">
              Enrolment over 6 months
            </h2>
            <p className="mt-1 text-xs text-anixi-muted">Patients active in a programme at the end of each month.</p>
            <div className="mt-4">
              {overview.data.outcomes.notInPlan?.includes('trendReporting') ? (
                <p className="text-sm text-anixi-muted">{upgradeHint(FEATURE_MIN_TIER.trendReporting)}</p>
              ) : overview.data.outcomes.trend.length ? (
                <TrendChart points={overview.data.outcomes.trend} minCohortSize={overview.data.outcomes.minCohortSize} />
              ) : (
                <p className="text-sm text-anixi-muted">
                  {overview.data.outcomes.cohortSuppressed && (overview.data.outcomes.enrolment.active?.value ?? null) !== 0
                    ? `${hiddenLabel(overview.data.outcomes.minCohortSize)}. ${suppressionExplainer(overview.data.outcomes.minCohortSize)}`
                    : 'The trend appears once Patients join one of your active programmes.'}
                </p>
              )}
            </div>
          </section>
          <p className="text-xs text-anixi-muted">
            Last 90 days. Updated {formatDateTime(overview.data.outcomes.generatedAt)}.{' '}
            <Link to={`/o/${org.id}/outcomes`} className="text-anixi-teal underline-offset-2 hover:underline">
              See all outcomes
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}

function CountTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-anixi-line bg-white p-4">
      <p className="text-sm text-anixi-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-anixi-green">{formatNumber(value)}</p>
    </div>
  );
}

function HeadlineOutcomes({ report }: { report: OutcomesReport }) {
  const k = report.minCohortSize;
  const noneYet = report.cohortSuppressed && report.enrolment.active?.value === 0;
  return (
    <section aria-labelledby="headline-heading">
      <h2 id="headline-heading" className="mb-3 text-base font-semibold text-anixi-green">
        Headline outcomes
      </h2>
      {noneYet ? (
        <p className="rounded-xl border border-dashed border-anixi-line bg-white/70 p-4 text-sm text-anixi-muted">
          No Patients are active in your programmes yet. Outcomes appear once at least {k} people have joined.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <MetricTile label="Active Patients" cell={report.enrolment.active} format="count" minCohortSize={k} />
          <MetricTile label="Engaged in last 30 days" cell={report.engagement?.engagedLast30Days} format="count" minCohortSize={k} />
          {report.notInPlan?.includes('clinicalOutcomes') ? null : (
            <>
              <MetricTile label="Medicine doses taken" cell={report.clinical?.medicationAdherenceRate} format="rate" minCohortSize={k} unit="doses" />
              <MetricTile label="Blood pressure controlled" cell={report.clinical?.bloodPressureControlledRate} format="rate" minCohortSize={k} />
              <MetricTile label="Glucose in range" cell={report.clinical?.glucoseInRangeRate} format="rate" minCohortSize={k} />
            </>
          )}
        </div>
      )}
      {!noneYet && report.notInPlan?.includes('clinicalOutcomes') ? (
        <p className="mt-2 text-xs text-anixi-muted">Health outcomes: {upgradeHint(FEATURE_MIN_TIER.clinicalOutcomes)}</p>
      ) : null}
    </section>
  );
}

function PreventionOutcomes({ report }: { report: OutcomesReport }) {
  const k = report.minCohortSize;
  const block = report.prevention ?? null;
  const noneYet = report.cohortSuppressed && report.enrolment.active?.value === 0;
  return (
    <section aria-labelledby="prevention-heading" className="space-y-3">
      <div>
        <h2 id="prevention-heading" className="text-base font-semibold text-anixi-green">
          Prevention
        </h2>
        <p className="mt-1 text-xs text-anixi-muted">
          Health checks, screening days and referrals across the group. Never about any one person.
        </p>
      </div>
      {sectionNotInPlan(report, 'prevention') ? (
        <p className="text-sm text-anixi-muted">{upgradeHint(FEATURE_MIN_TIER.preventionReporting)}</p>
      ) : noneYet ? (
        <p className="rounded-xl border border-dashed border-anixi-line bg-white/70 p-4 text-sm text-anixi-muted">
          No Patients are active in your programmes yet.
        </p>
      ) : block ? (
        <>
          <NoUnderwritingNotice />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metricsFor('prevention', Object.keys(block)).map((metric) => (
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
        </>
      ) : (
        <p className="text-sm text-anixi-muted">
          {hiddenLabel(k)}. {suppressionExplainer(k)}
        </p>
      )}
    </section>
  );
}
