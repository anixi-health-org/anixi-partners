import { describe, expect, it } from 'vitest';
import { metricsFor, sectionNotInPlan } from './outcomeMetrics';

describe('prevention metrics', () => {
  it('labels the prevention block in a fixed order', () => {
    const labels = metricsFor('prevention', ['smokerRate', 'healthCheckCompletedRate', 'referralCompletionRate']).map(
      (m) => m.label,
    );
    expect(labels).toEqual(['Took the health check', 'Smokers', 'Referrals completed']);
  });

  it('bases referral completion on referrals', () => {
    expect(metricsFor('prevention', ['referralCompletionRate'])[0]?.unit).toBe('referrals');
  });

  it('keeps anything new the API adds', () => {
    expect(metricsFor('prevention', ['newThingRate'])[0]).toMatchObject({ label: 'New Thing Rate', format: 'rate' });
  });
});

describe('sectionNotInPlan', () => {
  it('maps each gated section to its feature', () => {
    const report = { notInPlan: ['preventionReporting' as const] };
    expect(sectionNotInPlan(report, 'prevention')).toBe(true);
    expect(sectionNotInPlan(report, 'clinical')).toBe(false);
    expect(sectionNotInPlan({ notInPlan: ['clinicalOutcomes'] }, 'care')).toBe(true);
    expect(sectionNotInPlan({}, 'enrolment')).toBe(false);
  });
});
