import { apiGet, apiPatch } from './api';
import type { Organization, Overview } from './types';

export function fetchMyOrganizations(): Promise<Organization[]> {
  return apiGet<Organization[]>('/api/v1/sponsors/mine/');
}

export function fetchOrganization(orgId: string): Promise<Organization> {
  return apiGet<Organization>(`/api/v1/sponsors/${orgId}/`);
}

export interface OrganizationProfileInput {
  name?: string;
  legalName?: string;
  industry?: string;
  province?: string;
  city?: string;
  billingEmail?: string;
  website?: string;
}

export function updateOrganization(orgId: string, input: OrganizationProfileInput): Promise<Organization> {
  return apiPatch<Organization>(`/api/v1/sponsors/${orgId}/`, input);
}

export function fetchOverview(orgId: string): Promise<Overview> {
  return apiGet<Overview>(`/api/v1/sponsors/${orgId}/overview/`);
}
