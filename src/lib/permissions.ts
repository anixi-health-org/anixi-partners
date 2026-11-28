import type { MemberRole, Organization, PermissionKey } from '../services/types';

export type NavKey =
  | 'overview'
  | 'programmes'
  | 'screenings'
  | 'eligibility'
  | 'outcomes'
  | 'care'
  | 'team'
  | 'reports'
  | 'audit'
  | 'settings'
  | 'occupational';

export interface NavItem {
  key: NavKey;
  label: string;
  /** Relative to /o/:orgId */
  path: string;
  /** null: any active member may open it (the API only checks membership). */
  permission: PermissionKey | null;
  insurerOnly?: boolean;
  employerOnly?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', label: 'Overview', path: '', permission: 'viewOutcomes' },
  { key: 'programmes', label: 'Programmes', path: 'programmes', permission: null },
  { key: 'screenings', label: 'Screening days', path: 'screenings', permission: 'viewOutcomes' },
  { key: 'eligibility', label: 'Eligibility', path: 'eligibility', permission: 'manageEligibility' },
  { key: 'outcomes', label: 'Outcomes', path: 'outcomes', permission: 'viewOutcomes' },
  { key: 'occupational', label: 'Occupational health', path: 'occupational', permission: 'viewOutcomes', employerOnly: true },
  { key: 'care', label: 'Care management', path: 'care', permission: 'careManagement', insurerOnly: true },
  { key: 'team', label: 'Team', path: 'team', permission: null },
  { key: 'reports', label: 'Reports', path: 'reports', permission: 'exportReports' },
  { key: 'audit', label: 'Audit log', path: 'audit', permission: 'viewAudit' },
  { key: 'settings', label: 'Settings', path: 'settings', permission: null },
];

type OrgAccess = Pick<Organization, 'kind' | 'myPermissions'>;

export function can(org: OrgAccess | null | undefined, permission: PermissionKey | null): boolean {
  if (!org) return false;
  if (permission === null) return true;
  return Boolean(org.myPermissions?.[permission]);
}

export function canOpen(org: OrgAccess | null | undefined, item: NavItem): boolean {
  if (!org) return false;
  if (item.insurerOnly && org.kind !== 'insurer') return false;
  if (item.employerOnly && org.kind !== 'employer') return false;
  return can(org, item.permission);
}

/** What the sidebar shows. The API enforces the same rules regardless. */
export function navFor(org: OrgAccess | null | undefined): NavItem[] {
  return NAV_ITEMS.filter((item) => canOpen(org, item));
}

export function navItem(key: NavKey): NavItem {
  const item = NAV_ITEMS.find((entry) => entry.key === key);
  if (!item) throw new Error(`Unknown nav item ${key}`);
  return item;
}

/** Roles this person may hand out: only owners can make owners. */
export function assignableRoles(org: Pick<Organization, 'roles' | 'myRole'>): MemberRole[] {
  return org.roles.filter((role) => role !== 'owner' || org.myRole === 'owner');
}
