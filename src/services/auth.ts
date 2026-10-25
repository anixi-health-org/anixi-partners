import { apiGet, apiRequest, clearTokens, getRefreshToken, setTokens } from './api';
import type { AuthTokens, OrgKind, User } from './types';

export async function login(email: string, password: string): Promise<User> {
  const { data } = await apiRequest<{ user: User; tokens: AuthTokens }>('/api/v1/auth/login/', {
    method: 'POST',
    auth: false,
    body: { email: email.trim(), password },
  });
  setTokens(data.tokens);
  return data.user;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  kind: OrgKind;
  popiaConsent: boolean;
}

export function joinIntentFor(kind: OrgKind): 'insurance_partner' | 'corporate_partner' {
  return kind === 'insurer' ? 'insurance_partner' : 'corporate_partner';
}

/** Partner users are `staff` accounts; joinIntent says which kind of partner they are. */
export async function register(input: RegisterInput): Promise<User> {
  const { data } = await apiRequest<{ user: User; tokens: AuthTokens }>('/api/v1/auth/register/', {
    method: 'POST',
    auth: false,
    body: {
      email: input.email.trim(),
      password: input.password,
      role: 'staff',
      display_name: input.displayName.trim(),
      joinIntent: joinIntentFor(input.kind),
      popiaConsent: input.popiaConsent,
    },
  });
  setTokens(data.tokens);
  return data.user;
}

export function fetchMe(): Promise<User> {
  return apiGet<User>('/api/v1/auth/me/');
}

/** Best effort: blacklist the refresh token, then forget both tokens locally. */
export async function logout(): Promise<void> {
  const refresh = getRefreshToken();
  clearTokens();
  if (!refresh) return;
  try {
    await apiRequest('/api/v1/auth/logout/', { method: 'POST', auth: false, body: { refresh } });
  } catch {
    // The local session is gone either way.
  }
}
