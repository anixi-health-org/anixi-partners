import { apiDelete, apiGet, apiPatch, apiPost, apiRequest } from './api';
import type { InvitePreview, MemberRole, Organization, TeamMember } from './types';

export function fetchTeam(orgId: string): Promise<TeamMember[]> {
  return apiGet<TeamMember[]>(`/api/v1/sponsors/${orgId}/team/`);
}

export function inviteMember(orgId: string, email: string, role: MemberRole): Promise<TeamMember> {
  return apiPost<TeamMember>(`/api/v1/sponsors/${orgId}/team/`, { email: email.trim(), role });
}

export function changeRole(orgId: string, memberId: string, role: MemberRole): Promise<TeamMember> {
  return apiPatch<TeamMember>(`/api/v1/sponsors/${orgId}/team/${memberId}/`, { role });
}

export function removeMember(orgId: string, memberId: string): Promise<{ removed: boolean }> {
  return apiDelete<{ removed: boolean }>(`/api/v1/sponsors/${orgId}/team/${memberId}/`);
}

export async function previewInvite(token: string): Promise<InvitePreview> {
  const { data } = await apiRequest<InvitePreview>(`/api/v1/sponsors/invites/${encodeURIComponent(token)}/`, {
    auth: false,
  });
  return data;
}

export function acceptInvite(token: string): Promise<Organization> {
  return apiPost<Organization>('/api/v1/sponsors/invites/accept/', { token });
}
