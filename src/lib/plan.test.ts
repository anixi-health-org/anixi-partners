import { describe, expect, it } from 'vitest';
import { FEATURE_MIN_TIER, featureAllowed, kindAllowed, planLabel, planNotices, upgradeHint } from './plan';
import type { Plan } from '../services/types';

function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    tier: 2,
    tierName: 'Preventive and Connected Care',
    contractedEmployees: 300,
    band: { code: 'B', name: 'Mid-Market Corporate' },
    eligibleCount: 120,
    eligibleBand: { code: 'A', name: 'Emerging Corporate' },
    bandExceeded: false,
    isPilot: false,
    pilotEndsOn: null,
    headcountCap: null,
    serviceEndsOn: null,
    daysLeft: null,
    running: true,
    features: { clinicalOutcomes: true, trendReporting: false, screeningDays: true, preventionReporting: true },
    programmeKinds: ['chronic_care', 'wellness', 'screening'],
    ...overrides,
  };
}

describe('plan gating', () => {
  it('follows the plan the API sends', () => {
    const org = { plan: plan() };
    expect(kindAllowed(org, 'screening')).toBe(true);
    expect(kindAllowed(org, 'mental_wellbeing')).toBe(false);
    expect(featureAllowed(org, 'trendReporting')).toBe(false);
  });

  it('leaves phase 1 partners without a plan unrestricted', () => {
    const org = { plan: plan({ tier: null, tierName: null, programmeKinds: ['chronic_care', 'wellness', 'mental_wellbeing', 'screening'], features: { clinicalOutcomes: true, trendReporting: true, screeningDays: true, preventionReporting: true } }) };
    expect(kindAllowed(org, 'mental_wellbeing')).toBe(true);
    expect(planLabel(org)).toBeNull();
    expect(kindAllowed({ plan: undefined }, 'wellness')).toBe(true);
  });

  it('gates screening days and prevention reporting from Tier 2', () => {
    const tier1 = { plan: plan({ tier: 1, features: { clinicalOutcomes: false, trendReporting: false, screeningDays: false, preventionReporting: false } }) };
    expect(featureAllowed(tier1, 'screeningDays')).toBe(false);
    expect(featureAllowed(tier1, 'preventionReporting')).toBe(false);
    expect(featureAllowed({ plan: plan() }, 'screeningDays')).toBe(true);
    expect(upgradeHint(FEATURE_MIN_TIER.screeningDays)).toBe(
      'Included from Tier 2 (Preventive and Connected Care). Ask Anixi to upgrade your plan.',
    );
  });

  it('labels pilots', () => {
    expect(planLabel({ plan: plan({ isPilot: true }) })).toBe('Tier 2 Preventive and Connected Care (pilot)');
  });
});

describe('planNotices', () => {
  it('says nothing when all is well', () => {
    expect(planNotices({ plan: plan() })).toEqual([]);
  });

  it('warns first when the pilot has ended', () => {
    const notices = planNotices({ plan: plan({ isPilot: true, running: false, headcountCap: 500 }) });
    expect(notices[0]).toMatchObject({ tone: 'warning', title: 'Your pilot has ended' });
  });

  it('counts down the last month', () => {
    const [notice] = planNotices({ plan: plan({ isPilot: true, daysLeft: 1, serviceEndsOn: '2026-12-01' }) });
    expect(notice?.title).toMatch(/^Your pilot ends on/);
    expect(notice?.body).toMatch(/^1 day left/);
  });

  it('flags a full pilot list and a list that grew past the band', () => {
    const notices = planNotices({
      plan: plan({ headcountCap: 500, eligibleCount: 500, bandExceeded: true, eligibleBand: { code: 'C', name: 'Large Corporate' } }),
    });
    expect(notices.map((n) => n.title)).toEqual(['Your pilot list is full', 'Your list is now in Band C']);
    expect(notices[1]?.body).toMatch(/Nobody loses access/);
  });
});
