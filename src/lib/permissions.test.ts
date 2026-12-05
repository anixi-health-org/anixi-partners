import { describe, expect, it } from 'vitest';
import { assignableRoles, can, navFor } from './permissions';
import type { OrgKind, Permissions } from '../services/types';

const none: Permissions = {
  viewOutcomes: false,
  exportReports: false,
  manageProgrammes: false,
  manageEligibility: false,
  manageTeam: false,
  manageOrganization: false,
  careManagement: false,
  viewAudit: false,
  viewFitness: false,
  manageOccupational: false,
};

const org = (kind: OrgKind, perms: Partial<Permissions>) => ({ kind, myPermissions: { ...none, ...perms } });
const keys = (kind: OrgKind, perms: Partial<Permissions>) => navFor(org(kind, perms)).map((item) => item.key);

describe('navFor', () => {
  it('gives an insurer owner everything', () => {
    const all = Object.fromEntries(Object.keys(none).map((key) => [key, true])) as Permissions;
    expect(keys('insurer', all)).toEqual([
      'overview', 'programmes', 'screenings', 'eligibility', 'outcomes', 'care', 'team', 'reports', 'audit', 'settings',
    ]);
  });

  it('never shows care management to corporate partners, even with the flag', () => {
    expect(keys('employer', { viewOutcomes: true, careManagement: true })).not.toContain('care');
  });

  it('shows occupational health counts to a corporate analyst, not to an insurer', () => {
    expect(keys('employer', { viewOutcomes: true })).toContain('occupational');
    expect(keys('insurer', { viewOutcomes: true })).not.toContain('occupational');
  });

  it('shows an analyst outcomes and reports but not eligibility or audit', () => {
    const nav = keys('insurer', { viewOutcomes: true, exportReports: true });
    expect(nav).toEqual(['overview', 'programmes', 'screenings', 'outcomes', 'team', 'reports', 'settings']);
  });

  it('shows a care manager care management but no exports', () => {
    const nav = keys('insurer', { viewOutcomes: true, careManagement: true });
    expect(nav).toContain('care');
    expect(nav).not.toContain('reports');
  });

  it('leaves a suspended organisation with membership-only pages', () => {
    expect(keys('insurer', { manageOrganization: true })).toEqual(['programmes', 'team', 'settings']);
  });

  it('can() is false without an organisation', () => {
    expect(can(null, 'viewOutcomes')).toBe(false);
    expect(can(org('insurer', {}), null)).toBe(true);
  });
});

describe('assignableRoles', () => {
  it('only lets owners hand out the owner role', () => {
    const roles = ['owner', 'admin', 'analyst', 'care_manager'] as const;
    expect(assignableRoles({ roles: [...roles], myRole: 'owner' })).toContain('owner');
    expect(assignableRoles({ roles: [...roles], myRole: 'admin' })).toEqual(['admin', 'analyst', 'care_manager']);
  });
});
