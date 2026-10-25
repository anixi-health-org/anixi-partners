import { describe, expect, it, beforeEach } from 'vitest';
import {
  orgKindFromJoinIntent,
  readPartnerKind,
  rememberPartnerKind,
  resolvePartnerKind,
} from './partnerKind';
import type { Application, User } from '../services/types';

describe('partnerKind', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('maps join intent strings to org kind', () => {
    expect(orgKindFromJoinIntent('insurance_partner')).toBe('insurer');
    expect(orgKindFromJoinIntent('corporate_partner')).toBe('employer');
    expect(orgKindFromJoinIntent('')).toBeNull();
  });

  it('prefers stored signup kind over join intent', () => {
    rememberPartnerKind('insurer');
    const user = { joinIntent: 'corporate_partner' } as User;
    expect(resolvePartnerKind(user, null)).toBe('insurer');
  });

  it('uses previous application kind when present', () => {
    rememberPartnerKind('insurer');
    const previous = { kind: 'employer' } as Application;
    expect(resolvePartnerKind(null, previous)).toBe('employer');
  });

  it('persists kind in session storage', () => {
    rememberPartnerKind('employer');
    expect(readPartnerKind()).toBe('employer');
  });
});
