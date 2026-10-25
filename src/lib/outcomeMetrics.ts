import type { BaseUnit, MetricFormat } from './suppression';

export type OutcomeSection = 'enrolment' | 'engagement' | 'clinical' | 'care';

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
};

export const METRICS: Record<OutcomeSection, MetricDefinition[]> = {
  enrolment: [
    { key: 'active', label: 'Active Warriors', format: 'count' },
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
