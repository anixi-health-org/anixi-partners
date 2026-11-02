import type { MetricCell } from '../services/types';

export type MetricFormat = 'count' | 'rate' | 'average';

export interface FormattedMetric {
  text: string;
  hidden: boolean;
  /** Explains why a value is hidden, or what a rate is based on. */
  hint: string | null;
}

export function hiddenLabel(minCohortSize: number): string {
  return `Hidden (fewer than ${minCohortSize} people)`;
}

export function suppressionExplainer(minCohortSize: number): string {
  return (
    `To protect privacy, Anixi hides any number that describes fewer than ${minCohortSize} people, ` +
    'so nobody can be singled out. This is your organisation’s minimum group size.'
  );
}

const numberFormat = new Intl.NumberFormat('en-ZA');

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/**
 * Renders one outcome cell. A suppressed cell (or a missing section) is never shown as 0:
 * it reads "Hidden (fewer than N people)" with a tooltip that explains the rule.
 */
export type BaseUnit = 'people' | 'doses' | 'visits' | 'referrals';

const UNIT_WORDS: Record<BaseUnit, [string, string]> = {
  people: ['person', 'people'],
  doses: ['dose', 'doses'],
  visits: ['visit', 'visits'],
  referrals: ['referral', 'referrals'],
};

export function formatMetric(
  cell: MetricCell | null | undefined,
  format: MetricFormat,
  minCohortSize: number,
  unit: BaseUnit = 'people',
): FormattedMetric {
  if (!cell || cell.suppressed || cell.value === null || cell.value === undefined) {
    return { text: hiddenLabel(minCohortSize), hidden: true, hint: suppressionExplainer(minCohortSize) };
  }
  const [one, many] = UNIT_WORDS[unit];
  const based =
    typeof cell.basedOn === 'number' ? `Based on ${formatNumber(cell.basedOn)} ${cell.basedOn === 1 ? one : many}` : null;
  if (format === 'rate') {
    return { text: `${trimDecimal(cell.value)}%`, hidden: false, hint: based };
  }
  if (format === 'average') {
    return { text: trimDecimal(cell.value), hidden: false, hint: based };
  }
  return { text: formatNumber(cell.value), hidden: false, hint: null };
}

function trimDecimal(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** True when the cell has a real, visible number (used to decide checklist state, never to invent data). */
export function isVisible(cell: MetricCell | null | undefined): cell is MetricCell & { value: number } {
  return Boolean(cell && !cell.suppressed && typeof cell.value === 'number');
}
