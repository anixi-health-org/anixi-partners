import type { Application, Organization } from '../services/types';

export const LAST_ORG_KEY = 'anixi_partner_last_org';

export function rememberOrg(orgId: string): void {
  try {
    localStorage.setItem(LAST_ORG_KEY, orgId);
  } catch {
    // Storage blocked: the picker still works.
  }
}

export function lastOrg(): string | null {
  try {
    return localStorage.getItem(LAST_ORG_KEY);
  } catch {
    return null;
  }
}

/**
 * Where to send a signed-in partner:
 * an organisation (the last one used, or the only one), the picker when there are several,
 * the application status page when they applied, otherwise the application form.
 */
export function landingPath(input: {
  orgs: Pick<Organization, 'id'>[];
  application: Pick<Application, 'status'> | null;
  lastOrgId: string | null;
}): string {
  const { orgs, application, lastOrgId } = input;
  if (orgs.length) {
    const remembered = lastOrgId ? orgs.find((org) => org.id === lastOrgId) : undefined;
    if (remembered) return `/o/${remembered.id}`;
    if (orgs.length === 1 && orgs[0]) return `/o/${orgs[0].id}`;
    return '/orgs';
  }
  if (application) return '/application';
  return '/apply';
}

/** Only follow same-site paths after sign in, never an absolute URL from the query string. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  return next;
}
