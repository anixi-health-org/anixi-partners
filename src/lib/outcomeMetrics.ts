import type { BaseUnit, MetricFormat } from './suppression';
import type { OutcomesReport, PlanFeature } from '../services/types';

export type OutcomeSection = 'enrolment' | 'engagement' | 'clinical' | 'care' | 'prevention';

export interface MetricDefinition {
  key: string;
  label: string;
  format: MetricFormat;
  help?: string;
  /** What `basedOn` counts. The API reports doses for dose adherence and visits for no-shows. */
  unit?: BaseUnit;
}

export const SECTION_TITLES: Record<OutcomeSection, string> = {
  enrolment: 'Enrolment',
  engagement: 'Engagement',
  clinical: 'Clinical',
  care: 'Care',
  prevention: 'Prevention',
};

/** The plan feature each gated section needs. Mirrors SECTION_FEATURE in apps/sponsors/services/outcomes.py. */
export const SECTION_FEATURE: Partial<Record<OutcomeSection, PlanFeature>> = {
  clinical: 'clinicalOutcomes',
  care: 'clinicalOutcomes',
  prevention: 'preventionReporting',
};

/** True when the section is empty because the plan excludes it (not because the group is too small). */
export function sectionNotInPlan(report: Pick<OutcomesReport, 'notInPlan'>, section: OutcomeSection): boolean {
  const feature = SECTION_FEATURE[section];
  return Boolean(feature && report.notInPlan?.includes(feature));
}

export const METRICS: Record<OutcomeSection, MetricDefinition[]> = {
  enrolment: [
    { key: 'active', label: 'Active Patients', format: 'count' },
    { key: 'joinedInPeriod', label: 'Joined in this period', format: 'count' },
    { key: 'withdrawnInPeriod', label: 'Left in this period', format: 'count' },
    { key: 'careManagementConsent', label: 'Sharing with your care team', format: 'count' },
  ],
  engagement: [
    { key: 'engagedLast30Days', label: 'Engaged in the last 30 days', format: 'count', help: 'Logged a dose, reading or mood check-in.' },
    { key: 'engagedRate', label: 'Share engaged', format: 'rate' },
  ],
  clinical: [
    { key: 'medicationAdherenceRate', label: 'Medicine doses taken', format: 'rate', unit: 'doses', help: 'Share of scheduled doses marked taken.' },
    { key: 'adherentPeopleRate', label: 'People taking most doses', format: 'rate', help: 'Took at least 80% of their doses.' },
    { key: 'bloodPressureControlledRate', label: 'Blood pressure controlled', format: 'rate', help: 'Latest reading on target, among people measured.' },
    { key: 'bloodPressureMeasuredRate', label: 'Blood pressure measured', format: 'rate' },
    { key: 'glucoseInRangeRate', label: 'Glucose in range', format: 'rate', help: 'Latest reading in range, among people measured.' },
    { key: 'glucoseMeasuredRate', label: 'Glucose measured', format: 'rate' },
    { key: 'averageMoodScore', label: 'Average mood score', format: 'average', help: 'Average of each person’s mood check-ins.' },
  ],
  care: [
    { key: 'peopleWithEscalations', label: 'People with a care alert', format: 'count' },
    { key: 'peopleWithUrgentEscalations', label: 'People with an urgent alert', format: 'count' },
    { key: 'visitsCompleted', label: 'Visits completed', format: 'count' },
    { key: 'peopleSeen', label: 'People seen by a doctor', format: 'count' },
    { key: 'noShowRate', label: 'Missed visits', format: 'rate', unit: 'visits' },
  ],
  prevention: [
    { key: 'healthCheckCompletedRate', label: 'Took the health check', format: 'rate', help: 'In the last 12 months.' },
    { key: 'diabetesRiskRaisedRate', label: 'Raised diabetes risk', format: 'rate', help: 'Among people who took the health check.' },
    { key: 'smokerRate', label: 'Smokers', format: 'rate', help: 'Among people who took the health check.' },
    { key: 'inactiveRate', label: 'Inactive', format: 'rate', help: 'Among people who took the health check.' },
    { key: 'obesityRate', label: 'Obesity', format: 'rate', help: 'Among people who took the health check.' },
    { key: 'screeningInvited', label: 'Invited to screening', format: 'count' },
    { key: 'screeningAttendedRate', label: 'Attended screening', format: 'rate', help: 'Among people invited.' },
    { key: 'screeningFollowUpRate', label: 'Needed follow-up', format: 'rate', help: 'Among people screened, a reading a clinician should follow up.' },
    { key: 'peopleReferred', label: 'People referred', format: 'count' },
    { key: 'referralCompletionRate', label: 'Referrals completed', format: 'rate', unit: 'referrals', help: 'Among referrals that are due.' },
    { key: 'bloodPressureCheckedInYearRate', label: 'Blood pressure checked this year', format: 'rate', help: 'At least one reading in the last 12 months.' },
  ],
};

/** Known metrics in a fixed order, then anything new the API adds (so nothing is silently dropped). */
export function metricsFor(section: OutcomeSection, keys: string[]): MetricDefinition[] {
  const known = METRICS[section].filter((m) => keys.includes(m.key));
  const extra = keys
    .filter((key) => !METRICS[section].some((m) => m.key === key))
    .map((key) => ({
      key,
      label: key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()),
      format: (/rate$/i.test(key) ? 'rate' : 'count') as MetricFormat,
    }));
  return [...known, ...extra];
}

export const PERIODS = [
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 180, label: 'Last 6 months' },
  { days: 365, label: 'Last 12 months' },
];
