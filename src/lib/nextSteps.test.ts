import { describe, expect, it } from 'vitest';
import { nextSteps } from './nextSteps';
import type { Permissions } from '../services/types';

const owner: Permissions = {
  viewOutcomes: true,
  exportReports: true,
  manageProgrammes: true,
  manageEligibility: true,
  manageTeam: true,
  manageOrganization: true,
  careManagement: true,
  viewAudit: true,
  viewFitness: true,
  manageOccupational: true,
};

describe('nextSteps', () => {
  it('starts with everything to do for a new organisation', () => {
    const steps = nextSteps({
      org: { kind: 'employer', myPermissions: owner },
      team: [{ status: 'active' }],
      programmes: [],
      overview: undefined,
    });
    expect(steps.map((s) => [s.key, s.done])).toEqual([
      ['team', false],
      ['programme', false],
      ['eligibility', false],
      ['joinCode', false],
    ]);
  });

  it('marks steps done from real data, counting a hidden enrolment as someone joined', () => {
    const steps = nextSteps({
      org: { kind: 'insurer', myPermissions: owner },
      team: [{ status: 'active' }, { status: 'invited' }],
      programmes: [{ status: 'active', joinCode: 'ABCD1234' }],
      overview: {
        eligibleOnLists: 3,
        outcomes: { enrolment: { active: { value: null, suppressed: true } } } as never,
      },
    });
    expect(steps.every((s) => s.done)).toBe(true);
  });

  it('hides steps the role cannot act on', () => {
    const analyst = { ...owner, manageTeam: false, manageProgrammes: false, manageEligibility: false };
    expect(nextSteps({ org: { kind: 'insurer', myPermissions: analyst }, team: [], programmes: [], overview: undefined })).toEqual([]);
  });
});
