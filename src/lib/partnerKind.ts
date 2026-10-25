import type { OrgKind } from '../services/types';
import type { User } from '../services/types';
import type { Application } from '../services/types';

const STORAGE_KEY = 'anixi_partner_signup_kind';

export function rememberPartnerKind(kind: OrgKind): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, kind);
  } catch {
    // Private mode or blocked storage.
  }
}

export function readPartnerKind(): OrgKind | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw === 'insurer' || raw === 'employer' ? raw : null;
  } catch {
    return null;
  }
}

export function clearPartnerKind(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function orgKindFromJoinIntent(joinIntent: string | null | undefined): OrgKind | null {
  const value = (joinIntent || '').trim().toLowerCase();
  if (value === 'corporate_partner' || value === 'employer') return 'employer';
  if (value === 'insurance_partner' || value === 'insurer') return 'insurer';
  return null;
}

export function resolvePartnerKind(user: User | null, previous: Application | null): OrgKind {
  if (previous?.kind) return previous.kind;
  const stored = readPartnerKind();
  if (stored) return stored;
  const fromIntent = orgKindFromJoinIntent(user?.joinIntent);
  if (fromIntent) return fromIntent;
  return 'insurer';
}

export function partnerKindLabel(kind: OrgKind): string {
  return kind === 'insurer' ? 'Insurance partner' : 'Corporate partner';
}
