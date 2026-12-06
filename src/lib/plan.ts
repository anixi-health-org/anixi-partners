import { formatDate } from './format';
import { formatNumber } from './suppression';
import type { Organization, PlanFeature, ProgrammeKind } from '../services/types';

/** The lowest tier that includes each programme type. Mirrors apps/sponsors/services/plans.py. */
export const KIND_MIN_TIER: Record<ProgrammeKind, number> = {
  wellness: 1,
  chronic_care: 2,
  screening: 2,
  mental_wellbeing: 3,
  occupational_health: 4,
};

export const FEATURE_MIN_TIER: Record<PlanFeature, number> = {
  clinicalOutcomes: 2,
  trendReporting: 3,
  screeningDays: 2,
  preventionReporting: 2,
};

export const TIER_NAMES: Record<number, string> = {
  1: 'Digital Health Access',
  2: 'Preventive and Connected Care',
  3: 'Workforce Health Intelligence',
  4: 'Integrated Clinic and Occupational Health',
};

/** Organisations without a plan (phase 1 partners) keep every programme type. */
export function kindAllowed(org: Pick<Organization, 'plan'>, kind: ProgrammeKind): boolean {
  return org.plan?.programmeKinds ? org.plan.programmeKinds.includes(kind) : true;
}

export function featureAllowed(org: Pick<Organization, 'plan'>, feature: PlanFeature): boolean {
  return org.plan?.features ? org.plan.features[feature] !== false : true;
}

export function upgradeHint(tier: number): string {
  return `Included from Tier ${tier} (${TIER_NAMES[tier]}). Ask Anixi to upgrade your plan.`;
}

export function planLabel(org: Pick<Organization, 'plan'>): string | null {
  const plan = org.plan;
  if (!plan?.tier) return null;
  const tier = `Tier ${plan.tier} ${plan.tierName ?? TIER_NAMES[plan.tier]}`;
  return plan.isPilot ? `${tier} (pilot)` : tier;
}

export type PlanNotice = { tone: 'info' | 'warning'; title: string; body: string };

/** What the partner should know about their plan right now, most urgent first. */
export function planNotices(org: Pick<Organization, 'plan'>): PlanNotice[] {
  const plan = org.plan;
  if (!plan) return [];
  const notices: PlanNotice[] = [];
  if (!plan.running) {
    notices.push({
      tone: 'warning',
      title: plan.isPilot ? 'Your pilot has ended' : 'Your contract is not running',
      body:
        'Patients cannot join and programmes and lists cannot change. Your reports stay available to export. ' +
        'Contact partners@anixihealth.com to continue.',
    });
  } else if (plan.daysLeft !== null && plan.daysLeft <= 30) {
    const what = plan.isPilot ? 'Your pilot' : 'Your contract';
    notices.push({
      tone: 'info',
      title: `${what} ends on ${formatDate(plan.serviceEndsOn)}`,
      body:
        plan.daysLeft === 0
          ? 'Today is the last day.'
          : `${plan.daysLeft} ${plan.daysLeft === 1 ? 'day' : 'days'} left. Contact partners@anixihealth.com to continue.`,
    });
  }
  if (plan.headcountCap !== null && plan.eligibleCount >= plan.headcountCap) {
    notices.push({
      tone: 'warning',
      title: 'Your pilot list is full',
      body: `A pilot covers up to ${formatNumber(plan.headcountCap)} employees. Remove someone or move to a full plan to add more.`,
    });
  }
  if (plan.bandExceeded && plan.band && plan.eligibleBand) {
    notices.push({
      tone: 'info',
      title: `Your list is now in Band ${plan.eligibleBand.code}`,
      body:
        `You contracted for Band ${plan.band.code} (${plan.band.name}) and have ${formatNumber(plan.eligibleCount)} ` +
        `eligible employees. Band ${plan.eligibleBand.code} applies from your next billing period. Nobody loses access.`,
    });
  }
  return notices;
}
